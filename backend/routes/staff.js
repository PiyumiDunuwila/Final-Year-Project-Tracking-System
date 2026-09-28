const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/requireRole');
const github = require('../services/github');
const aiClient = require('../services/aiClient');

const REVIEWER_ROLES = ['staff', 'lecturer', 'examiner', 'hod', 'admin'];

// Get all staff
router.get('/', verifyToken, async (req, res) => {
  try {
    const snap = await db.collection('users').where('role', '==', 'staff').get();
    const staff = [];
    snap.forEach(doc => staff.push({ id: doc.id, ...doc.data() }));
    res.json(staff);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// AI-generated monthly progress digest for a student — combines GitHub commit
// activity (if the student has linked a repo) with their monthly log text.
// Cached per student+month so repeat views don't re-spend AI/GitHub API calls.
// NOTE: must stay registered before GET /:id below, or Express matches
// "students" as an :id value and shadows this route entirely.
router.get('/students/:studentId/progress-summary', verifyToken, requireRole(...REVIEWER_ROLES), async (req, res) => {
  try {
    const { month } = req.query; // 'YYYY-MM'
    const force = req.query.force === 'true';
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({ error: 'month query param is required, format YYYY-MM' });
    }

    const cacheId = `${req.params.studentId}_${month}`;
    const cacheRef = db.collection('progressSummaries').doc(cacheId);

    if (!force) {
      const cached = await cacheRef.get();
      if (cached.exists) return res.json(cached.data());
    }

    const studentDoc = await db.collection('users').doc(req.params.studentId).get();
    if (!studentDoc.exists) return res.status(404).json({ error: 'Student not found' });
    const student = studentDoc.data();

    const [year, mon] = month.split('-').map(Number);
    const since = new Date(Date.UTC(year, mon - 1, 1)).toISOString();
    const until = new Date(Date.UTC(year, mon, 1)).toISOString();

    let commits = [];
    let note = '';
    if (student.githubRepoUrl) {
      try {
        commits = await github.fetchCommits(student.githubRepoUrl, { since, until });
      } catch (err) {
        note = `GitHub fetch failed: ${err.message}`;
      }
    } else {
      note = 'No GitHub repo linked — summary based on monthly log only.';
    }

    // Steps 5 and 9 are the "Monthly Progress Report" steps in the 9-step
    // pipeline (frontend/.../StudentDashboard.js) — pull whatever text was
    // extracted from the student's latest submission for those steps.
    let monthlyLogText = '';
    const submissionsSnap = await db.collection('submissions')
      .where('studentId', '==', req.params.studentId)
      .get();
    for (const doc of submissionsSnap.docs) {
      const data = doc.data();
      if (![5, 9].includes(data.step) || !data.latestVersionId) continue;
      const versionDoc = await doc.ref.collection('versions').doc(data.latestVersionId).get();
      if (versionDoc.exists && versionDoc.data().fileText) {
        monthlyLogText += versionDoc.data().fileText + '\n';
      }
    }

    const summary = await aiClient.summarizeProgress({
      commits,
      monthlyLogText,
      studentName: student.name,
      month
    });

    const result = {
      studentId: req.params.studentId,
      month,
      summary,
      commitCount: commits.length,
      githubLinked: !!student.githubRepoUrl,
      note,
      generatedAt: new Date().toISOString()
    };

    await cacheRef.set(result);
    res.json(result);
  } catch (err) {
    const isUnconfigured = err.message?.includes('No AI provider configured');
    res.status(isUnconfigured ? 503 : 500).json({ error: err.message });
  }
});

// Aggregated stats for the HOD/Coordinator analytics dashboard.
// NOTE: must stay registered before GET /:id below, for the same reason.
router.get('/analytics', verifyToken, requireRole(...REVIEWER_ROLES), async (req, res) => {
  try {
    const [usersSnap, submissionsSnap, versionsSnap, summariesSnap] = await Promise.all([
      db.collection('users').where('role', '==', 'student').get(),
      db.collection('submissions').get(),
      db.collectionGroup('versions').get(),
      db.collection('progressSummaries').get()
    ]);

    const submissionsByStudent = {};
    for (const doc of submissionsSnap.docs) {
      const data = doc.data();
      if (!submissionsByStudent[data.studentId]) submissionsByStudent[data.studentId] = [];
      submissionsByStudent[data.studentId].push(data);
    }

    // Completion rate by batch — average fraction of the 9 steps Approved,
    // per student, averaged across each batch/intake-year cohort.
    const batchStats = {};
    for (const userDoc of usersSnap.docs) {
      const student = userDoc.data();
      const batch = student.batch || 'Unspecified';
      if (!batchStats[batch]) batchStats[batch] = { approvedFractionSum: 0, studentCount: 0 };
      const subs = submissionsByStudent[userDoc.id] || [];
      const approvedCount = subs.filter(s => s.status === 'Approved').length;
      batchStats[batch].approvedFractionSum += approvedCount / 9;
      batchStats[batch].studentCount += 1;
    }
    const completionRateByBatch = Object.entries(batchStats).map(([batch, stat]) => ({
      batch,
      completionRate: stat.studentCount ? Math.round((stat.approvedFractionSum / stat.studentCount) * 100) : 0,
      studentCount: stat.studentCount
    }));

    // Mark distribution — from the optional `mark` field set at review time.
    const buckets = [
      { range: '0-59', count: 0 }, { range: '60-69', count: 0 },
      { range: '70-79', count: 0 }, { range: '80-89', count: 0 }, { range: '90-100', count: 0 }
    ];
    for (const doc of submissionsSnap.docs) {
      const m = doc.data().mark;
      if (typeof m !== 'number') continue;
      if (m < 60) buckets[0].count++;
      else if (m < 70) buckets[1].count++;
      else if (m < 80) buckets[2].count++;
      else if (m < 90) buckets[3].count++;
      else buckets[4].count++;
    }

    // Top rejection reasons — from the per-version rejectionReason field.
    const reasonCounts = {};
    for (const doc of versionsSnap.docs) {
      const data = doc.data();
      if (data.status === 'Rejected' && data.rejectionReason) {
        reasonCounts[data.rejectionReason] = (reasonCounts[data.rejectionReason] || 0) + 1;
      }
    }
    const topRejectionReasons = Object.entries(reasonCounts)
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count);

    // GitHub activity trend — sourced from cached AI Progress Digests, since
    // that's the only place commit counts get persisted. Only reflects
    // months a staff member has actually generated a digest for.
    const monthTotals = {};
    for (const doc of summariesSnap.docs) {
      const data = doc.data();
      if (!data.month) continue;
      monthTotals[data.month] = (monthTotals[data.month] || 0) + (data.commitCount || 0);
    }
    const githubActivityTrend = Object.entries(monthTotals)
      .map(([month, commits]) => ({ month, commits }))
      .sort((a, b) => a.month.localeCompare(b.month));

    res.json({
      completionRateByBatch,
      markDistribution: buckets,
      topRejectionReasons,
      githubActivityTrend,
      githubActivityNote: 'Only reflects months where an AI Progress Digest has already been generated for a student.'
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get staff by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const doc = await db.collection('users').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Not found' });
    res.json({ id: doc.id, ...doc.data() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update staff
router.put('/:id', verifyToken, async (req, res) => {
  try {
    await db.collection('users').doc(req.params.id).update(req.body);
    res.json({ message: 'Updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;