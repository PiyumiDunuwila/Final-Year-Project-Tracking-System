const path = require('path');
const { db } = require('../config/firebase');

const PREVIEW_STUDENT_UID = 'hIGOSqYG2aS1gjLBJJFqwCSDmMh1';

async function resetPreviewData() {
  const snap = await db.collection('submissions').where('studentId', '==', PREVIEW_STUDENT_UID).get();
  for (const doc of snap.docs) {
    const versionsSnap = await doc.ref.collection('versions').get();
    for (const v of versionsSnap.docs) await v.ref.delete();
    await doc.ref.delete();
  }
  await db.collection('users').doc(PREVIEW_STUDENT_UID).update({ githubRepoUrl: '' });
  console.log(`Reset ${snap.size} prior submission(s) for the preview student.`);
}

const BASE = 'http://localhost:3000';
const SHOTS = path.join(__dirname, 'preview-screenshots');
const CREDS = {
  student: { email: 'preview.student@kdu.ac.lk', password: 'PreviewTest123!' },
  staff: { email: 'preview.staff@kdu.ac.lk', password: 'PreviewTest123!' },
  admin: { email: 'preview.admin@kdu.ac.lk', password: 'PreviewTest123!' }
};

let shotN = 0;
async function shot(page, name) {
  shotN += 1;
  const file = path.join(SHOTS, `${String(shotN).padStart(2, '0')}-${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  console.log('screenshot:', file);
}

async function loginStudentOrStaff(page, tab, creds) {
  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await page.click(`button:has-text("${tab}")`);
  await page.fill('input[type="email"]', creds.email);
  await page.fill('input[type="password"]', creds.password);
  await page.click('button:has-text("Sign In")');
}

async function main() {
  await resetPreviewData();
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, acceptDownloads: false });
  const page = await context.newPage();
  page.on('dialog', async (d) => { console.log('dialog:', d.message()); await d.accept(); });
  page.on('console', (msg) => { if (msg.type() === 'error') console.log('console error:', msg.text()); });

  // ===== STUDENT: login, dashboard =====
  await loginStudentOrStaff(page, 'Student', CREDS.student);
  await page.waitForSelector('text=My project', { timeout: 15000 });
  await shot(page, 'student-dashboard-empty');

  // ===== STUDENT: upload Step 1 (Project Norm) =====
  const step1Input = page.locator('#upload-step-1');
  await step1Input.setInputFiles(path.join(__dirname, 'preview-files', 'project-norm.pdf'));
  await page.waitForSelector('text=project-norm.pdf', { timeout: 20000 });
  await page.waitForTimeout(800);
  await shot(page, 'student-after-step1-upload');

  // ===== STUDENT: open version history for Step 1 =====
  await page.click('text=Version history');
  await page.waitForSelector('text=Version History', { timeout: 10000 });
  await page.waitForTimeout(500);
  await shot(page, 'student-version-history-modal');
  await page.click('text=✕');

  await page.click('text=↪ Logout');
  await page.waitForSelector('button:has-text("Yes")', { timeout: 5000 });
  await page.click('button:has-text("Yes")');
  await page.waitForURL('**/login', { timeout: 10000 });

  // ===== STAFF: login, dashboard =====
  await loginStudentOrStaff(page, 'Academic Staff', CREDS.staff);
  await page.waitForSelector('text=Student Submissions', { timeout: 15000 });
  await page.waitForTimeout(500);
  await shot(page, 'staff-dashboard-pending-step1');

  // ===== STAFF: approve Step 1 -> Signature modal =====
  // Staff dashboard lists ALL students' submissions with an Approve button on
  // every card regardless of status, so scope to the card mentioning our
  // preview student specifically (div filter trick: querying all <div>s and
  // taking the LAST one matching both filters lands on the innermost/smallest
  // matching container, i.e. this specific submission card).
  const step1Card = page.locator('div').filter({ hasText: 'Preview Student' }).filter({ hasText: 'Approve' }).last();
  await step1Card.locator('button:has-text("Approve")').click();
  await page.waitForSelector('text=Sign & Approve', { timeout: 10000 });
  await shot(page, 'staff-signature-modal');
  // The input's placeholder is the reviewer's own name (dynamic), not fixed
  // text, so scope by the modal's title text + presence of a text input
  // rather than guessing the placeholder string.
  const sigModal = page.locator('div').filter({ hasText: 'Sign & Approve' }).filter({ has: page.locator('input[type="text"]') }).last();
  await sigModal.locator('input[type="text"]').fill('Preview Staff');
  await page.click('button:has-text("Confirm Signature")');
  await page.waitForSelector('text=Submission Approved successfully', { timeout: 10000 });
  await page.waitForTimeout(800);
  await shot(page, 'staff-after-signed-approval');

  await page.click('text=↪ Logout');
  await page.waitForSelector('button:has-text("Yes")', { timeout: 5000 });
  await page.click('button:has-text("Yes")');
  await page.waitForURL('**/login', { timeout: 10000 });

  // ===== STUDENT: see signature block, step 2 unlocked, add GitHub repo, upload step 2 =====
  await loginStudentOrStaff(page, 'Student', CREDS.student);
  await page.waitForSelector('text=My project', { timeout: 15000 });
  await page.waitForTimeout(500);
  await shot(page, 'student-dashboard-step1-signed-step2-unlocked');

  const step2Input = page.locator('#upload-step-2');
  await step2Input.setInputFiles(path.join(__dirname, 'preview-files', 'proposal.pdf'));
  // Wait for the specific filename (not the generic "View uploaded file" text,
  // which would already be showing for Step 1's card) — the upload response
  // only resolves once the server-side similarity + AI-text checks finish.
  await page.waitForSelector('text=proposal.pdf', { timeout: 30000 });
  await page.waitForTimeout(500);
  await shot(page, 'student-after-step2-upload');

  // Use in-app nav (click), not page.goto — a hard reload re-triggers Firebase
  // auth rehydration, and StudentProfile.js checks auth.currentUser
  // synchronously on mount, which can race ahead of that and bounce to
  // /login even for an actually-logged-in user. Worth flagging as a real bug
  // separately; clicking through the SPA sidesteps it here.
  await page.click('text=Profile');
  await page.waitForSelector('text=My profile', { timeout: 10000 });
  await page.click('text=✏️');
  await page.fill('input[placeholder="https://github.com/username/project"]', 'https://github.com/facebook/react');
  await page.click('button:has-text("SAVE")');
  await page.waitForTimeout(500);
  await shot(page, 'student-profile-github-linked');

  await page.click('text=↪ Logout');
  await page.waitForSelector('button:has-text("Yes")', { timeout: 5000 });
  await page.click('button:has-text("Yes")');
  await page.waitForURL('**/login', { timeout: 10000 });

  // ===== STAFF: see similarity/AI-text badges on Step 2, expand, generate AI progress digest =====
  await loginStudentOrStaff(page, 'Academic Staff', CREDS.staff);
  await page.waitForSelector('text=Student Submissions', { timeout: 15000 });
  await page.waitForTimeout(500);
  await shot(page, 'staff-dashboard-with-integrity-badges');

  const step2Card = page.locator('div').filter({ hasText: 'Preview Student' }).filter({ hasText: 'AI-likelihood' }).last();
  if (await step2Card.count() > 0) {
    await step2Card.locator('text=/AI-likelihood/').first().click();
    await page.waitForTimeout(300);
    await shot(page, 'staff-integrity-badge-expanded');
  } else {
    console.log('No AI-likelihood badge found yet for Preview Student — skipping expand screenshot.');
  }

  // The AI Progress Digest panel is rendered above the submissions list, so
  // its student-picker <select> is the first <select> in DOM order (the
  // per-submission rejection-reason dropdowns come later).
  await page.locator('select').first().selectOption({ label: 'Preview Student' });
  await page.click('button:has-text("Generate")');
  await page.waitForSelector('text=GitHub commit', { timeout: 20000 });
  await page.waitForTimeout(500);
  await shot(page, 'staff-ai-progress-digest');

  // ===== ADMIN: dashboard + analytics =====
  await page.goto(`${BASE}/`, { waitUntil: 'domcontentloaded' });
  await page.fill('input[type="email"]', CREDS.admin.email);
  await page.fill('input[type="password"]', CREDS.admin.password);
  await page.click('button:has-text("Sign in")');
  await page.waitForSelector('text=Dashboard Overview', { timeout: 15000 });
  await page.waitForTimeout(500);
  await shot(page, 'admin-dashboard');

  await page.click('text=Analytics');
  await page.waitForSelector('text=Completion Rate by Batch', { timeout: 15000 });
  await page.waitForTimeout(1000);
  await shot(page, 'admin-analytics');

  await browser.close();
  console.log('DONE');
}

main().catch((err) => { console.error('DRIVER ERROR:', err); process.exit(1); });
