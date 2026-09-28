const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const cloudinary = require('../config/cloudinary');
const verifyToken = require('../middleware/authMiddleware');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

// Upload PDF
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

    // Save to Firestore
    console.log('Cloudinary upload done, saving to Firestore...');
    // Save to Firestore
    const docRef = await db.collection('submissions').add({
      studentId: req.user.uid,
      step: parseInt(step),
      fileUrl: uploadResult.secure_url,
      fileName: file.originalname,
      status: 'Pending',
      submittedAt: new Date(),
      coordinatorComment: ''
    });

    res.json({
      message: 'Uploaded successfully!',
      fileUrl: uploadResult.secure_url,
      submissionId: docRef.id
    });

  } catch (err) {
    console.error('Upload error:', err);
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
router.put('/:id/review', verifyToken, async (req, res) => {
  try {
    const { status, comment } = req.body;
    await db.collection('submissions').doc(req.params.id).update({
      status,
      coordinatorComment: comment || '',
      reviewedAt: new Date(),
      reviewedBy: req.user.uid
    });
    res.json({ message: 'Reviewed!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;