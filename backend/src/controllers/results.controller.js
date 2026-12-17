const db = require('../db');
const { validate } = require('../utils/validate');
const { parseListQuery, applySearch, paginate, applyFilters } = require('../utils/list');
const { HttpError, notFound, conflict, forbidden, badRequest } = require('../utils/httpError');
const { getAccessibleAssignment, scopeByRole, canAccessAssignment } = require('../services/access');

const EVIDENCE_COUNT = `(SELECT COUNT(*) FROM attachments x
  WHERE x.evaluatee_id = r.evaluatee_id AND x.period_id = r.period_id AND x.indicator_id = r.indicator_id)`;

const base = () => db('evaluation_results as r')
  .join('assignments as a', 'a.id', 'r.assignment_id')
  .join('indicators as i', 'i.id', 'r.indicator_id')
  .join('evaluation_topics as t', 't.id', 'i.topic_id')
  .join('users as ee', 'ee.id', 'r.evaluatee_id')
  .join('users as er', 'er.id', 'r.evaluator_id')
  .leftJoin('departments as d', 'd.id', 'a.dept_id')
  .select(
    'r.*', 'i.code as indicator_code', 'i.name_th as indicator_name', 'i.type as indicator_type',
    'i.min_score', 'i.max_score', 't.id as topic_id', 't.code as topic_code', 't.title_th as topic_title',
    'ee.name_th as evaluatee_name', 'er.name_th as evaluator_name', 'a.dept_id as department_id', 'd.name_th as department_name',
    db.raw(`${EVIDENCE_COUNT} AS evidence_count`),
  );

const log = (trx, result, actorId, action) => trx('evaluation_result_logs').insert({
  result_id: result.id, actor_id: actorId, action, score: result.score ?? null, value_yes_no: result.value_yes_no ?? null, status: result.status,
});

/** ตรวจค่าคะแนนตามชนิดตัวชี้วัด: score_1_4 → score อยู่ในช่วง min..max / yes_no → 0 หรือ 1 */
function validateValue(indicator, body) {
  const notes = validate(body, { notes: { maxLength: 2000, nullable: true } }).notes;
  if (indicator.type === 'score_1_4') {
    const { score } = validate(body, { score: { type: 'int', required: true, min: indicator.min_score, max: indicator.max_score } });
    return { score, value_yes_no: null, notes };
  }
  const v = body?.value_yes_no ?? body?.yes_no;
  if (![0, 1, '0', '1', true, false].includes(v)) {
    throw badRequest('value_yes_no: ต้องเป็น 0 (ไม่มี) หรือ 1 (มี)', { value_yes_no: 'ต้องเป็น 0 หรือ 1' });
  }
  return { score: null, value_yes_no: v === true || Number(v) === 1 ? 1 : 0, notes };
}

async function loadResult(user, id) {
  const r = await db('evaluation_results').where('id', id).first();
  if (!r) throw notFound('ผลการประเมิน');
  const a = await getAccessibleAssignment(user, r.assignment_id); // 403 ถ้าไม่ใช่งานของตน
  return { r, a };
}

function ensureWritable(user, a, r) {
  if (user.role === 'evaluatee') throw forbidden('ผู้ถูกประเมินไม่สามารถบันทึกผลการประเมินได้');
  if (a.period_status !== 'active') throw conflict('PERIOD_CLOSED', 'รอบการประเมินนี้ปิดแล้ว ไม่สามารถแก้ไขผลได้');
  if (a.status !== 'active') throw conflict('ASSIGNMENT_CANCELLED', 'การมอบหมายนี้ถูกยกเลิกแล้ว');
  if (r && r.status === 'locked') throw conflict('RESULT_LOCKED', 'ผลการประเมินนี้ถูกล็อกแล้ว ไม่สามารถแก้ไขได้');
}

