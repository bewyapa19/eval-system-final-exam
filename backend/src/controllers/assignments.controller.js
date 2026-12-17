const db = require('../db');
const { validate } = require('../utils/validate');
const { parseListQuery, applySearch, paginate, applyFilters } = require('../utils/list');
const { notFound, conflict, badRequest } = require('../utils/httpError');
const { scopeByRole, getAccessibleAssignment } = require('../services/access');

const base = () => db('assignments as a')
  .join('evaluation_periods as p', 'p.id', 'a.period_id')
  .join('users as er', 'er.id', 'a.evaluator_id')
  .join('users as ee', 'ee.id', 'a.evaluatee_id')
  .leftJoin('departments as d', 'd.id', 'a.dept_id')
  .select(
    'a.*', 'p.code as period_code', 'p.name_th as period_name', 'p.status as period_status',
    'er.name_th as evaluator_name', 'ee.name_th as evaluatee_name', 'ee.email as evaluatee_email', 'd.name_th as department_name',
    db.raw("(SELECT COUNT(*) FROM evaluation_results r WHERE r.assignment_id = a.id AND r.status IN ('submitted','locked')) AS submitted_count"),
    db.raw("(SELECT COUNT(*) FROM evaluation_results r WHERE r.assignment_id = a.id AND r.status = 'draft') AS draft_count"),
    db.raw("(SELECT COUNT(*) FROM evaluation_results r WHERE r.assignment_id = a.id AND r.status = 'locked') AS locked_count"),
    db.raw('(SELECT COUNT(*) FROM indicators WHERE active = 1) AS indicator_count'),
  );

/** สถานะการประเมินรวมของงาน: draft (ยังไม่ครบ/ยังไม่ยืนยัน) / submitted (ยืนยันครบ) / locked (ปิดรอบ) */
const withEvalStatus = (row) => {
  if (!row) return row;
  const total = Number(row.indicator_count);
  let evaluation_status = 'draft';
  if (Number(row.locked_count) > 0 && Number(row.locked_count) >= Number(row.submitted_count) && row.period_status === 'closed') evaluation_status = 'locked';
  else if (total > 0 && Number(row.submitted_count) >= total) evaluation_status = 'submitted';
  return { ...row, evaluation_status, progress_percent: total ? Math.round((Number(row.submitted_count) / total) * 10000) / 100 : 0 };
};

const RULES = {
  period_id: { type: 'int', required: true, min: 1 },
  evaluator_id: { type: 'int', required: true, min: 1 },
  evaluatee_id: { type: 'int', required: true, min: 1 },
  dept_id: { type: 'int', min: 1, nullable: true },
  status: { enum: ['active', 'cancelled'] },
};

async function checkPeople(d) {
  const [er, ee, p] = await Promise.all([
    db('users').where('id', d.evaluator_id).first('role', 'department_id'),
    db('users').where('id', d.evaluatee_id).first('role', 'department_id'),
    db('evaluation_periods').where('id', d.period_id).first('id'),
  ]);
  if (!p) throw badRequest('ไม่พบรอบการประเมิน (period_id)');
  if (!er || er.role !== 'evaluator') throw badRequest('evaluator_id ต้องเป็นผู้ใช้บทบาทกรรมการ (evaluator)');
  if (!ee || ee.role !== 'evaluatee') throw badRequest('evaluatee_id ต้องเป็นผู้ใช้บทบาทผู้ถูกประเมิน (evaluatee)');
  return ee;
}

exports.list = async (req, res) => {
  const opts = parseListQuery(req.query, {
    sortable: { id: 'a.id', created_at: 'a.created_at', evaluatee_name: 'ee.name_th', evaluator_name: 'er.name_th', department_name: 'd.name_th', status: 'a.status', period_code: 'p.code' },
  });
  const qb = scopeByRole(base(), req.user);
  applySearch(qb, opts.q, ['ee.name_th', 'er.name_th', 'ee.email', 'd.name_th']);
  applyFilters(qb, req.query, {
    period_id: 'a.period_id', department_id: 'a.dept_id', dept_id: 'a.dept_id', status: 'a.status', evaluator_id: 'a.evaluator_id', evaluatee_id: 'a.evaluatee_id',
  });
  const result = await paginate(qb, opts, 'a.id');
  result.data = result.data.map(withEvalStatus);
  res.json(result);
};

exports.get = async (req, res) => {
  await getAccessibleAssignment(req.user, req.params.id);
  res.json(withEvalStatus(await base().where('a.id', req.params.id).first()));
};

exports.create = async (req, res) => {
  const data = validate(req.body, RULES);
  const ee = await checkPeople(data);
  const dup = await db('assignments').where({ period_id: data.period_id, evaluator_id: data.evaluator_id, evaluatee_id: data.evaluatee_id }).first('id');
  if (dup) throw conflict('DUPLICATE_ASSIGNMENT', `มีการมอบหมายกรรมการคนนี้ให้ประเมินครูคนนี้ในรอบนี้แล้ว (assignment #${dup.id})`);
  const [id] = await db('assignments').insert({ ...data, dept_id: data.dept_id ?? ee.department_id ?? null });
  res.status(201).json(withEvalStatus(await base().where('a.id', id).first()));
};

exports.update = async (req, res) => {
  const current = await db('assignments').where('id', req.params.id).first();
  if (!current) throw notFound('การมอบหมาย');
  const data = validate(req.body, RULES, { partial: true });
  const merged = { ...current, ...data };
  if (data.evaluator_id || data.evaluatee_id || data.period_id) {
    await checkPeople(merged);
    const dup = await db('assignments').where({ period_id: merged.period_id, evaluator_id: merged.evaluator_id, evaluatee_id: merged.evaluatee_id })
      .whereNot('id', current.id).first('id');
    if (dup) throw conflict('DUPLICATE_ASSIGNMENT', 'มีการมอบหมายชุดนี้อยู่แล้ว');
  }
  if (Object.keys(data).length) await db('assignments').where('id', current.id).update(data);
  res.json(withEvalStatus(await base().where('a.id', current.id).first()));
};

exports.remove = async (req, res) => {
  const a = await db('assignments').where('id', req.params.id).first('id');
  if (!a) throw notFound('การมอบหมาย');
  if (await db('evaluation_results').where('assignment_id', a.id).first('id')) {
    throw conflict('IN_USE', 'งานนี้มีผลการประเมินแล้ว ลบไม่ได้ — ให้เปลี่ยนสถานะเป็น cancelled แทน');
  }
  await db('assignments').where('id', a.id).del();
  res.status(204).end();
};

exports.base = base;
exports.withEvalStatus = withEvalStatus;
