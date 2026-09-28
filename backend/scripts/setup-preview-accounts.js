const { db, auth } = require('../config/firebase');

const STUDENT_EMAIL = 'preview.student@kdu.ac.lk';
const STAFF_EMAIL = 'preview.staff@kdu.ac.lk';
const ADMIN_EMAIL = 'preview.admin@kdu.ac.lk';
const PASSWORD = 'PreviewTest123!';

async function upsertUser(email, extra) {
  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(email);
    await auth.updateUser(userRecord.uid, { password: PASSWORD, emailVerified: true });
  } catch (err) {
    userRecord = await auth.createUser({ email, password: PASSWORD, emailVerified: true });
  }
  await db.collection('users').doc(userRecord.uid).set({
    email,
    status: 'Active',
    passwordChanged: true,
    createdAt: new Date(),
    ...extra
  }, { merge: true });
  return userRecord.uid;
}

(async () => {
  const studentUid = await upsertUser(STUDENT_EMAIL, { name: 'Preview Student', role: 'student', faculty: 'Faculty of Computing', department: 'Information Technology' });
  const staffUid = await upsertUser(STAFF_EMAIL, { name: 'Preview Staff', role: 'staff', staffId: 'KDU-PREVIEW-01', department: 'Information Technology' });
  const adminUid = await upsertUser(ADMIN_EMAIL, { name: 'Preview Admin', role: 'admin' });
  console.log(JSON.stringify({ studentUid, staffUid, adminUid, password: PASSWORD }));
  process.exit(0);
})().catch(err => { console.error('ERROR', err); process.exit(1); });
