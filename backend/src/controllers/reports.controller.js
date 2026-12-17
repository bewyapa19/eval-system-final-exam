const db = require('../db');
const { validate } = require('../utils/validate');
const { forbidden } = require('../utils/httpError');
const reports = require('../services/reports.service');
const { currentPeriod } = require('../services/access');

async function resolvePeriod(query, user) {
  const q = validate(query, {
    period_id: { type: 'int', min: 1 }, department_id: { type: 'int', min: 1 }, evaluatee_id: { type: 'int', min: 1 }, include_draft: { type: 'bool' },
  });
  if (!q.period_id) {
    const p = await currentPeriod(user && user.role !== 'admin' ? user : null);
    q.period_id = p?.id ?? 0;
  }
  return q;
}

/** จำกัดข้อมูลรายงานตามบทบาท (ใช้กับ query ที่มี alias a = assignments) */
const roleScope = (user) => (qb) => {
  if (user.role === 'evaluator') qb.where('a.evaluator_id', user.id);
  if (user.role === 'evaluatee') qb.where('a.evaluatee_id', user.id);
};

exports.normalized = async (req, res) => {
  const q = await resolvePeriod(req.query, req.user);
  if (req.user.role === 'evaluatee' && q.evaluatee_id && q.evaluatee_id !== Number(req.user.id)) throw forbidden();
  const data = await reports.normalized({ ...q, scope: roleScope(req.user) });
  res.json({ period_id: q.period_id, formula: 'score_1_4: r=(score-1)/3, yes_no: r=0|1; topic = weight × Σ(w·r)/Σw; total /60', data });
};

exports.progress = async (req, res) => {
  const q = await resolvePeriod(req.query, req.user);
  const scope = req.user.role === 'admin' ? null : (qb) => {
    // ผู้ที่ไม่ใช่ admin เห็นเฉพาะงานของตนในตัวเลขความคืบหน้า
    if (req.user.role === 'evaluator') qb.where((w) => w.where('a.evaluator_id', req.user.id).orWhereNull('a.id'));
    if (req.user.role === 'evaluatee') qb.where((w) => w.where('a.evaluatee_id', req.user.id).orWhereNull('a.id'));
  };
  const data = await reports.progress({ period_id: q.period_id, scope });
  res.json({ period_id: q.period_id, data });
};

/** GET /task3/reports/normalized?period_id=1 */
exports.task3 = async (req, res) => {
  const q = await resolvePeriod(req.query, req.user);
  res.json(await reports.normalized({ ...q, scope: roleScope(req.user) }));
};

/** GET /task5/reports/progress?period_id=1 → [{ department, submitted, total, percent }] */
exports.task5 = async (req, res) => {
  const q = await resolvePeriod(req.query, req.user);
  const rows = await reports.progress({ period_id: q.period_id });
  res.json(rows.map(({ department, submitted, total, percent }) => ({ department, submitted, total, percent })));
};
