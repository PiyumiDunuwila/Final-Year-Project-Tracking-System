const express = require('express');
const router = express.Router();
const { db, auth } = require('../config/firebase');
const verifyToken = require('../middleware/authMiddleware');
const nodemailer = require('nodemailer');

// Get all students
router.get('/', verifyToken, async (req, res) => {
  try {
    const snap = await db.collection('users').where('role', '==', 'student').get();
    const students = [];
    snap.forEach(doc => students.push({ id: doc.id, ...doc.data() }));
    res.json(students);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get student by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const doc = await db.collection('users').doc(req.params.id).get();
    if (!doc.exists) return res.status(404).json({ error: 'Not found' });
    res.json({ id: doc.id, ...doc.data() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update student
router.put('/:id', verifyToken, async (req, res) => {
  try {
    await db.collection('users').doc(req.params.id).update(req.body);
    res.json({ message: 'Updated successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Restore from trash
router.put('/:id/restore', verifyToken, async (req, res) => {
  try {
    await db.collection('users').doc(req.params.id).update({
      status: 'Active',
      deletedAt: null,
      lastAction: 'Account restored'
    });
    res.json({ message: 'Account restored!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Permanent delete
router.delete('/:id/permanent', async (req, res) => {
  try {
    const userId = req.params.id;
    await db.collection('users').doc(userId).delete();
    try {
      await auth.deleteUser(userId);
      console.log('Auth user deleted:', userId);
    } catch (authErr) {
      console.log('Auth user not found:', authErr.message);
    }
    res.json({ message: 'Account permanently deleted!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Move to trash
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    await db.collection('users').doc(req.params.id).update({
      status: 'Deleted',
      deletedAt: new Date()
    });
    res.json({ message: 'Moved to trash' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Send welcome email with credentials + verify link
router.post('/send-welcome-email', async (req, res) => {
  const { email, firstName, tempPassword } = req.body;

  try {
    // Generate Firebase verification link
    const verifyLink = await auth.generateEmailVerificationLink(email, {
      url: `${process.env.FRONTEND_URL}/login`,
    });

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      }
    });

    const mailOptions = {
      from: `"AcadTrack KDU" <${process.env.EMAIL_USER}>`,
      to: email,
      subject: 'Welcome to AcadTrack — Your Account Details',
      html: `
        <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:30px;border:1px solid #e0e0e0;border-radius:10px;">
          <h2 style="color:#004065;">Welcome to AcadTrack!</h2>
          <p>Dear <strong>${firstName}</strong>,</p>
          <p>Your AcadTrack account has been created by the Admin. Here are your login credentials:</p>
          <div style="background:#f5f5f5;padding:16px;border-radius:8px;margin:20px 0;">
            <p style="margin:6px 0;"><strong>Username:</strong> ${email}</p>
            <p style="margin:6px 0;"><strong>Temporary Password:</strong> ${tempPassword}</p>
          </div>
          <p style="color:#e53e3e;"><strong>⚠️ Important:</strong> Please verify your email before logging in. This link will expire in <strong>7 days</strong>.</p>
          <a href="${verifyLink}"
             style="display:inline-block;background:#004065;color:white;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold;margin-top:10px;">
            Verify Email
          </a>
          <p style="margin-top:20px;">After verifying, click below to sign in:</p>
          <a href="${process.env.FRONTEND_URL}/login"
             style="display:inline-block;background:#00A896;color:white;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:bold;">
            Sign In to AcadTrack
          </a>
          <hr style="margin-top:24px;border:none;border-top:1px solid #e0e0e0;"/>
          <p style="color:#636363;font-size:11px;text-align:center;">© 2026 AcadTrack — General Sir John Kotelawala Defence University</p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
    res.json({ message: 'Welcome email sent!' });

  } catch (err) {
    console.error('Email error:', err);
    res.status(500).json({ error: 'Failed to send email: ' + err.message });
  }
});

module.exports = router;