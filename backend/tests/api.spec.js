// ชุดทดสอบแบบบูรณาการ (API ↔ DB จริง) — ครอบคลุมเกณฑ์ข้อ 2.1 Backend และ Test Cases ข้อ 2.8
import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const app = require('../src/app');
const db = require('../src/db');

const api = () => request(app);
const tokens = {};
const login = async (email) => (await api().post('/api/auth/login').send({ email, password: 'Passw0rd!' })).body.token;
const as = (role) => ({ Authorization: `Bearer ${tokens[role]}` });

const PDF = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n');
const EXE = Buffer.concat([Buffer.from('MZ'), Buffer.alloc(256, 0x90)]);

beforeAll(async () => {
  tokens.admin = await login('admin@ccollege.ac.th');
  tokens.evaluator = await login('eva.it@ccollege.ac.th'); // id 2 — ประเมิน assignment 10, 12
  tokens.evaluatorMe = await login('eva.me@ccollege.ac.th'); // id 4 — assignment 11
  tokens.evaluatee = await login('t.it01@ccollege.ac.th'); // id 3 — assignment 10
});

describe('Auth', () => {
  it('TC-AUTH-01 login ถูกต้อง → 200 + token', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'admin@ccollege.ac.th', password: 'Passw0rd!' });
    expect(res.status).toBe(200);
    expect(res.body.access_token).toBeTruthy();
    expect(res.body.user.role).toBe('admin');
  });
  it('TC-AUTH-02 รหัสผ่านผิด → 401', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'admin@ccollege.ac.th', password: 'wrong123' });
    expect(res.status).toBe(401);
  });
  it('TC-AUTH-03 register → 201 role=evaluatee, อีเมลซ้ำ → 409, รหัสอ่อน → 400', async () => {
    const body = { email: 'new.teacher@ccollege.ac.th', name: 'ครูใหม่', password: 'Teacher123', department_id: 1 };
    const ok = await api().post('/api/auth/register').send(body);
    expect(ok.status).toBe(201);
    expect(ok.body.user.role).toBe('evaluatee');
    expect((await api().post('/api/auth/register').send(body)).status).toBe(409);
    expect((await api().post('/api/auth/register').send({ ...body, email: 'x@y.th', password: '123' })).status).toBe(400);
  });
  it('TC-AUTH-04 ไม่มี token → 401', async () => {
    const res = await api().get('/api/results');
    expect(res.status).toBe(401);
  });
  it('TC-AUTH-05 token ปลอม → 401', async () => {
    expect((await api().get('/api/results').set('Authorization', 'Bearer abc.def.ghi')).status).toBe(401);
  });
});

describe('CRUD ครบทุกโมดูล', () => {
  it('Users: create/get/update/delete + evaluator เข้าไม่ได้ (403)', async () => {
    const c = await api().post('/api/users').set(as('admin')).send({ email: 'crud.user@ccollege.ac.th', name_th: 'ผู้ใช้ทดสอบ', password: 'Passw0rd1', role: 'evaluator', department_id: 2 });
    expect(c.status).toBe(201);
    expect((await api().get(`/api/users/${c.body.id}`).set(as('admin'))).body.email).toBe('crud.user@ccollege.ac.th');
    expect((await api().put(`/api/users/${c.body.id}`).set(as('admin')).send({ name_th: 'แก้ชื่อ' })).body.name_th).toBe('แก้ชื่อ');
    expect((await api().delete(`/api/users/${c.body.id}`).set(as('admin'))).status).toBe(204);
    expect((await api().get('/api/users').set(as('evaluator'))).status).toBe(403);
  });
  it('Topics/Indicators/Periods: create → update → delete', async () => {
    const t = await api().post('/api/topics').set(as('admin')).send({ code: 'TST', title_th: 'หัวข้อทดสอบ', weight: 5 });
    expect(t.status).toBe(201);
    const i = await api().post('/api/indicators').set(as('admin')).send({ topic_id: t.body.id, code: 'TST-1', name_th: 'ตัวชี้วัดทดสอบ', type: 'yes_no', evidence_type_ids: [1, 2] });
    expect(i.status).toBe(201);
    expect(i.body.evidence_types).toHaveLength(2);
    expect((await api().put(`/api/indicators/${i.body.id}`).set(as('admin')).send({ weight: 2 })).body.weight).toBe(2);
    expect((await api().delete(`/api/indicators/${i.body.id}`).set(as('admin'))).status).toBe(204);
    expect((await api().delete(`/api/topics/${t.body.id}`).set(as('admin'))).status).toBe(204);

    const p = await api().post('/api/periods').set(as('admin')).send({ code: 'Y2569', name_th: 'รอบ 2569', buddhist_year: 2569, start_date: '2026-10-01', end_date: '2027-09-30' });
    expect(p.status).toBe(201);
    expect((await api().post('/api/periods').set(as('admin')).send({ code: 'BAD', name_th: 'วันผิด', buddhist_year: 2569, start_date: '2027-10-01', end_date: '2026-09-30' })).status).toBe(400);
    expect((await api().delete(`/api/periods/${p.body.id}`).set(as('admin'))).status).toBe(204);
  });
  it('Validation: required/enum ผิด → 400 พร้อม details', async () => {
    const res = await api().post('/api/indicators').set(as('admin')).send({ topic_id: 1, code: 'X1', name_th: 'x', type: 'abc' });
    expect(res.status).toBe(400);
    expect(res.body.details).toBeTruthy();
  });
  it('Evidence/Results/Assignments list ใช้งานได้', async () => {
    for (const r of ['evidence', 'results', 'assignments', 'indicators', 'topics', 'periods', 'users']) {
      const res = await api().get(`/api/${r}`).set(as('admin'));
      expect(res.status, r).toBe(200);
      expect(res.body.meta).toHaveProperty('total');
    }
  });
});

