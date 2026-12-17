const db = require('../db');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/**
 * คะแนน Normalized เต็ม 60
 *   r (ต่อตัวชี้วัด) = score_1_4 → (score - min)/(max - min)  [min=1,max=4 → (score-1)/3]
 *                     yes_no    → 0 หรือ 1
 *   คะแนนหัวข้อ    = weight_topic × Σ(weight_i × r_i) / Σ(weight_i)     (ตัวชี้วัดที่ยังไม่มีผล = 0)
 *   total          = Σ คะแนนหัวข้อ  (A5-1 15 + A5-2 21 + A5-3 15 + A5-4 9 = 60)
 * นับเฉพาะผลที่ submitted/locked (include_draft=1 เพื่อรวม draft) — ถ้ามีกรรมการหลายคน ใช้ค่าเฉลี่ย r
 */
async function normalized({ period_id, department_id, evaluatee_id, include_draft, scope }) {
  const topics = await db('evaluation_topics').where('active', 1).orderBy('code');
  const indicators = await db('indicators').where('active', 1).whereIn('topic_id', topics.map((t) => t.id));

  const people = db('assignments as a')
    .join('users as ee', 'ee.id', 'a.evaluatee_id')
    .leftJoin('departments as d', 'd.id', 'a.dept_id')
    .where('a.period_id', period_id).where('a.status', 'active')
    .distinct('a.evaluatee_id', 'ee.name_th as evaluatee_name', 'a.dept_id as department_id', 'd.name_th as department_name')
    .orderBy('ee.name_th');
  if (department_id) people.where('a.dept_id', department_id);
  if (evaluatee_id) people.where('a.evaluatee_id', evaluatee_id);
  if (scope) scope(people);
  const evaluatees = await people;

  const results = evaluatees.length
    ? await db('evaluation_results as r').join('assignments as a', 'a.id', 'r.assignment_id')
      .where('r.period_id', period_id).where('a.status', 'active')
      .whereIn('r.evaluatee_id', evaluatees.map((e) => e.evaluatee_id))
      .whereIn('r.status', include_draft ? ['draft', 'submitted', 'locked'] : ['submitted', 'locked'])
      .select('r.evaluatee_id', 'r.indicator_id', 'r.score', 'r.value_yes_no')
    : [];

  return evaluatees.map((e) => {
    const row = { evaluatee_id: e.evaluatee_id, evaluatee_name: e.evaluatee_name, department_id: e.department_id, department_name: e.department_name };
    let total = 0;
    let evaluated = 0;
    for (const t of topics) {
      const inds = indicators.filter((i) => i.topic_id === t.id);
      const wSum = inds.reduce((s, i) => s + Number(i.weight), 0);
      let acc = 0;
      for (const ind of inds) {
        const rs = results.filter((r) => r.evaluatee_id === e.evaluatee_id && r.indicator_id === ind.id).map((r) => (ind.type === 'yes_no'
          ? Number(r.value_yes_no) === 1 ? 1 : 0
          : Math.min(1, Math.max(0, (Number(r.score) - ind.min_score) / (ind.max_score - ind.min_score)))));
        if (rs.length) evaluated += 1;
        const rAvg = rs.length ? rs.reduce((s, v) => s + v, 0) / rs.length : 0;
        acc += Number(ind.weight) * rAvg;
      }
      const topicScore = wSum ? (Number(t.weight) * acc) / wSum : 0;
      row[t.code] = round2(topicScore);
      total += topicScore;
    }
    row.total = round2(total);
    row.max_total = round2(topics.reduce((s, t) => s + Number(t.weight), 0));
    row.indicators_evaluated = evaluated;
    row.indicators_total = indicators.length;
    return row;
  });
}

/**
 * ความคืบหน้าต่อแผนก: total = (จำนวนงานที่มอบหมาย active) × (จำนวนตัวชี้วัด active)
 *                    submitted = จำนวนผลที่ status submitted/locked ของงานเหล่านั้น
 *                    percent = submitted/total×100 (ปัด 2 ตำแหน่ง; total = 0 → 0)
 */
async function progress({ period_id, scope }) {
  const { n: indicatorCount } = await db('indicators').where('active', 1).count({ n: '*' }).first();
  const qb = db('departments as d')
    .leftJoin('assignments as a', (j) => j.on('a.dept_id', 'd.id').andOn('a.period_id', db.raw('?', [period_id])).andOn('a.status', db.raw("'active'")))
    .leftJoin('evaluation_results as r', (j) => j.on('r.assignment_id', 'a.id').andOnIn('r.status', ['submitted', 'locked']))
    .groupBy('d.id', 'd.name_th', 'd.code')
    .orderBy('d.id')
    .select('d.id as department_id', 'd.code as department_code', 'd.name_th as department',
      db.raw('COUNT(DISTINCT a.id) AS assignments'), db.raw('COUNT(r.id) AS submitted'));
  if (scope) scope(qb);
  const rows = await qb;
  return rows.map((r) => {
    const total = Number(r.assignments) * Number(indicatorCount);
    const submitted = Number(r.submitted);
    return { department_id: r.department_id, department_code: r.department_code, department: r.department, assignments: Number(r.assignments),
      submitted, total, percent: total === 0 ? 0 : round2((submitted / total) * 100) };
  });
}

module.exports = { normalized, progress, round2 };
