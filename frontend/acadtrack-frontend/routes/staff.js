const express = require('express');
const router = express.Router();
const { db } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');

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