async function submitResult(user, r) {
  const ind = await db('indicators').where('id', r.indicator_id).first();
  if (r.status === 'locked') throw conflict('RESULT_LOCKED', 'ผลการประเมินนี้ถูกล็อกแล้ว');
  if (ind.type === 'score_1_4' && (r.score === null || r.score === undefined)) throw badRequest('ยังไม่ได้กรอกคะแนน');
  if (ind.type === 'yes_no' && (r.value_yes_no === null || r.value_yes_no === undefined)) throw badRequest('ยังไม่ได้เลือก มี/ไม่มี');

  // Evidence Submit Rule: yes_no = 1 (มี) ต้องมีไฟล์หลักฐานอย่างน้อย 1 ไฟล์
  if (ind.type === 'yes_no' && Number(r.value_yes_no) === 1) {
    const { n } = await db('attachments').where({ evaluatee_id: r.evaluatee_id, period_id: r.period_id, indicator_id: r.indicator_id })
      .count({ n: '*' }).first();
    if (Number(n) === 0) {
      throw new HttpError(400, 'EVIDENCE_REQUIRED', `ตัวชี้วัด ${ind.code} ตอบ "มี" ต้องแนบไฟล์หลักฐานก่อนยืนยันผล`);
    }
  }
  await db.transaction(async (trx) => {
    await trx('evaluation_results').where('id', r.id).update({ status: 'submitted', submitted_at: db.fn.now() });
    await log(trx, { ...r, status: 'submitted' }, user.id, 'submit');
  });
  return base().where('r.id', r.id).first();
}

exports.list = async (req, res) => {
  const opts = parseListQuery(req.query, {
    sortable: { id: 'r.id', created_at: 'r.created_at', updated_at: 'r.updated_at', score: 'r.score', status: 'r.status', indicator_code: 'i.code', evaluatee_name: 'ee.name_th' },
  });
  if (req.query.assignment_id) await getAccessibleAssignment(req.user, req.query.assignment_id);
  if (req.user.role === 'evaluatee' && req.query.evaluatee_id && Number(req.query.evaluatee_id) !== Number(req.user.id)) throw forbidden();

  const qb = scopeByRole(base(), req.user, { evaluatorCol: 'a.evaluator_id', evaluateeCol: 'r.evaluatee_id' });
  applySearch(qb, opts.q, ['i.code', 'i.name_th', 'ee.name_th', 'r.notes']);
  applyFilters(qb, req.query, {
    period_id: 'r.period_id', assignment_id: 'r.assignment_id', evaluatee_id: 'r.evaluatee_id', evaluator_id: 'r.evaluator_id',
    department_id: 'a.dept_id', status: 'r.status', indicator_id: 'r.indicator_id', topic_id: 'i.topic_id',
  });
  res.json(await paginate(qb, opts, 'r.id'));
};

exports.get = async (req, res) => {
  await loadResult(req.user, req.params.id);
  res.json(await base().where('r.id', req.params.id).first());
};

/** POST /results — สร้างหรือแก้ไข (upsert ตาม assignment_id + indicator_id) */
exports.upsert = async (req, res) => {
  const { assignment_id, indicator_id } = validate(req.body, {
    assignment_id: { type: 'int', required: true, min: 1 },
    indicator_id: { type: 'int', required: true, min: 1 },
  });
  const a = await getAccessibleAssignment(req.user, assignment_id);
  const indicator = await db('indicators').where({ id: indicator_id, active: 1 }).first();
  if (!indicator) throw badRequest('ไม่พบตัวชี้วัด หรือถูกปิดใช้งาน');
  const existing = await db('evaluation_results').where({ assignment_id, indicator_id }).first();
  ensureWritable(req.user, a, existing);
  const value = validateValue(indicator, req.body);

  let id;
  await db.transaction(async (trx) => {
    if (existing) {
      id = existing.id;
      await trx('evaluation_results').where('id', id).update(value);
      await log(trx, { ...existing, ...value }, req.user.id, 'update');
    } else {
      [id] = await trx('evaluation_results').insert({
        assignment_id, indicator_id, period_id: a.period_id, evaluator_id: a.evaluator_id, evaluatee_id: a.evaluatee_id, ...value, status: 'draft',
      });
      // ผูกไฟล์หลักฐานที่อัปโหลดไว้ก่อนแล้วเข้ากับ result นี้
      await trx('attachments').where({ evaluatee_id: a.evaluatee_id, period_id: a.period_id, indicator_id }).whereNull('result_id').update({ result_id: id });
      await log(trx, { id, ...value, status: 'draft' }, req.user.id, 'create');
    }
  });

  let row = await db('evaluation_results').where('id', id).first();
  if (req.body.status === 'submitted') row = await submitResult(req.user, row);
  res.status(existing ? 200 : 201).json(await base().where('r.id', id).first());
};

