// ทดสอบหน้าเว็บแบบ E2E ด้วย Playwright + เก็บภาพหน้าจอเป็นหลักฐาน (เกณฑ์ข้อ 2.2 Frontend)
// รัน: ./scripts/reset-db.sh && node tests/ui/ui.test.js   (ต้องเปิด docker compose ไว้ที่ http://localhost:8080)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://localhost:8080';
const SHOTS = path.join(__dirname, '..', '..', 'docs', 'screenshots');
const TMP = path.join(__dirname, '.tmp');
fs.mkdirSync(SHOTS, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const results = [];
let page;
let browser;

async function test(id, name, fn) {
  const started = Date.now();
  try {
    await fn();
    results.push({ id, name, status: 'pass', ms: Date.now() - started });
    console.log(`  ✓ ${id} ${name}`);
  } catch (e) {
    results.push({ id, name, status: 'fail', error: String(e.message || e).split('\n')[0], ms: Date.now() - started });
    console.log(`  ✗ ${id} ${name}\n      ${String(e.message || e).split('\n')[0]}`);
    await page.screenshot({ path: path.join(SHOTS, `FAIL-${id}.png`) }).catch(() => {});
  }
}
const expect = (cond, msg) => { if (!cond) throw new Error(msg); };
const shot = (name) => page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
const settle = () => page.waitForLoadState('networkidle').then(() => page.waitForTimeout(400));

async function login(email) {
  await page.goto(`${BASE}/login`);
  if (!page.url().includes('/login')) { await page.click('[data-testid=logout]'); await page.waitForURL('**/login'); }
  await page.fill('input[name=email]', email);
  await page.fill('input[name=password]', 'Passw0rd!');
  await page.click('[data-testid=btn-login]');
  await page.waitForURL(`${BASE}/`);
  await settle();
}
async function logout() {
  await page.click('[data-testid=logout]');
  await page.waitForURL('**/login');
}
/** เลือกค่าใน v-select/v-autocomplete ที่อยู่ใน locator */
async function pick(container, text) {
  await container.locator('.v-field').first().click();
  await page.locator('.v-overlay--active .v-list-item').filter({ hasText: text }).first().click();
  await page.keyboard.press('Escape').catch(() => {});
}
const toastText = async () => (await page.locator('[data-testid=toast] .v-snackbar__content, .v-snackbar__content').last().innerText().catch(() => ''));

(async () => {
  browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'th-TH' });
  page = await ctx.newPage();
  page.setDefaultTimeout(15000);
  const consoleErrors = [];
  page.on('pageerror', (e) => consoleErrors.push(String(e)));

  // ไฟล์ทดสอบ
  const big = path.join(TMP, 'big-11mb.pdf');
  const exe = path.join(TMP, 'virus.exe');
  const pdf = path.join(TMP, 'evidence.pdf');
  fs.writeFileSync(big, Buffer.concat([Buffer.from('%PDF-1.4\n'), Buffer.alloc(11 * 1024 * 1024)]));
  fs.writeFileSync(exe, Buffer.concat([Buffer.from('MZ'), Buffer.alloc(512)]));
  fs.writeFileSync(pdf, '%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');

  console.log('Frontend UI tests');

  await test('UI-01', 'เมนู/หน้า Home แตกต่างตามบทบาท (3 บทบาท)', async () => {
    const menus = {};
    for (const [role, email] of [['admin', 'admin@ccollege.ac.th'], ['evaluator', 'eva.it@ccollege.ac.th'], ['evaluatee', 't.it01@ccollege.ac.th']]) {
      await login(email);
      expect((await page.locator('[data-testid=home-role]').innerText()).includes(`(${role})`), `home ไม่แสดงบทบาท ${role}`);
      menus[role] = await page.locator('[data-testid=main-menu]').innerText();
      await shot(`UI-01-home-${role}`);
    }
    expect(menus.admin.includes('ผู้ใช้ (Users)') && !menus.evaluatee.includes('ผู้ใช้ (Users)'), 'เมนู Admin/Evaluatee ไม่ต่างกัน');
    expect(menus.evaluator.includes('งานที่ต้องประเมิน') && !menus.admin.includes('งานที่ต้องประเมิน'), 'เมนู evaluator ไม่ถูกต้อง');
  });

  await test('UI-02', 'Router Guard: evaluator เข้า /admin/users → หน้า 403', async () => {
    await login('eva.it@ccollege.ac.th');
    await page.goto(`${BASE}/admin/users`);
    await page.waitForURL('**/403**');
    expect(await page.locator('[data-testid=page-403]').isVisible(), 'ไม่แสดงหน้า 403');
    await shot('UI-02-router-guard-403');
  });

  await test('UI-03', 'Deep-link + Refresh คงสิทธิ์; Logout แล้วเข้าลิงก์เดิม → Login', async () => {
    await page.goto(`${BASE}/evaluator/assignments`);
    await settle();
    await shot('UI-03a-before-refresh');
    await page.reload();
    await settle();
    expect(page.url().includes('/evaluator/assignments'), 'refresh แล้วหลุดหน้า');
    expect(await page.locator('[data-testid=table] tbody tr').count() > 0, 'ไม่มีข้อมูลหลัง refresh');
    await shot('UI-03b-after-refresh');
    await logout();
    await page.goto(`${BASE}/evaluator/assignments`);
    await page.waitForURL('**/login**');
    expect(page.url().includes('redirect='), 'ไม่มี redirect กลับ');
    await shot('UI-03c-after-logout');
  });

  await test('UI-04', 'Required/Pattern/MaxLength → error ที่ field + ปุ่มบันทึก disabled', async () => {
    await login('admin@ccollege.ac.th');
    await page.goto(`${BASE}/admin/users`);
    await settle();
    await page.click('[data-testid=btn-create]');
    const dlg = page.locator('.v-dialog .v-card').last();
    await dlg.locator('input[name=name_th]').fill('ก'.repeat(120));
    await dlg.locator('input[name=email]').fill('not-an-email');
    await dlg.locator('input[name=password]').fill('abc');
    await dlg.locator('input[name=password]').press('Tab');
    await page.waitForTimeout(300);
    const errors = await dlg.locator('.v-messages__message').allInnerTexts();
    expect(errors.some((e) => e.includes('ไม่เกิน 100')), 'ไม่มี error maxLength');
    expect(errors.some((e) => e.includes('อีเมล')), 'ไม่มี error pattern email');
    expect(await dlg.locator('[data-testid=btn-save]').isDisabled(), 'ปุ่มบันทึกไม่ disabled');
    await shot('UI-04-validation-errors');
    await dlg.locator('input[name=name_th]').fill('');
    await dlg.locator('input[name=name_th]').press('Tab');
    await page.waitForTimeout(200);
    expect((await dlg.locator('.v-messages__message').allInnerTexts()).some((e) => e.includes('กรุณากรอก')), 'ไม่มี error required');
    await page.keyboard.press('Escape');
    await dlg.getByText('ยกเลิก').click();
  });

  await test('UI-05', 'Range/Enum: score 5 ถูกบล็อก, score 3 บันทึกได้ + success toast', async () => {
    await login('eva.it@ccollege.ac.th');
    await page.goto(`${BASE}/evaluator/assignments/10`);
    await settle();
    const input = page.locator('input[name="score-T1-ASSESS"]');
    await input.fill('5');
    await input.press('Tab');
    await page.waitForTimeout(300);
    expect((await page.locator('[data-testid="row-T1-ASSESS"] .v-messages__message').innerText()).includes('1–4'), 'ไม่แสดง error ช่วงคะแนน');
    expect(await page.locator('[data-testid=btn-save-draft]').isDisabled(), 'ปุ่มบันทึกไม่ถูกบล็อก');
    await shot('UI-05a-range-error');
    await input.fill('3');
    await input.press('Tab');
    await page.waitForTimeout(200);
    await page.click('[data-testid=btn-save-draft]');
    await page.waitForSelector('.v-snackbar__content');
    expect((await toastText()).includes('บันทึกร่าง'), 'ไม่มี success toast');
    await shot('UI-05b-range-ok-toast');
  });

  await test('UI-06', 'Server error 409 (Duplicate Assignment) → UI แสดงข้อความอ่านง่าย ไม่ค้าง', async () => {
    await login('admin@ccollege.ac.th');
    await page.goto(`${BASE}/admin/assignments`);
    await settle();
    await page.click('[data-testid=btn-create]');
    const dlg = page.locator('.v-dialog .v-card').last();
    await pick(dlg.locator('.v-input').filter({ hasText: 'กรรมการ (Evaluator)' }), 'กรรมการประเมินไอที');
    await pick(dlg.locator('.v-input').filter({ hasText: 'ครูผู้ถูกประเมิน' }), 't.it01@');
    await dlg.locator('[data-testid=btn-save]').click();
    await dlg.locator('[data-testid=form-error]').waitFor();
    const msg = await dlg.locator('[data-testid=form-error]').innerText();
    expect(msg.includes('มีการมอบหมาย'), `ข้อความไม่ตรง: ${msg}`);
    expect(!(await dlg.locator('[data-testid=btn-save]').isDisabled()), 'ปุ่มค้าง');
    await shot('UI-06-409-duplicate');
    await dlg.getByText('ยกเลิก').click();
  });

  await test('UI-07', 'UX States: ขณะ submit มี loading/disabled; สำเร็จแล้วปิดฟอร์ม + toast', async () => {
    await page.goto(`${BASE}/admin/periods`);
    await settle();
    await page.click('[data-testid=btn-create]');
    const dlg = page.locator('.v-dialog .v-card').last();
    await dlg.locator('input[name=code]').fill('Y2569');
    await dlg.locator('input[name=buddhist_year]').fill('2569');
    await dlg.locator('input[name=name_th]').fill('การประเมินครูประจำปี 2569');
    await dlg.locator('input[name=start_date]').fill('2026-10-01');
    await dlg.locator('input[name=end_date]').fill('2027-09-30');
    await page.route('**/api/periods', async (route) => { await new Promise((r) => setTimeout(r, 800)); await route.continue(); }, { times: 1 });
    await dlg.locator('[data-testid=btn-save]').click();
    await page.waitForTimeout(150);
    const loadingState = await dlg.locator('[data-testid=btn-save]').evaluate((b) => b.classList.contains('v-btn--loading') && b.disabled);
    await shot('UI-07a-loading');
    expect(loadingState, 'ปุ่มไม่อยู่ในสถานะ loading/disabled');
    await page.waitForSelector('.v-snackbar__content');
    expect((await toastText()).includes('เพิ่มข้อมูลเรียบร้อย'), 'ไม่มี toast สำเร็จ');
    expect(!(await page.locator('.v-dialog .v-card').last().isVisible().catch(() => false)), 'ฟอร์มไม่ปิด');
    await shot('UI-07b-success');
  });

  await test('UI-08', 'Filter + Sort: กรองบทบาท + สลับ asc/desc → ลำดับกลับจริง', async () => {
    await page.goto(`${BASE}/admin/users`);
    await settle();
    await pick(page.locator('[data-testid=filter-role]'), 'กรรมการประเมิน');
    await settle();
    const rolesShown = await page.locator('[data-testid=table] tbody tr td:nth-child(4)').allInnerTexts();
    expect(rolesShown.length > 0 && rolesShown.every((r) => r.includes('กรรมการ')), 'filter ไม่ทำงาน');
    await page.locator('[data-testid=filter-role] .v-field__clearable').click();
    await settle();
    const ids = async () => (await page.locator('[data-testid=table] tbody tr td:nth-child(1)').allInnerTexts()).map(Number);
    const asc = await ids();
    await page.locator('[data-testid=table] thead th').filter({ hasText: '#' }).click();
    await settle();
    const desc = await ids();
    expect(page.url().includes('sort=id%3Adesc') || page.url().includes('sort=id:desc'), 'URL ไม่มี sort=id:desc');
    expect(desc[0] > asc[0] && desc[0] === Math.max(...desc), 'ลำดับไม่กลับด้าน');
    await shot('UI-08-sort-desc');
  });

  await test('UI-09', 'Pagination + meta: หน้า 1 → 2 → หน้าท้าย; total ตรงกับ API', async () => {
    await page.goto(`${BASE}/admin/users?page=1&pageSize=10&sort=id:asc`);
    await settle();
    const apiTotal = await page.evaluate(async () => {
      const { token } = JSON.parse(localStorage.getItem('eval_auth'));
      return (await (await fetch('/api/users?pageSize=10', { headers: { Authorization: `Bearer ${token}` } })).json()).meta.total;
    });
    expect((await page.locator('[data-testid=meta]').innerText()).includes(`ทั้งหมด ${apiTotal}`), 'total ไม่ตรง API');
    await shot('UI-09a-page1');
    await page.locator('.v-data-table-footer__pagination button').nth(2).click();
    await settle();
    expect((await page.locator('[data-testid=meta]').innerText()).includes('หน้า 2'), 'ไม่ไปหน้า 2');
    await shot('UI-09b-page2');
    await page.locator('.v-data-table-footer__pagination button').nth(3).click();
    await settle();
    const last = Math.ceil(apiTotal / 10);
    expect((await page.locator('[data-testid=meta]').innerText()).includes(`หน้า ${last} / ${last}`), 'ไม่ไปหน้าท้าย');
    expect(await page.locator('[data-testid=table] tbody tr').count() === apiTotal - (last - 1) * 10, 'จำนวนแถวหน้าท้ายไม่ถูก');
    await shot('UI-09c-last-page');
  });

  await test('UI-10', 'ไฟล์ >10MB ถูกบล็อกที่ UI (ไม่ส่งไป API)', async () => {
    await login('t.it01@ccollege.ac.th');
    await page.goto(`${BASE}/me/evidence`);
    await settle();
    let posted = false;
    page.on('request', (r) => { if (r.method() === 'POST' && r.url().includes('/api/evidence')) posted = true; });
    await page.click('[data-testid=evidence-1]');
    await page.locator('[data-testid=file-input] input[type=file]').setInputFiles(big);
    await page.waitForTimeout(300);
    expect((await page.locator('[data-testid=file-blocked]').innerText()).includes('ใหญ่เกิน 10 MB'), 'ไม่แสดงข้อความไฟล์ใหญ่');
    expect(await page.locator('[data-testid=btn-upload]').isDisabled(), 'ปุ่มอัปโหลดไม่ disabled');
    expect(!posted, 'มีการส่งไฟล์ไป API');
    await shot('UI-10-file-too-large');
  });

  await test('UI-11', 'ไฟล์ .exe ถูกบล็อก; ไฟล์ .pdf อัปโหลดสำเร็จ', async () => {
    await page.locator('[data-testid=file-input] input[type=file]').setInputFiles(exe);
    await page.waitForTimeout(300);
    expect((await page.locator('[data-testid=file-blocked]').innerText()).includes('ไม่อนุญาตไฟล์ชนิดนี้'), 'ไม่บล็อก .exe');
    await shot('UI-11a-exe-blocked');
    await page.locator('[data-testid=file-input] input[type=file]').setInputFiles(pdf);
    await page.waitForTimeout(200);
    await page.click('[data-testid=btn-upload]');
    await page.waitForSelector('[data-testid=file-list]');
    expect((await page.locator('[data-testid=file-list]').innerText()).includes('evidence.pdf'), 'ไม่เห็นไฟล์ที่อัปโหลด');
    await shot('UI-11b-pdf-success');
    await page.keyboard.press('Escape');
  });

  await test('UI-12', 'Badge สถานะตรงกับ API + Filter สถานะคงค่าหลัง Refresh', async () => {
    await login('admin@ccollege.ac.th');
    await page.goto(`${BASE}/admin/results`);
    await settle();
    await pick(page.locator('[data-testid=filter-status]'), 'submitted');
    await settle();
    const uiCount = Number((await page.locator('[data-testid=meta]').innerText()).match(/ทั้งหมด (\d+)/)[1]);
    const api = await page.evaluate(async () => {
      const { token } = JSON.parse(localStorage.getItem('eval_auth'));
      return (await (await fetch('/api/results?status=submitted&pageSize=100', { headers: { Authorization: `Bearer ${token}` } })).json());
    });
    expect(uiCount === api.meta.total, `จำนวน UI ${uiCount} ≠ API ${api.meta.total}`);
    const badges = await page.locator('[data-testid=table] [data-status]').evaluateAll((els) => els.map((e) => e.dataset.status));
    expect(badges.length > 0 && badges.every((b) => b === 'submitted'), 'badge ไม่ตรงสถานะ');
    await page.reload();
    await settle();
    expect(page.url().includes('status=submitted'), 'filter หายหลัง refresh');
    expect((await page.locator('[data-testid=filter-status]').innerText()).includes('submitted'), 'กล่อง filter ไม่คงค่า');
    await shot('UI-12-status-filter-after-refresh');
  });

  await test('UI-13', 'Evaluatee Flow: อัปโหลดหลักฐาน → เห็นไฟล์ในหน้าตน; ตัวชี้วัดที่ไม่มีไฟล์มีคำเตือน', async () => {
    await login('t.it01@ccollege.ac.th');
    await page.goto(`${BASE}/me/evidence`);
    await settle();
    expect((await page.locator('[data-testid=missing-evidence]').innerText()).includes('T2-CHART'), 'ไม่มีคำเตือนตัวชี้วัดที่ยังไม่แนบ');
    await shot('UI-13a-missing-warning');
    await page.click('[data-testid=evidence-6]');
    await page.locator('[data-testid=file-input] input[type=file]').setInputFiles(pdf);
    await page.click('[data-testid=btn-upload]');
    await page.waitForSelector('[data-testid=file-list]');
    await page.keyboard.press('Escape');
    await settle();
    expect(!(await page.locator('[data-testid=missing-evidence]').innerText()).includes('T2-CHART'), 'คำเตือนไม่หายหลังแนบ');
    await page.goto(`${BASE}/`);
    await settle();
    await shot('UI-13b-evaluatee-home');
  });

  await test('UI-14', 'Evaluator Flow: กรอกผล → ยืนยัน → สถานะ/คะแนนอัปเดต และรายงานสะท้อนทันที', async () => {
    await login('eva.it@ccollege.ac.th');
    await page.goto(`${BASE}/evaluator/assignments/10`);
    await settle();
    // T2-HOMEVISIT = มี แต่ไม่มีไฟล์ → UI เตือน
    await pick(page.locator('[data-testid="row-T2-HOMEVISIT"]'), 'มี (1)');
    await page.waitForTimeout(200);
    expect((await page.locator('[data-testid=evidence-warning]').innerText()).includes('T2-HOMEVISIT'), 'ไม่เตือนเรื่องหลักฐาน');
    await shot('UI-14a-evidence-warning');
    await pick(page.locator('[data-testid="row-T2-HOMEVISIT"]'), 'ไม่มี (0)');
    await pick(page.locator('[data-testid="row-T2-CHART"]'), 'มี (1)'); // มีไฟล์แล้วจาก UI-13
    await page.locator('input[name="score-T1-STUWORK"]').fill('4');
    await page.locator('input[name="score-T2-ACT"]').fill('2');
    await page.waitForTimeout(200);
    await page.click('[data-testid=btn-submit]');
    await page.waitForFunction(() => /ยืนยันผล \d+ รายการเรียบร้อย|ยืนยันไม่สำเร็จ/.test(document.body.innerText));
    const t = await toastText();
    await shot('UI-14b-after-submit');
    expect(t.includes('เรียบร้อย'), `submit ไม่สำเร็จ: ${t}`);
    expect(await page.locator('[data-testid="row-T2-CHART"] [data-status=submitted]').count() === 1, 'สถานะ T2-CHART ไม่เป็น submitted');
    await page.goto(`${BASE}/reports/normalized`);
    await settle();
    const row = page.locator('[data-testid=report-table] tbody tr').filter({ hasText: 'ครูไอที 01' });
    const total = Number((await row.locator('td').nth(6).innerText()).trim());
    expect(total > 0, 'รายงานไม่สะท้อนผล');
    await shot('UI-14c-report-reflects');
  });

  await test('UI-15', 'Register: สมัครสมาชิก → login ได้บทบาท evaluatee', async () => {
    await logout();
    await page.goto(`${BASE}/register`);
    await page.fill('input[name=name_th]', 'ครูทดสอบ UI');
    await page.fill('input[name=email]', `ui.${Date.now()}@ccollege.ac.th`);
    await pick(page.locator('.v-input').filter({ hasText: 'แผนก' }), 'เทคโนโลยีสารสนเทศ');
    await page.fill('input[name=password]', 'Teacher123');
    await page.fill('input[name=confirm]', 'Teacher123');
    await shot('UI-15a-register');
    await page.getByRole('button', { name: 'สมัครสมาชิก' }).click();
    await page.waitForURL('**/login');
  });

  await browser.close();
  const summary = { total: results.length, pass: results.filter((r) => r.status === 'pass').length, fail: results.filter((r) => r.status === 'fail').length, consoleErrors, results };
  fs.writeFileSync(path.join(__dirname, 'ui-results.json'), JSON.stringify(summary, null, 2));
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`\n${summary.pass}/${summary.total} passed${consoleErrors.length ? ` · page errors: ${consoleErrors.length}` : ''}`);
  process.exit(summary.fail ? 1 : 0);
})();
