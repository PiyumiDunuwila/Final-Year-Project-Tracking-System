const { auth, db } = require('../config/firebase');

const uid = process.argv[2];
if (!uid) {
  console.error('Usage: node make-admin.js <uid>');
  process.exit(1);
}

(async () => {
  const userRecord = await auth.getUser(uid);
  console.log('Found auth user:', userRecord.email);

  await db.collection('users').doc(uid).set({
    name: userRecord.email.split('@')[0],
    email: userRecord.email,
    role: 'admin',
    status: 'Verified',
    passwordChanged: true,
    createdAt: new Date(),
    lastAction: 'Admin account created via script',
  }, { merge: true });

  console.log('Firestore users/' + uid + ' set with role: admin');
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