/** PUT /results/:id — แก้คะแนน/หมายเหตุ */
exports.update = async (req, res) => {
  const { r, a } = await loadResult(req.user, req.params.id);
  ensureWritable(req.user, a, r);
  const indicator = await db('indicators').where('id', r.indicator_id).first();
  const value = validateValue(indicator, { score: r.score, value_yes_no: r.value_yes_no, notes: r.notes, ...req.body });
  await db.transaction(async (trx) => {
    await trx('evaluation_results').where('id', r.id).update(value);
    await log(trx, { ...r, ...value }, req.user.id, 'update');
  });
  res.json(await base().where('r.id', r.id).first());
};

/** PATCH /results/:id — { status: 'submitted' } เพื่อยืนยันผล หรือส่ง score/notes เพื่อแก้ไข */
exports.patch = async (req, res) => {
  const { r, a } = await loadResult(req.user, req.params.id);
  ensureWritable(req.user, a, r);
  const { status } = validate(req.body, { status: { enum: ['draft', 'submitted'] } }, { partial: true });
  let current = r;
  const hasValue = ['score', 'value_yes_no', 'yes_no', 'notes'].some((k) => req.body[k] !== undefined);
  if (hasValue) {
    const indicator = await db('indicators').where('id', r.indicator_id).first();
    const value = validateValue(indicator, { score: r.score, value_yes_no: r.value_yes_no, notes: r.notes, ...req.body });
    await db.transaction(async (trx) => {
      await trx('evaluation_results').where('id', r.id).update(value);
      await log(trx, { ...r, ...value }, req.user.id, 'update');
    });
    current = await db('evaluation_results').where('id', r.id).first();
  }
  if (status === 'submitted') return res.json(await submitResult(req.user, current));
  if (status === 'draft' && current.status !== 'draft') {
    await db.transaction(async (trx) => {
      await trx('evaluation_results').where('id', r.id).update({ status: 'draft', submitted_at: null });
      await log(trx, { ...current, status: 'draft' }, req.user.id, 'update');
    });
  }
  res.json(await base().where('r.id', r.id).first());
};

/** PATCH /results/:id/submit */
exports.submit = async (req, res) => {
  const { r, a } = await loadResult(req.user, req.params.id);
  ensureWritable(req.user, a, r);
  res.json(await submitResult(req.user, r));
};

exports.remove = async (req, res) => {
  const { r, a } = await loadResult(req.user, req.params.id);
  ensureWritable(req.user, a, r);
  if (req.user.role !== 'admin' && r.status !== 'draft') throw conflict('RESULT_SUBMITTED', 'ลบได้เฉพาะผลที่ยังเป็น draft');
  await db('evaluation_results').where('id', r.id).del();
  res.status(204).end();
};

/** GET /results/export.csv — ส่งออกผลการประเมิน (Admin) */
exports.exportCsv = async (req, res) => {
  const qb = base();
  applyFilters(qb, req.query, { period_id: 'r.period_id', department_id: 'a.dept_id', status: 'r.status', evaluatee_id: 'r.evaluatee_id' });
  const rows = await qb.orderBy('ee.name_th').orderBy('i.code');
  const cols = ['id', 'department_name', 'evaluatee_name', 'evaluator_name', 'topic_code', 'indicator_code', 'indicator_name', 'indicator_type', 'score', 'value_yes_no', 'status', 'submitted_at', 'notes'];
  const esc = (v) => (v === null || v === undefined ? '' : `"${String(v).replace(/"/g, '""')}"`);
  const csv = '\uFEFF' + [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="evaluation_results.csv"');
  res.send(csv);
};

/** GET /task1/evaluation-results?user_id=&assignment_id= — IDOR Guard */
exports.task1 = async (req, res) => {
  const { assignment_id } = validate(req.query, { assignment_id: { type: 'int', required: true, min: 1 }, user_id: { type: 'int', min: 1 } });
  const a = await db('assignments').where('id', assignment_id).first();
  const userIdMismatch = req.query.user_id && req.user.role !== 'admin' && Number(req.query.user_id) !== Number(req.user.id);
  if (!a || !canAccessAssignment(req.user, a) || userIdMismatch) return res.status(403).json({ error: 'forbidden' });
  const rows = await base().where('r.assignment_id', assignment_id).orderBy('i.id');
  res.json({ assignment_id, total: rows.length, data: rows });
};

exports.base = base;
