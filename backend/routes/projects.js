const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const cloudinary = require('../config/cloudinary');
const verifyToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/requireRole');
const pdfText = require('../services/pdfText');
const similarity = require('../services/similarity');
const aiClient = require('../services/aiClient');
const { diffWords } = require('diff');
const crypto = require('crypto');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

const REVIEWER_ROLES = ['staff', 'lecturer', 'examiner', 'hod', 'admin'];

// The substantive written-document steps — proposal, PR1 report, interim report.
// Norms/logs/vivas (the other steps) aren't meaningful to run a text-similarity
// check against, so integrity checks only run for these.
const SIMILARITY_CHECK_STEPS = [2, 4, 7];

// A submission's own student, or any staff/hod/admin, may view its version history.
async function canAccessSubmission(req, headData) {
  if (headData.studentId === req.user.uid) return true;
  const userDoc = await db.collection('users').doc(req.user.uid).get();
  const role = userDoc.exists ? userDoc.data().role : null;
  return REVIEWER_ROLES.includes(role);
}

async function getRole(uid) {
  const userDoc = await db.collection('users').doc(uid).get();
  return userDoc.exists ? userDoc.data().role : null;
}

// Upload PDF (creates a new step submission, or a new version of an existing one)
router.post('/upload', verifyToken, upload.single('file'), async (req, res) => {
  try {
    console.log('Upload request received');
    console.log('Cloudinary config:', {
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET ? 'exists' : 'missing'
    });
    const { step } = req.body;
    const file = req.file;
    if (!file) return res.status(400).json({ error: 'No file uploaded' });

    // Upload to Cloudinary
    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          resource_type: 'auto',
          folder: `acadtrack/submissions/${req.user.uid}`,
          public_id: `step${step}_${Date.now()}`,
          format: 'pdf'
        },
        (error, result) => {
          if (error) reject(error);
          else resolve(result);
        }
      );
      stream.end(file.buffer);
    });

    const fileText = await pdfText.extractText(file.buffer);
    // Hashed from the buffer we already have in memory, before Cloudinary ever
    // sees it — avoids needing to re-fetch the file later (Cloudinary blocks
    // unauthenticated PDF delivery on this account) and gives Phase 2's digital
    // signature a tamper-evident fingerprint of exactly what was submitted.
    const fileHash = crypto.createHash('sha256').update(file.buffer).digest('hex');
    const stepNum = parseInt(step);

    // Find the existing head submission for this student+step, if any, so a
    // resubmission becomes a new version instead of an orphaned duplicate doc.
    const existingSnap = await db.collection('submissions')
      .where('studentId', '==', req.user.uid)
      .where('step', '==', stepNum)
      .limit(1)
      .get();

    let headRef;
    let versionNumber;
    const now = new Date();

    if (existingSnap.empty) {
      headRef = db.collection('submissions').doc();
      versionNumber = 1;
      await headRef.set({
        studentId: req.user.uid,
        step: stepNum,
        fileUrl: uploadResult.secure_url,
        fileName: file.originalname,
        fileHash,
        status: 'Pending',
        submittedAt: now,
        coordinatorComment: '',
        currentVersion: versionNumber,
        latestVersionId: null,
        signature: null
      });
    } else {
      const headDoc = existingSnap.docs[0];
      headRef = headDoc.ref;
      versionNumber = (headDoc.data().currentVersion || 1) + 1;
      await headRef.update({
        fileUrl: uploadResult.secure_url,
        fileName: file.originalname,
        fileHash,
        status: 'Pending',
        submittedAt: now,
        coordinatorComment: '',
        reviewedAt: null,
        reviewedBy: null,
        currentVersion: versionNumber,
        latestVersionId: null,
        signature: null
      });
    }

    const versionRef = await headRef.collection('versions').add({
      versionNumber,
      step: stepNum,
      fileUrl: uploadResult.secure_url,
      fileName: file.originalname,
      fileText,
      fileHash,
      status: 'Pending',
      comment: '',
      rejectionReason: '',
      submittedAt: now,
      reviewedAt: null,
      reviewedBy: null,
      signature: null,
      similarityChecked: false,
      similarityScore: null,
      similarityMatches: [],
      aiTextScore: null,
      aiTextJustification: null,
      aiTextCheckedAt: null
    });

    await headRef.update({ latestVersionId: versionRef.id });

    // Save to Firestore
    console.log('Cloudinary upload done, saving to Firestore...');

    // Best-effort internal similarity check for substantive document steps —
    // never blocks the upload response if it fails.
    if (SIMILARITY_CHECK_STEPS.includes(stepNum)) {
      try {
        const result = await similarity.checkSimilarity(db, {
          text: fileText,
          excludeSubmissionId: headRef.id,
          step: stepNum
        });
        await versionRef.update({
          similarityChecked: true,
          similarityScore: result.maxScore,
          similarityMatches: result.topMatches
        });
      } catch (err) {
        console.error('Similarity check failed:', err.message);
      }

      // Best-effort AI-generated-text likelihood check — silently skipped if
      // no AI_PROVIDER/API key is configured yet (isConfigured() check inside
      // aiClient.complete() throws, caught here).
      try {
        const aiResult = await aiClient.detectAiGeneratedText(fileText);
        await versionRef.update({
          aiTextScore: aiResult.score,
          aiTextJustification: aiResult.justification,
          aiTextCheckedAt: new Date()
        });
      } catch (err) {
        console.error('AI-text detection skipped:', err.message);
      }
    }

    res.json({
      message: 'Uploaded successfully!',
      fileUrl: uploadResult.secure_url,
      submissionId: headRef.id,
      versionId: versionRef.id,
      versionNumber
    });

  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Extract a Cloudinary public_id (no extension) from a delivery URL, e.g.
