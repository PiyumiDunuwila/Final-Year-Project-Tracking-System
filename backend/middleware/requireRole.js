const { db } = require('../config/firebase');

// Usage: requireRole('staff', 'lecturer', 'hod', 'admin')
const requireRole = (...roles) => {
  return async (req, res, next) => {
    try {
      const userDoc = await db.collection('users').doc(req.user.uid).get();
      if (!userDoc.exists) return res.status(403).json({ error: 'Account not found' });

      const role = userDoc.data().role;
      if (!roles.includes(role)) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      req.userRole = role;
      next();
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  };
};

module.exports = requireRole;
