const os = require('os');
const db = require('../db');
const { currentPeriod } = require('../services/access');
const { parseListQuery, paginate, applyFilters, applySearch } = require('../utils/list');

/** GET /system/health — ใช้กับ Nginx/Docker healthcheck */
exports.health = async (req, res) => {
  const started = Date.now();
  let dbStatus = 'up';
  try {
    await db.raw('SELECT 1');
  } catch {
    dbStatus = 'down';
  }
  res.status(dbStatus === 'up' ? 200 : 503).json({
    status: dbStatus === 'up' ? 'ok' : 'degraded',
    db: dbStatus,
    db_latency_ms: Date.now() - started,
    instance: os.hostname(),
    pid: process.pid,
    uptime_s: Math.round(process.uptime()),
    time: new Date().toISOString(),
  });
};

exports.departments = async (req, res) => {
  res.json({ data: await db('departments').select('*').orderBy('id') });
};

/** GET /history — ประวัติแยกตามบทบาท */
exports.history = async (req, res) => {
  const { user } = req;
  if (user.role === 'evaluatee') {
    // ผู้ถูกประเมิน: ประวัติการแนบหลักฐาน + การเปลี่ยนสถานะผลของตน
    const opts = parseListQuery(req.query, { sortable: { created_at: 'h.created_at', id: 'h.id' }, defaultSort: 'created_at:desc' });
    const uploads = db('attachments as x').join('indicators as i', 'i.id', 'x.indicator_id')
      .where('x.evaluatee_id', user.id)
      .modify((q) => req.query.period_id && q.where('x.period_id', req.query.period_id))
      .select(db.raw("CONCAT('A', x.id) AS id"), db.raw("'upload' AS action"), 'i.code as indicator_code', 'i.name_th as indicator_name',
        'x.file_name as detail', db.raw('NULL AS status'), 'x.created_at');
    const results = db('evaluation_result_logs as l').join('evaluation_results as r', 'r.id', 'l.result_id').join('indicators as i', 'i.id', 'r.indicator_id')
      .where('r.evaluatee_id', user.id).whereIn('l.action', ['submit', 'lock', 'unlock'])
      .modify((q) => req.query.period_id && q.where('r.period_id', req.query.period_id))
      .select(db.raw("CONCAT('L', l.id) AS id"), 'l.action', 'i.code as indicator_code', 'i.name_th as indicator_name',
        db.raw('NULL AS detail'), 'l.status', 'l.created_at');
    const qb = db.from(uploads.unionAll(results).as('h')).select('*');
    applySearch(qb, opts.q, ['h.indicator_code', 'h.indicator_name', 'h.detail']);
    return res.json(await paginate(qb, opts, 'h.id'));
  }

  // กรรมการ: การส่งผล/แก้คะแนนของตน — admin: ทั้งหมด
  const opts = parseListQuery(req.query, { sortable: { created_at: 'l.created_at', id: 'l.id', action: 'l.action' }, defaultSort: 'created_at:desc' });
  const qb = db('evaluation_result_logs as l')
    .join('evaluation_results as r', 'r.id', 'l.result_id')
    .join('indicators as i', 'i.id', 'r.indicator_id')
    .join('users as ee', 'ee.id', 'r.evaluatee_id')
    .join('users as ac', 'ac.id', 'l.actor_id')
    .select('l.id', 'l.result_id', 'l.action', 'l.score', 'l.value_yes_no', 'l.status', 'l.created_at', 'r.assignment_id', 'r.period_id',
      'i.code as indicator_code', 'i.name_th as indicator_name', 'ee.name_th as evaluatee_name', 'ac.name_th as actor_name');
  if (user.role === 'evaluator') qb.where('l.actor_id', user.id);
  applySearch(qb, opts.q, ['i.code', 'i.name_th', 'ee.name_th']);
  applyFilters(qb, req.query, { period_id: 'r.period_id', action: 'l.action', assignment_id: 'r.assignment_id' });
  res.json(await paginate(qb, opts, 'l.id'));
};

/** GET /dashboard/summary — ตัวเลขสรุปบนหน้า Home ตามบทบาท */
exports.dashboard = async (req, res) => {
  const { user } = req;
  const period = await currentPeriod(user.role === 'admin' ? null : user);
  const count = async (qb) => Number((await qb.count({ n: '*' }).first()).n);

  if (user.role === 'admin') {
    return res.json({
      role: 'admin', period,
      counts: {
        users: await count(db('users')), topics: await count(db('evaluation_topics')), indicators: await count(db('indicators')),
        periods: await count(db('evaluation_periods')), assignments: await count(db('assignments').where('status', 'active')),
        results_submitted: await count(db('evaluation_results').whereIn('status', ['submitted', 'locked'])),
      },
    });
  }
  if (user.role === 'evaluator') {
    const base = () => db('evaluation_results as r').join('assignments as a', 'a.id', 'r.assignment_id').where('a.evaluator_id', user.id);
    return res.json({
      role: 'evaluator', period,
      counts: {
        assignments: await count(db('assignments').where({ evaluator_id: user.id, status: 'active' })),
        draft: await count(base().where('r.status', 'draft')),
        submitted: await count(base().where('r.status', 'submitted')),
        locked: await count(base().where('r.status', 'locked')),
      },
    });
  }
  const indicators = await count(db('indicators').where('active', 1));
  return res.json({
    role: 'evaluatee', period,
    counts: {
      indicators,
      evidence_uploaded: await count(db('attachments').where('evaluatee_id', user.id).modify((q) => period && q.where('period_id', period.id))),
      results_submitted: await count(db('evaluation_results').where('evaluatee_id', user.id).whereIn('status', ['submitted', 'locked'])),
      results_draft: await count(db('evaluation_results').where({ evaluatee_id: user.id, status: 'draft' })),
    },
  });
};
