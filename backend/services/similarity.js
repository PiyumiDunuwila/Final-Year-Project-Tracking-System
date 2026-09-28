// Internal-corpus similarity check using word-shingle overlap — a simple,
// dependency-free rule-based heuristic (no external plagiarism API, per scope).

function normalize(text) {
  return (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SHINGLE_SIZE = 8;

function shingles(text, k = SHINGLE_SIZE) {
  const words = normalize(text).split(' ').filter(Boolean);
  const set = new Set();
  for (let i = 0; i <= words.length - k; i++) {
    set.add(words.slice(i, i + k).join(' '));
  }
  return set;
}

// Overlap coefficient: what fraction of `a`'s shingles also appear in `b`.
function overlapScore(shinglesA, shinglesB) {
  if (shinglesA.size === 0) return 0;
  let common = 0;
  let sample = null;
  for (const s of shinglesA) {
    if (shinglesB.has(s)) {
      common++;
      if (!sample) sample = s;
    }
  }
  return { score: common / shinglesA.size, sample };
}

const MIN_TEXT_LENGTH = 50;
const DEFAULT_THRESHOLD = 0.15;

// db: firebase-admin Firestore instance
// { text, excludeSubmissionId, step, limit, threshold }
async function checkSimilarity(db, { text, excludeSubmissionId, step, limit = 5, threshold = DEFAULT_THRESHOLD }) {
  const trimmed = (text || '').trim();
  if (trimmed.length < MIN_TEXT_LENGTH) return { maxScore: 0, topMatches: [] };

  const newShingles = shingles(trimmed);
  if (newShingles.size === 0) return { maxScore: 0, topMatches: [] };

  // A plain collectionGroup().get() needs no special Firestore index; adding a
  // .where() on it would require a manually-created collection-group index, so
  // the step-scoping filter is applied in memory instead (fine at FYP scale).
  const snap = await db.collectionGroup('versions').get();

  const scored = [];
  for (const doc of snap.docs) {
    const data = doc.data();
    const parentSubmissionId = doc.ref.parent.parent.id;
    if (parentSubmissionId === excludeSubmissionId) continue; // never compare against your own history
    if (step != null && data.step !== step) continue;
    if (!data.fileText || data.fileText.trim().length < MIN_TEXT_LENGTH) continue;

    const otherShingles = shingles(data.fileText);
    if (otherShingles.size === 0) continue;

    const { score, sample } = overlapScore(newShingles, otherShingles);
    if (score >= threshold) {
      scored.push({
        submissionId: parentSubmissionId,
        versionId: doc.id,
        versionNumber: data.versionNumber,
        score: Math.round(score * 1000) / 1000,
        excerpt: sample || ''
      });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  const topMatches = scored.slice(0, limit);

  // Enrich matches with which student/file matched, for the reviewer's benefit.
  for (const match of topMatches) {
    try {
      const headDoc = await db.collection('submissions').doc(match.submissionId).get();
      if (headDoc.exists) {
        const headData = headDoc.data();
        match.matchedFileName = headData.fileName || '';
        match.matchedStep = headData.step;
        const studentDoc = await db.collection('users').doc(headData.studentId).get();
        match.matchedStudentName = studentDoc.exists ? (studentDoc.data().name || 'Unknown student') : 'Unknown student';
      }
    } catch (err) {
      console.error('Similarity match enrichment failed:', err.message);
    }
  }

  const maxScore = topMatches.length ? topMatches[0].score : 0;
  return { maxScore, topMatches };
}

module.exports = { checkSimilarity, normalize, shingles, overlapScore };