describe('Search / Sort / Pagination', () => {
  it('q พบ/ไม่พบ บน users และ indicators (ไม่พบ = ลิสต์ว่าง ไม่ error)', async () => {
    const found = await api().get('/api/users?q=ไอที').set(as('admin'));
    expect(found.status).toBe(200);
    expect(found.body.data.length).toBeGreaterThan(0);
    found.body.data.forEach((u) => expect(`${u.name_th} ${u.email}`).toMatch(/ไอที|it/i));
    const ind = await api().get('/api/indicators?q=PLAN').set(as('admin'));
    expect(ind.body.data.every((i) => /PLAN/i.test(i.code + i.name_th))).toBe(true);
    const none = await api().get('/api/users?q=zzzz-not-exist').set(as('admin'));
    expect(none.status).toBe(200);
    expect(none.body.data).toEqual([]);
    expect(none.body.meta.total).toBe(0);
  });
  it('sort asc/desc กลับด้านกันจริง', async () => {
    const asc = (await api().get('/api/users?sort=id:asc&pageSize=100').set(as('admin'))).body.data.map((u) => u.id);
    const desc = (await api().get('/api/users?sort=id:desc&pageSize=100').set(as('admin'))).body.data.map((u) => u.id);
    expect(desc).toEqual([...asc].reverse());
    expect((await api().get('/api/users?sort=password_hash:asc').set(as('admin'))).status).toBe(400);
  });
  it('pagination: page=1, page=2, หน้าท้าย + meta ถูกต้อง', async () => {
    const p1 = (await api().get('/api/users?page=1&pageSize=10').set(as('admin'))).body;
    const p2 = (await api().get('/api/users?page=2&pageSize=10').set(as('admin'))).body;
    expect(p1.data).toHaveLength(10);
    expect(p2.data).toHaveLength(10);
    expect(p2.meta).toMatchObject({ page: 2, pageSize: 10, total: p1.meta.total });
    const last = (await api().get(`/api/users?page=${p1.meta.totalPages}&pageSize=10`).set(as('admin'))).body;
    expect(last.data.length).toBe(p1.meta.total - (p1.meta.totalPages - 1) * 10);
    expect(p1.data.map((u) => u.id)).not.toEqual(expect.arrayContaining(p2.data.map((u) => u.id)));
  });
  it('คิวรีรวม q+sort+page เรียก 2 รอบได้ผลเหมือนเดิม (idempotent)', async () => {
    const url = '/api/users?q=ครู&sort=name_th:desc&page=1&pageSize=5';
    const a = (await api().get(url).set(as('admin'))).body;
    const b = (await api().get(url).set(as('admin'))).body;
    expect(a).toEqual(b);
  });
  it('filter: period/department/evaluatee ทำให้ผลลดลงตามเงื่อนไข', async () => {
    const all = (await api().get('/api/assignments?pageSize=100').set(as('admin'))).body;
    const it = (await api().get('/api/assignments?pageSize=100&department_id=1').set(as('admin'))).body;
    expect(it.meta.total).toBeLessThan(all.meta.total);
    expect(it.data.every((a) => a.dept_id === 1)).toBe(true);
    const one = (await api().get('/api/results?evaluatee_id=5&period_id=1&pageSize=100').set(as('admin'))).body;
    expect(one.data.every((r) => r.evaluatee_id === 5)).toBe(true);
  });
});

