const db = require('../db');
const { validate } = require('../utils/validate');
const { parseListQuery, applySearch, paginate, applyFilters } = require('../utils/list');
const { notFound, badRequest, conflict } = require('../utils/httpError');

const RULES = {
  code: { required: true, maxLength: 30, pattern: /^[A-Za-z0-9._-]+$/, patternMessage: 'ใช้ได้เฉพาะ A-Z 0-9 . _ -' },
  name_th: { required: true, minLength: 2, maxLength: 255 },
  buddhist_year: { type: 'int', required: true, min: 2500, max: 2700 },
  start_date: { type: 'date', required: true },
  end_date: { type: 'date', required: true },
  status: { enum: ['active', 'closed'] },
};

const checkDates = (d) => {
  if (d.start_date && d.end_date && d.end_date < d.start_date) throw badRequest('end_date ต้องไม่ก่อน start_date');
};

exports.list = async (req, res) => {
  const opts = parseListQuery(req.query, { sortable: { id: 'ep.id', code: 'ep.code', name_th: 'ep.name_th', start_date: 'ep.start_date', buddhist_year: 'ep.buddhist_year', status: 'ep.status' } });
  const qb = db('evaluation_periods as ep').select('ep.*', db.raw("(SELECT COUNT(*) FROM assignments a WHERE a.period_id = ep.id AND a.status = 'active') AS assignment_count"));
  applySearch(qb, opts.q, ['ep.code', 'ep.name_th']);
  applyFilters(qb, req.query, { status: 'ep.status' });
  res.json(await paginate(qb, opts, 'ep.id'));
};

exports.get = async (req, res) => {
  const row = await db('evaluation_periods').where('id', req.params.id).first();
  if (!row) throw notFound('รอบการประเมิน');
  res.json(row);
};

exports.create = async (req, res) => {
  const data = validate(req.body, RULES);
  checkDates(data);
  const [id] = await db('evaluation_periods').insert(data);
  res.status(201).json(await db('evaluation_periods').where('id', id).first());
};

exports.update = async (req, res) => {
  const current = await db('evaluation_periods').where('id', req.params.id).first();
  if (!current) throw notFound('รอบการประเมิน');
  const data = validate(req.body, RULES, { partial: true });
  checkDates({ ...current, ...data });
  if (Object.keys(data).length) await db('evaluation_periods').where('id', req.params.id).update(data);
  res.json(await db('evaluation_periods').where('id', req.params.id).first());
};

/** ปิดรอบ → ล็อกผลทั้งหมดของรอบ (locked) ไม่ให้แก้ไขอีก */
exports.close = async (req, res) => {
  const period = await db('evaluation_periods').where('id', req.params.id).first();
  if (!period) throw notFound('รอบการประเมิน');
  const locked = await db.transaction(async (trx) => {
    await trx('evaluation_periods').where('id', period.id).update({ status: 'closed' });
    const ids = await trx('evaluation_results').where({ period_id: period.id }).whereNot('status', 'locked').pluck('id');
    if (ids.length) {
      await trx('evaluation_results').whereIn('id', ids).update({ status: 'locked' });
      await trx('evaluation_result_logs').insert(ids.map((id) => ({ result_id: id, actor_id: req.user.id, action: 'lock', status: 'locked' })));
    }
    return ids.length;
  });
  res.json({ ...(await db('evaluation_periods').where('id', period.id).first()), locked_results: locked });
};

/** เปิดรอบอีกครั้ง → ผลที่ล็อกกลับเป็น submitted */
exports.reopen = async (req, res) => {
  const period = await db('evaluation_periods').where('id', req.params.id).first();
  if (!period) throw notFound('รอบการประเมิน');
  await db.transaction(async (trx) => {
    await trx('evaluation_periods').where('id', period.id).update({ status: 'active' });
    const ids = await trx('evaluation_results').where({ period_id: period.id, status: 'locked' }).pluck('id');
    if (ids.length) {
      await trx('evaluation_results').whereIn('id', ids).update({ status: 'submitted' });
      await trx('evaluation_result_logs').insert(ids.map((id) => ({ result_id: id, actor_id: req.user.id, action: 'unlock', status: 'submitted' })));
    }
  });
  res.json(await db('evaluation_periods').where('id', period.id).first());
};

exports.remove = async (req, res) => {
  if (await db('assignments').where('period_id', req.params.id).first('id')) {
    throw conflict('IN_USE', 'ไม่สามารถลบรอบที่มีการมอบหมายแล้ว (ให้ใช้การปิดรอบแทน)');
  }
  const n = await db('evaluation_periods').where('id', req.params.id).del();
  if (!n) throw notFound('รอบการประเมิน');
  res.status(204).end();
};