// https://res.cloudinary.com/<cloud>/image/upload/v123/acadtrack/submissions/<uid>/step2_456.pdf
// -> acadtrack/submissions/<uid>/step2_456
function extractCloudinaryPublicId(url) {
  const match = (url || '').match(/\/upload\/(?:v\d+\/)?(.+)\.[a-zA-Z0-9]+(?:\?.*)?$/);
  return match ? match[1] : null;
}

// Delete a submission (owning student only, and only before it's Approved)
router.delete('/submission/:id', verifyToken, async (req, res) => {
  try {
    const headRef = db.collection('submissions').doc(req.params.id);
    const headDoc = await headRef.get();
    if (!headDoc.exists) return res.status(404).json({ error: 'Submission not found' });

    const data = headDoc.data();
    if (data.studentId !== req.user.uid) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    if (data.status === 'Approved') {
      return res.status(400).json({ error: 'Cannot delete an approved submission' });
    }

    const versionsSnap = await headRef.collection('versions').get();
    for (const v of versionsSnap.docs) {
      const publicId = extractCloudinaryPublicId(v.data().fileUrl);
      if (publicId) {
        try {
          await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
        } catch (err) {
          console.error('Cloudinary cleanup failed for', publicId, err.message);
        }
      }
      await v.ref.delete();
    }

    await headRef.delete();
    res.json({ message: 'Submission deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List version history for a submission
router.get('/:id/versions', verifyToken, async (req, res) => {
  try {
    const headDoc = await db.collection('submissions').doc(req.params.id).get();
    if (!headDoc.exists) return res.status(404).json({ error: 'Submission not found' });
    const headData = headDoc.data();
    if (!(await canAccessSubmission(req, headData))) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    // Similarity/AI-text results are reviewer-only — never shown to the
    // submitting student or other students.
    const isOwner = headData.studentId === req.user.uid;
    const isReviewer = !isOwner && REVIEWER_ROLES.includes(await getRole(req.user.uid));

    const snap = await headDoc.ref.collection('versions').orderBy('versionNumber', 'asc').get();
    const versions = snap.docs.map(d => {
      const {
        fileText, submittedAt, reviewedAt, signature,
        similarityChecked, similarityScore, similarityMatches,
        aiTextScore, aiTextJustification, aiTextCheckedAt,
        ...rest
      } = d.data();
      const version = {
        id: d.id,
        ...rest,
        submittedAt: submittedAt?.toDate ? submittedAt.toDate().toISOString() : submittedAt,
        reviewedAt: reviewedAt?.toDate ? reviewedAt.toDate().toISOString() : reviewedAt,
        signature: signature ? {
          ...signature,
          signedAt: signature.signedAt?.toDate ? signature.signedAt.toDate().toISOString() : signature.signedAt
        } : null
      };
      if (isReviewer) {
        version.similarityChecked = similarityChecked;
        version.similarityScore = similarityScore;
        version.similarityMatches = similarityMatches;
        version.aiTextScore = aiTextScore;
        version.aiTextJustification = aiTextJustification;
        version.aiTextCheckedAt = aiTextCheckedAt?.toDate ? aiTextCheckedAt.toDate().toISOString() : aiTextCheckedAt;
      }
      return version;
    });
    res.json(versions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Manually (re-)run the similarity check for a specific version — reviewer only.
router.post('/:id/versions/:versionId/check-similarity', verifyToken, requireRole(...REVIEWER_ROLES), async (req, res) => {
  try {
    const headDoc = await db.collection('submissions').doc(req.params.id).get();
    if (!headDoc.exists) return res.status(404).json({ error: 'Submission not found' });

    const versionRef = headDoc.ref.collection('versions').doc(req.params.versionId);
    const versionDoc = await versionRef.get();
    if (!versionDoc.exists) return res.status(404).json({ error: 'Version not found' });

    const versionData = versionDoc.data();
    const result = await similarity.checkSimilarity(db, {
      text: versionData.fileText,
      excludeSubmissionId: req.params.id,
      step: versionData.step ?? headDoc.data().step
    });

    await versionRef.update({
      similarityChecked: true,
      similarityScore: result.maxScore,
      similarityMatches: result.topMatches
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Manually (re-)run the AI-generated-text likelihood check — reviewer only.
router.post('/:id/versions/:versionId/check-ai-text', verifyToken, requireRole(...REVIEWER_ROLES), async (req, res) => {
  try {
    const headDoc = await db.collection('submissions').doc(req.params.id).get();
    if (!headDoc.exists) return res.status(404).json({ error: 'Submission not found' });

    const versionRef = headDoc.ref.collection('versions').doc(req.params.versionId);
    const versionDoc = await versionRef.get();
    if (!versionDoc.exists) return res.status(404).json({ error: 'Version not found' });

    const result = await aiClient.detectAiGeneratedText(versionDoc.data().fileText);
    await versionRef.update({
      aiTextScore: result.score,
      aiTextJustification: result.justification,
      aiTextCheckedAt: new Date()
    });

    res.json(result);
  } catch (err) {
    res.status(err.message?.includes('No AI provider configured') ? 503 : 500).json({ error: err.message });
  }
});

// Word-level diff between two versions of the same submission
router.get('/:id/versions/:v1/diff/:v2', verifyToken, async (req, res) => {
  try {
    const headDoc = await db.collection('submissions').doc(req.params.id).get();
    if (!headDoc.exists) return res.status(404).json({ error: 'Submission not found' });
    if (!(await canAccessSubmission(req, headDoc.data()))) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    const [v1Doc, v2Doc] = await Promise.all([
      headDoc.ref.collection('versions').doc(req.params.v1).get(),
      headDoc.ref.collection('versions').doc(req.params.v2).get()
    ]);
    if (!v1Doc.exists || !v2Doc.exists) return res.status(404).json({ error: 'Version not found' });

    const text1 = v1Doc.data().fileText || '';
    const text2 = v2Doc.data().fileText || '';
    const chunks = diffWords(text1, text2);
    res.json({ chunks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get my submissions
router.get('/my', verifyToken, async (req, res) => {
  try {
    const snap = await db.collection('submissions')
      .where('studentId', '==', req.user.uid)
      .get();
    const list = [];
    snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all submissions (coordinator)
router.get('/all', verifyToken, async (req, res) => {
  try {
    const snap = await db.collection('submissions').get();
    const list = [];
    snap.forEach(doc => list.push({ id: doc.id, ...doc.data() }));
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Review submission
router.put('/:id/review', verifyToken, requireRole(...REVIEWER_ROLES), async (req, res) => {
  try {
    const { status, comment, rejectionReason } = req.body;
    const headRef = db.collection('submissions').doc(req.params.id);
    const headDoc = await headRef.get();
    if (!headDoc.exists) return res.status(404).json({ error: 'Submission not found' });

    const reviewedAt = new Date();
    await headRef.update({
      status,
      coordinatorComment: comment || '',
      reviewedAt,
      reviewedBy: req.user.uid
    });

    const latestVersionId = headDoc.data().latestVersionId;
    if (latestVersionId) {
      await headRef.collection('versions').doc(latestVersionId).update({
        status,
        comment: comment || '',
        rejectionReason: rejectionReason || '',
        reviewedAt,
        reviewedBy: req.user.uid
      });
    }

    res.json({ message: 'Reviewed!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;