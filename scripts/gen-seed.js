// สร้างไฟล์ db/init/02_seed.sql  (รัน: node scripts/gen-seed.js)
// รหัสผ่านทุกบัญชีตัวอย่าง = Passw0rd!
const fs = require('fs');
const path = require('path');
const HASH = '$2b$10$/HDzrTKaclNapdfN/SwDZu2kNQo95kcA/8O.gUfUNoxtZNq8vK4/i';

const q = (s) => (s === null || s === undefined ? 'NULL' : `'${String(s).replace(/'/g, "''")}'`);
const out = [];
out.push('USE eval_db;', 'SET NAMES utf8mb4;');

out.push(`INSERT INTO departments (id, code, name_th) VALUES
(1,'IT','แผนกวิชาเทคโนโลยีสารสนเทศ'),(2,'ME','แผนกวิชาเครื่องกล'),(3,'EL','แผนกวิชาอิเล็กทรอนิกส์'),
(4,'ACC','แผนกวิชาการบัญชี'),(5,'MKT','แผนกวิชาการตลาด');`);

const users = [
  [1, 'admin@ccollege.ac.th', 'ผู้ดูแลระบบ', 'admin', 1],
  [2, 'eva.it@ccollege.ac.th', 'กรรมการประเมินไอที', 'evaluator', 1],
  [3, 't.it01@ccollege.ac.th', 'ครูไอที 01', 'evaluatee', 1],
  [4, 'eva.me@ccollege.ac.th', 'กรรมการประเมินเครื่องกล', 'evaluator', 2],
  [5, 't.me01@ccollege.ac.th', 'ครูเครื่องกล 01', 'evaluatee', 2],
  [6, 't.acc01@ccollege.ac.th', 'ครูบัญชี 01', 'evaluatee', 4],
];
const depts = ['IT', 'ME', 'EL', 'ACC', 'MKT'];
const deptName = { IT: 'ไอที', ME: 'เครื่องกล', EL: 'อิเล็กทรอนิกส์', ACC: 'บัญชี', MKT: 'การตลาด' };
let id = 7;
for (let i = 0; i < 20; i++) {
  const d = depts[i % 5];
  const n = String(Math.floor(i / 5) + 2).padStart(2, '0');
  users.push([id++, `t.${d.toLowerCase()}${n}@ccollege.ac.th`, `ครู${deptName[d]} ${n}`, 'evaluatee', (i % 5) + 1]);
}
out.push('INSERT INTO users (id, email, password_hash, name_th, role, department_id) VALUES\n' +
  users.map((u) => `(${u[0]},${q(u[1])},${q(HASH)},${q(u[2])},${q(u[3])},${u[4]})`).join(',\n') + ';');

out.push(`INSERT INTO evaluation_periods (id, code, name_th, buddhist_year, start_date, end_date, status) VALUES
(1,'Y2568','การประเมินครูประจำปี 2568',2568,'2025-10-01','2026-09-30','active'),
(2,'Y2567','การประเมินครูประจำปี 2567',2567,'2024-10-01','2025-09-30','closed');`);

out.push(`INSERT INTO evaluation_topics (id, code, title_th, description, weight) VALUES
(1,'A5-1','การจัดการเรียนการสอน','คุณภาพการวางแผนการสอน สื่อ การวัดผล และผลสัมฤทธิ์ของผู้เรียน',15),
(2,'A5-2','การบริหารจัดการชั้นเรียน','บรรยากาศ กฎระเบียบ การดูแล/ให้คำปรึกษา และกิจกรรมส่งเสริม',21),
(3,'A5-3','การพัฒนาตนเองและพัฒนาวิชาชีพ','การอบรม/สัมมนา งานวิจัย แผนพัฒนาตนเอง',15),
(4,'A5-4','ด้านอื่นๆ (PA/ผลงาน/จรรยาบรรณ)','ผลงานตามหน้าที่ จรรยาบรรณ และแบบประเมิน PA',9);`);

