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

/**
 * รอบ "ปัจจุบัน" เมื่อไม่ระบุ period_id: รอบ active ที่มีการมอบหมาย (ถ้าระบุ user → เฉพาะที่ user เกี่ยวข้อง)
 * เรียงให้รอบที่วันนี้อยู่ในช่วงมาก่อน แล้วจึงรอบที่เริ่มล่าสุด
 */
async function currentPeriod(user) {
  const qb = db('evaluation_periods as p').where('p.status', 'active')
    .whereExists(function () {
      this.select(db.raw(1)).from('assignments as a').whereRaw('a.period_id = p.id').where('a.status', 'active');
      if (user?.role === 'evaluatee') this.where('a.evaluatee_id', user.id);
      if (user?.role === 'evaluator') this.where('a.evaluator_id', user.id);
    })
    .orderByRaw('(CURDATE() BETWEEN p.start_date AND p.end_date) DESC')
    .orderBy('p.start_date', 'desc')
    .first('p.*');
  return (await qb) || db('evaluation_periods').where('status', 'active').orderBy('start_date', 'desc').first();
}
module.exports.currentPeriod = currentPeriod;
