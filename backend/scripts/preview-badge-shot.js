const path = require('path');
const { chromium } = require('playwright');

const BASE = 'http://localhost:3000';
const SHOTS = path.join(__dirname, 'preview-screenshots');

(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 960 } })).newPage();

  await page.goto(`${BASE}/login`, { waitUntil: 'domcontentloaded' });
  await page.click('button:has-text("Academic Staff")');
  await page.fill('input[type="email"]', 'preview.staff@kdu.ac.lk');
  await page.fill('input[type="password"]', 'PreviewTest123!');
  await page.click('button:has-text("Sign In")');
  await page.waitForSelector('text=Student Submissions', { timeout: 15000 });

  // Give the per-submission integrity-check fetch (sequential API calls in
  // StaffDashboard.js's fetchData) enough time to finish this time.
  await page.waitForSelector('text=/AI-likelihood/', { timeout: 15000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, '10b-staff-dashboard-with-integrity-badges.png') });

  const step2Card = page.locator('div').filter({ hasText: 'Preview Student' }).filter({ hasText: 'AI-likelihood' }).last();
  await step2Card.locator('text=/AI-likelihood/').first().click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: path.join(SHOTS, '10c-staff-integrity-badge-expanded.png') });

  await browser.close();
  console.log('DONE');
})().catch(err => { console.error('ERROR', err); process.exit(1); });