describe('สิทธิ์การเข้าถึง (RBAC + IDOR)', () => {
  it('Admin เห็นผลหลายผู้ถูกประเมิน', async () => {
    const res = await api().get('/api/results?period_id=1&pageSize=100').set(as('admin'));
    expect(new Set(res.body.data.map((r) => r.evaluatee_id)).size).toBeGreaterThan(1);
  });
  it('Evaluator: งานของตน 200 / ของคนอื่น 403', async () => {
    expect((await api().get('/api/results?assignment_id=10').set(as('evaluator'))).status).toBe(200);
    expect((await api().get('/api/results?assignment_id=11').set(as('evaluator'))).status).toBe(403);
    const list = (await api().get('/api/results?pageSize=100').set(as('evaluator'))).body.data;
    expect(list.every((r) => r.evaluator_id === 2)).toBe(true);
  });
  it('Evaluatee: ของตน 200 / ของคนอื่น 403', async () => {
    expect((await api().get('/api/results?assignment_id=10').set(as('evaluatee'))).status).toBe(200);
    expect((await api().get('/api/results?assignment_id=11').set(as('evaluatee'))).status).toBe(403);
    expect((await api().get('/api/results/104').set(as('evaluatee'))).status).toBe(403);
  });
  it('TC 2.8.1 /task1 IDOR Guard: user_id=3&assignment_id=10 → 200, assignment_id=11 → 403 forbidden', async () => {
    const ok = await api().get('/task1/evaluation-results?user_id=3&assignment_id=10').set(as('evaluatee'));
    expect(ok.status).toBe(200);
    expect(ok.body.data.every((r) => r.assignment_id === 10)).toBe(true);
    const bad = await api().get('/task1/evaluation-results?user_id=3&assignment_id=11').set(as('evaluatee'));
    expect(bad.status).toBe(403);
    expect(bad.body).toEqual({ error: 'forbidden' });
    expect((await api().get('/task1/evaluation-results?user_id=3&assignment_id=11').set(as('admin'))).status).toBe(200);
  });
  it('Evaluatee บันทึกผลไม่ได้ (403)', async () => {
    expect((await api().post('/api/results').set(as('evaluatee')).send({ assignment_id: 10, indicator_id: 1, score: 4 })).status).toBe(403);
  });
});

