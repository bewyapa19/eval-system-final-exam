const db = require('../db');
const { forbidden, notFound } = require('../utils/httpError');

/** กฎสิทธิ์ (กัน IDOR): admin เห็นทั้งหมด / evaluator เฉพาะงานที่ตนประเมิน / evaluatee เฉพาะของตนเอง */
function canAccessAssignment(user, a) {
  if (user.role === 'admin') return true;
  if (user.role === 'evaluator') return Number(a.evaluator_id) === Number(user.id);
  return Number(a.evaluatee_id) === Number(user.id);
}

async function loadAssignment(id) {
  const a = await db('assignments as a')
    .join('evaluation_periods as p', 'p.id', 'a.period_id')
    .select('a.*', 'p.status as period_status')
    .where('a.id', id).first();
  if (!a) throw notFound('การมอบหมาย');
  return a;
}

async function getAccessibleAssignment(user, id) {
  const a = await loadAssignment(id);
  if (!canAccessAssignment(user, a)) throw forbidden();
  return a;
}

/** จำกัดแถวของ query ตามบทบาท (alias ของตาราง assignments ต้องเป็น a) */
function scopeByRole(qb, user, { evaluatorCol = 'a.evaluator_id', evaluateeCol = 'a.evaluatee_id' } = {}) {
  if (user.role === 'evaluator') qb.where(evaluatorCol, user.id);
  else if (user.role === 'evaluatee') qb.where(evaluateeCol, user.id);
  return qb;
}

/** evaluator: ผู้ถูกประเมินที่อยู่ใน assignments ของตน */
async function evaluatorHasEvaluatee(evaluatorId, evaluateeId, periodId) {
  const qb = db('assignments').where({ evaluator_id: evaluatorId, evaluatee_id: evaluateeId, status: 'active' });
  if (periodId) qb.where('period_id', periodId);
  return Boolean(await qb.first('id'));
}

module.exports = { canAccessAssignment, loadAssignment, getAccessibleAssignment, scopeByRole, evaluatorHasEvaluatee };