const inds = [
  [1, 1, 'T1-PLAN', 'แผนการจัดการเรียนรู้', 'score_1_4', 'E-PLAN'],
  [2, 1, 'T1-MEDIA', 'สื่อการเรียนรู้', 'score_1_4', 'E-MEDIA'],
  [3, 1, 'T1-ASSESS', 'หลักฐานการวัดและประเมินผล', 'score_1_4', 'E-ASSESS'],
  [4, 1, 'T1-REFLECT', 'บันทึกหลังการสอน', 'yes_no', 'E-REFLECT'],
  [5, 1, 'T1-STUWORK', 'ผลงานนักเรียน', 'score_1_4', 'E-STUWORK'],
  [6, 2, 'T2-CHART', 'แผนภูมิ/ตาราง', 'yes_no', 'E-CHART'],
  [7, 2, 'T2-HOMEVISIT', 'บันทึกการเยี่ยมบ้าน', 'yes_no', 'E-HOMEVISIT'],
  [8, 2, 'T2-COUNSEL', 'บันทึกการให้คำปรึกษา', 'yes_no', 'E-COUNSEL'],
  [9, 2, 'T2-ACT', 'โครงการ/กิจกรรม', 'score_1_4', 'E-ACT'],
  [10, 3, 'T3-CERT', 'เกียรติบัตร/วุฒิบัตร', 'yes_no', 'E-CERT'],
  [11, 3, 'T3-RESEARCH', 'เอกสาร/งานวิจัย', 'score_1_4', 'E-RESEARCH'],
  [12, 3, 'T3-IDP', 'แผนพัฒนาตนเอง', 'yes_no', 'E-IDP'],
  [13, 3, 'T3-SELFASSESS', 'ผลการประเมินตนเอง', 'yes_no', 'E-SELF'],
  [14, 3, 'T3-SCHOOLPART', 'มีส่วนร่วมกิจกรรมโรงเรียน', 'score_1_4', 'E-PART'],
  [15, 4, 'T4-PA', 'แบบประเมิน PA', 'yes_no', 'E-PA'],
  [16, 4, 'T4-WORK', 'ผลงานที่เกิดจากหน้าที่', 'score_1_4', 'E-WORK'],
  [17, 4, 'T4-ETHICS', 'จรรยาบรรณวิชาชีพ', 'score_1_4', 'E-ETHICS'],
];
out.push('INSERT INTO indicators (id, topic_id, code, name_th, type, weight) VALUES\n' +
  inds.map((r) => `(${r[0]},${r[1]},${q(r[2])},${q(r[3])},${q(r[4])},1.00)`).join(',\n') + ';');
out.push('INSERT INTO evidence_types (id, code, name_th) VALUES\n' +
  inds.map((r, i) => `(${i + 1},${q(r[5])},${q('หลักฐาน: ' + r[3])})`).join(',\n') + ';');
out.push('INSERT INTO indicator_evidence (indicator_id, evidence_type_id) VALUES\n' +
  inds.map((r, i) => `(${r[0]},${i + 1})`).join(',') + ';');

// assignments: id 10 = eva.it -> t.it01 (user 3), id 11 = eva.me -> t.me01, id 12 = eva.it -> t.acc01
const asg = [[10, 2, 3, 1], [11, 4, 5, 2], [12, 2, 6, 4]];
let aid = 13;
for (const u of users.filter((x) => x[0] >= 7)) asg.push([aid++, u[4] === 2 || u[4] === 3 ? 4 : 2, u[0], u[4]]);
out.push('INSERT INTO assignments (id, period_id, evaluator_id, evaluatee_id, dept_id) VALUES\n' +
  asg.map((a) => `(${a[0]},1,${a[1]},${a[2]},${a[3]})`).join(',\n') + ';');

// results
const res = [];
let rid = 101;
// 101: assignment 10, T1-REFLECT yes_no=1 (draft) — มีไฟล์แนบ 1 ไฟล์ (ใช้ทดสอบ Evidence Rule)
res.push([rid++, 10, 2, 3, 4, null, 1, 'draft']);
res.push([rid++, 10, 2, 3, 1, 3, null, 'submitted']);
res.push([rid++, 10, 2, 3, 2, 4, null, 'submitted']);
// assignment 11 (t.me01) ประเมินครบทุกตัวชี้วัด → ใช้ตรวจสูตร Normalized /60
const me = [4, 3, 3, 1, 2, 1, 1, 0, 3, 1, 4, 1, 1, 2, 1, 3, 4];
inds.forEach((ind, i) => {
  const yn = ind[4] === 'yes_no';
  res.push([rid++, 11, 4, 5, ind[0], yn ? null : me[i], yn ? me[i] : null, 'submitted']);
});
out.push('INSERT INTO evaluation_results (id, assignment_id, period_id, evaluator_id, evaluatee_id, indicator_id, score, value_yes_no, status, submitted_at) VALUES\n' +
  res.map((r) => `(${r[0]},${r[1]},1,${r[2]},${r[3]},${r[4]},${r[5] ?? 'NULL'},${r[6] ?? 'NULL'},'${r[7]}',${r[7] === 'submitted' ? 'NOW()' : 'NULL'})`).join(',\n') + ';');

out.push(`INSERT INTO attachments (result_id, period_id, evaluatee_id, indicator_id, evidence_type_id, uploaded_by, file_name, mime_type, size_bytes, storage_path) VALUES
(101,1,3,4,4,3,'reflection_it01.pdf','application/pdf',1024,'seed/reflection_it01.pdf');`);

fs.writeFileSync(path.join(__dirname, '..', 'db', 'init', '02_seed.sql'), out.join('\n\n') + '\n');
console.log('wrote 02_seed.sql: users', users.length, 'assignments', asg.length, 'results', res.length);