describe('ผลการประเมิน (Results)', () => {
  it('Score range: 0 และ 5 → 400, 3 → ผ่าน', async () => {
    for (const score of [0, 5]) {
      const res = await api().post('/api/results').set(as('evaluator')).send({ assignment_id: 10, indicator_id: 5, score });
      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/score/);
    }
    const ok = await api().post('/api/results').set(as('evaluator')).send({ assignment_id: 10, indicator_id: 5, score: 3 });
    expect([200, 201]).toContain(ok.status);
    expect(ok.body.score).toBe(3);
  });
  it('TC 2.8.2 Evidence Rule: ลบไฟล์ของ result 101 → submit → 400 EVIDENCE_REQUIRED; แนบไฟล์ → ผ่าน', async () => {
    const files = (await api().get('/api/evidence?result_id=101').set(as('admin'))).body.data;
    for (const f of files) expect((await api().delete(`/api/evidence/${f.id}`).set(as('admin'))).status).toBe(204);
    const fail = await api().patch('/task2/results/101/submit').set(as('evaluator'));
    expect(fail.status).toBe(400);
    expect(fail.body.error).toBe('EVIDENCE_REQUIRED');

    const up = await api().post('/api/me/evidence').set(as('evaluatee')).field('indicator_id', '4').attach('file', PDF, 'reflect.pdf');
    expect(up.status).toBe(201);
    expect(up.body.result_id).toBe(101);
    const ok = await api().patch('/api/results/101').set(as('evaluator')).send({ status: 'submitted' });
    expect(ok.status).toBe(200);
    expect(ok.body.status).toBe('submitted');
    expect(ok.body.submitted_at).toBeTruthy();
  });
  it('413 ไฟล์ใหญ่เกิน 10MB', async () => {
    const big = Buffer.concat([PDF, Buffer.alloc(10 * 1024 * 1024 + 1)]);
    const res = await api().post('/api/me/evidence').set(as('evaluatee')).field('indicator_id', '1').attach('file', big, 'big.pdf');
    expect(res.status).toBe(413);
  });
  it('415 ไฟล์ .exe ถูกปฏิเสธ (แม้ปลอมนามสกุลเป็น .pdf)', async () => {
    const exe = await api().post('/api/me/evidence').set(as('evaluatee')).field('indicator_id', '1').attach('file', EXE, 'virus.exe');
    expect(exe.status).toBe(415);
    expect(exe.body.details.accepted).toContain('application/pdf');
    const fake = await api().post('/api/me/evidence').set(as('evaluatee')).field('indicator_id', '1').attach('file', EXE, 'fake.pdf');
    expect(fake.status).toBe(415);
  });
  it('Regression: มีรอบใหม่ (active แต่ยังไม่มีการมอบหมาย) → อัปโหลดโดยไม่ระบุรอบยังเข้ารอบที่มีงานของตน', async () => {
    const p = await api().post('/api/periods').set(as('admin')).send({ code: 'Y2570', name_th: 'รอบอนาคต', buddhist_year: 2570, start_date: '2026-10-01', end_date: '2027-09-30' });
    expect(p.status).toBe(201);
    const up = await api().post('/api/me/evidence').set(as('evaluatee')).field('indicator_id', '2').attach('file', PDF, 'media.pdf');
    expect(up.status).toBe(201);
    expect(up.body.period_id).toBe(1);
    const rep = await api().get('/api/reports/normalized').set(as('evaluatee'));
    expect(rep.body.period_id).toBe(1);
    await api().delete(`/api/periods/${p.body.id}`).set(as('admin'));
  });
  it('ประวัติ (History) ของกรรมการบันทึกการแก้คะแนน/ส่งผล', async () => {
    const h = (await api().get('/api/history').set(as('evaluator'))).body;
    expect(h.data.some((x) => x.action === 'submit')).toBe(true);
    const e = (await api().get('/api/history').set(as('evaluatee'))).body;
    expect(e.data.some((x) => x.action === 'upload')).toBe(true);
  });
});

describe('Assignments', () => {
  it('TC 2.8.4 สร้างใหม่ → 201 + GET พบ 1 ระเบียน; ซ้ำ → 409 DUPLICATE_ASSIGNMENT', async () => {
    const body = { evaluator_id: 4, evaluatee_id: 3, period_id: 1, dept_id: 1 };
    const c = await api().post('/task4/assignments').set(as('admin')).send(body);
    expect(c.status).toBe(201);
    const g = await api().get('/api/assignments?evaluator_id=4&evaluatee_id=3&period_id=1').set(as('admin'));
    expect(g.body.meta.total).toBe(1);
    const dup = await api().post('/api/assignments').set(as('admin')).send(body);
    expect(dup.status).toBe(409);
    expect(dup.body.error).toBe('DUPLICATE_ASSIGNMENT');
  });
  it('มอบหมายผิดบทบาท → 400', async () => {
    expect((await api().post('/api/assignments').set(as('admin')).send({ evaluator_id: 3, evaluatee_id: 5, period_id: 1 })).status).toBe(400);
  });
});

