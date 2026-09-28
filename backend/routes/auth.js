const express = require('express');
const router = express.Router();
const { db, auth } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');

// Get current user profile
router.get('/profile', verifyToken, async (req, res) => {
  try {
    const userDoc = await db.collection('users').doc(req.user.uid).get();
    if (!userDoc.exists) return res.status(404).json({ error: 'User not found' });
    res.json({ id: userDoc.id, ...userDoc.data() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;