describe('Reports', () => {
  it('TC 2.8.3 Normalized /60 ตรงกับคำนวณมือ (ครูเครื่องกล 01: 11 + 14 + 13 + 8 = 46)', async () => {
    const res = await api().get('/api/reports/normalized?period_id=1&evaluatee_id=5').set(as('admin'));
    expect(res.body.data[0]).toMatchObject({ 'A5-1': 11, 'A5-2': 14, 'A5-3': 13, 'A5-4': 8, total: 46, max_total: 60 });
    const t3 = await api().get('/task3/reports/normalized?period_id=1').set(as('admin'));
    expect(t3.status).toBe(200);
    expect(t3.body.find((r) => r.evaluatee_id === 5).total).toBe(46);
  });
  it('TC 2.8.5 Progress ต่อแผนกตรงกับการนับจากฐานข้อมูลจริง', async () => {
    const res = await api().get('/task5/reports/progress?period_id=1').set(as('admin'));
    expect(res.status).toBe(200);
    const [{ n: indCount }] = await db('indicators').where('active', 1).count({ n: '*' });
    const rows = await db('departments as d')
      .select('d.name_th',
        db.raw("(SELECT COUNT(*) FROM assignments a WHERE a.dept_id=d.id AND a.period_id=1 AND a.status='active') AS asg"),
        db.raw("(SELECT COUNT(*) FROM evaluation_results r JOIN assignments a ON a.id=r.assignment_id WHERE a.dept_id=d.id AND a.period_id=1 AND a.status='active' AND r.status IN ('submitted','locked')) AS sub"));
    for (const r of rows) {
      const api = res.body.find((x) => x.department === r.name_th);
      const total = Number(r.asg) * Number(indCount);
      expect(api).toEqual({ department: r.name_th, submitted: Number(r.sub), total, percent: total ? Math.round((Number(r.sub) / total) * 10000) / 100 : 0 });
    }
  });
  it('Evaluatee เห็นรายงานเฉพาะของตน', async () => {
    const res = await api().get('/api/reports/normalized?period_id=1').set(as('evaluatee'));
    expect(res.body.data.every((r) => r.evaluatee_id === 3)).toBe(true);
  });
});

describe('E2E: Login → assignments → upload evidence → กรอกผล → submit → reports (+ Security ในชุดเดียวกัน)', () => {
  it('flow ครบเส้นทาง', async () => {
    const before = (await api().get('/api/reports/normalized?period_id=1&evaluatee_id=3').set(as('admin'))).body.data[0].total;
    // 1) ผู้ถูกประเมินอัปโหลดหลักฐานตัวชี้วัด T2-CHART (yes_no)
    const up = await api().post('/api/evidence').set(as('evaluatee')).field('indicator_id', '6').attach('file', PDF, 'chart.pdf');
    expect(up.status).toBe(201);
    // 2) กรรมการดูงานของตน
    const asg = (await api().get('/api/assignments').set(as('evaluator'))).body.data;
    expect(asg.map((a) => a.id)).toContain(10);
    // 3) กรอกผล + submit
    const r1 = await api().post('/api/results').set(as('evaluator')).send({ assignment_id: 10, indicator_id: 6, value_yes_no: 1, status: 'submitted' });
    expect([200, 201]).toContain(r1.status);
    expect(r1.body.status).toBe('submitted');
    // 4) รายงานสะท้อนผลทันที (+21 × 1/4 = 5.25)
    const after = (await api().get('/api/reports/normalized?period_id=1&evaluatee_id=3').set(as('admin'))).body.data[0].total;
    expect(after).toBeGreaterThan(before);
    // Security ในชุดเดียวกัน
    expect((await api().get('/task1/evaluation-results?user_id=3&assignment_id=11').set(as('evaluatee'))).status).toBe(403);
    expect((await api().post('/api/evidence').set(as('evaluatee')).field('indicator_id', '1').attach('file', EXE, 'a.exe')).status).toBe(415);
  });
  it('ปิดรอบ → ผลถูก locked และแก้ไม่ได้ (409) → เปิดรอบคืน', async () => {
    const close = await api().patch('/api/periods/1/close').set(as('admin'));
    expect(close.body.status).toBe('closed');
    const r = (await api().get('/api/results/102').set(as('admin'))).body;
    expect(r.status).toBe('locked');
    expect((await api().put('/api/results/102').set(as('evaluator')).send({ score: 1 })).status).toBe(409);
    expect((await api().patch('/api/periods/1/reopen').set(as('admin'))).body.status).toBe('active');
  });
});

describe('System', () => {
  it('health → 200 db up', async () => {
    const res = await api().get('/api/system/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'up' });
  });
  it('openapi.json ครอบคลุมทุกหมวด', async () => {
    const spec = (await api().get('/openapi.json')).body;
    for (const p of ['/users', '/topics', '/indicators', '/periods', '/assignments', '/results', '/evidence']) expect(spec.paths[p]).toBeTruthy();
  });
});
