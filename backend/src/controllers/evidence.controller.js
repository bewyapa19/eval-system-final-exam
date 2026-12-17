const fs = require('fs');
const path = require('path');
const db = require('../db');
const config = require('../config');
const { validate } = require('../utils/validate');
const { parseListQuery, applySearch, paginate, applyFilters } = require('../utils/list');
const { notFound, forbidden, badRequest, conflict } = require('../utils/httpError');
const { evaluatorHasEvaluatee } = require('../services/access');

const base = () => db('attachments as x')
  .join('indicators as i', 'i.id', 'x.indicator_id')
  .join('users as ee', 'ee.id', 'x.evaluatee_id')
  .join('users as up', 'up.id', 'x.uploaded_by')
  .leftJoin('evidence_types as e', 'e.id', 'x.evidence_type_id')
  .leftJoin('evaluation_results as r', 'r.id', 'x.result_id')
  .select('x.id', 'x.result_id', 'x.period_id', 'x.evaluatee_id', 'x.indicator_id', 'x.evidence_type_id', 'x.file_name', 'x.mime_type',
    'x.size_bytes', 'x.created_at', 'x.uploaded_by', 'i.code as indicator_code', 'i.name_th as indicator_name', 'i.type as indicator_type',
    'ee.name_th as evaluatee_name', 'up.name_th as uploaded_by_name', 'e.name_th as evidence_type_name', 'r.status as result_status');

function scope(qb, user) {
  if (user.role === 'evaluatee') qb.where('x.evaluatee_id', user.id);
  if (user.role === 'evaluator') {
    qb.whereExists(db('assignments as a').whereRaw('a.evaluatee_id = x.evaluatee_id AND a.period_id = x.period_id').where('a.evaluator_id', user.id));
  }
  return qb;
}

async function canSee(user, att) {
  if (user.role === 'admin') return true;
  if (user.role === 'evaluatee') return Number(att.evaluatee_id) === Number(user.id);
  return evaluatorHasEvaluatee(user.id, att.evaluatee_id, att.period_id);
}

const removeFile = (rel) => fs.promises.unlink(path.join(config.uploadDir, rel)).catch(() => {});

exports.list = async (req, res) => {
  const opts = parseListQuery(req.query, { sortable: { id: 'x.id', created_at: 'x.created_at', file_name: 'x.file_name', size_bytes: 'x.size_bytes', indicator_code: 'i.code' }, defaultSort: 'created_at:desc' });
  if (req.user.role === 'evaluatee' && req.query.evaluatee_id && Number(req.query.evaluatee_id) !== Number(req.user.id)) throw forbidden();
  const qb = scope(base(), req.user);
  applySearch(qb, opts.q, ['x.file_name', 'i.code', 'i.name_th', 'ee.name_th']);
  applyFilters(qb, req.query, { period_id: 'x.period_id', evaluatee_id: 'x.evaluatee_id', indicator_id: 'x.indicator_id', result_id: 'x.result_id' });
  res.json(await paginate(qb, opts, 'x.id'));
};

/** POST /evidence (multipart/form-data: file, indicator_id, period_id?, evaluatee_id?, evidence_type_id?) */
exports.upload = async (req, res) => {
  const saved = req.savedFile;
  try {
    const data = validate(req.body, {
      indicator_id: { type: 'int', required: true, min: 1 },
      period_id: { type: 'int', min: 1 },
      evaluatee_id: { type: 'int', min: 1 },
      evidence_type_id: { type: 'int', min: 1 },
      result_id: { type: 'int', min: 1 },
    });
    const evaluateeId = req.user.role === 'evaluatee' ? req.user.id : data.evaluatee_id;
    if (!evaluateeId) throw badRequest('กรุณาระบุ evaluatee_id');
    if (req.user.role === 'evaluatee' && data.evaluatee_id && Number(data.evaluatee_id) !== Number(req.user.id)) throw forbidden();

    const period = data.period_id
      ? await db('evaluation_periods').where('id', data.period_id).first()
      : await db('evaluation_periods').where('status', 'active').orderBy('start_date', 'desc').first();
    if (!period) throw badRequest('ไม่พบรอบการประเมิน');
    if (period.status !== 'active') throw conflict('PERIOD_CLOSED', 'รอบการประเมินปิดแล้ว ไม่สามารถอัปโหลดหลักฐานได้');

    const assigned = await db('assignments').where({ evaluatee_id: evaluateeId, period_id: period.id, status: 'active' })
      .modify((q) => req.user.role === 'evaluator' && q.where('evaluator_id', req.user.id)).first('id');
    if (!assigned) throw forbidden('ไม่มีการมอบหมายการประเมินสำหรับผู้ใช้นี้ในรอบที่เลือก');

    const indicator = await db('indicators').where({ id: data.indicator_id, active: 1 }).first('id');
    if (!indicator) throw badRequest('ไม่พบตัวชี้วัด');
    const result = await db('evaluation_results').where({ evaluatee_id: evaluateeId, period_id: period.id, indicator_id: indicator.id }).first('id', 'status');
    if (result?.status === 'locked') throw conflict('RESULT_LOCKED', 'ผลของตัวชี้วัดนี้ถูกล็อกแล้ว');
    const evType = data.evidence_type_id
      ?? (await db('indicator_evidence').where('indicator_id', indicator.id).first('evidence_type_id'))?.evidence_type_id ?? null;

    const [id] = await db('attachments').insert({
      result_id: result?.id ?? null, period_id: period.id, evaluatee_id: evaluateeId, indicator_id: indicator.id,
      evidence_type_id: evType, uploaded_by: req.user.id, ...saved,
    });
    res.status(201).json(await base().where('x.id', id).first());
  } catch (err) {
    await removeFile(saved.storage_path); // ถ้าบันทึก DB ไม่สำเร็จ ลบไฟล์ทิ้ง
    throw err;
  }
};

exports.download = async (req, res) => {
  const att = await db('attachments').where('id', req.params.id).first();
  if (!att) throw notFound('ไฟล์');
  if (!(await canSee(req.user, att))) throw forbidden();
  const abs = path.resolve(config.uploadDir, att.storage_path);
  if (!abs.startsWith(path.resolve(config.uploadDir)) || !fs.existsSync(abs)) throw notFound('ไฟล์บนเซิร์ฟเวอร์');
  res.setHeader('Content-Type', att.mime_type);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(att.file_name)}`);
  fs.createReadStream(abs).pipe(res);
};

exports.remove = async (req, res) => {
  const att = await db('attachments').where('id', req.params.id).first();
  if (!att) throw notFound('ไฟล์');
  if (!(await canSee(req.user, att))) throw forbidden();
  if (req.user.role !== 'admin' && Number(att.uploaded_by) !== Number(req.user.id)) throw forbidden('ลบได้เฉพาะไฟล์ที่ตนเองอัปโหลด');
  const r = await db('evaluation_results').where({ evaluatee_id: att.evaluatee_id, period_id: att.period_id, indicator_id: att.indicator_id }).first('status');
  if (r && r.status !== 'draft' && req.user.role !== 'admin') throw conflict('RESULT_SUBMITTED', 'ผลของตัวชี้วัดนี้ยืนยันแล้ว ไม่สามารถลบหลักฐานได้');
  await db('attachments').where('id', att.id).del();
  await removeFile(att.storage_path);
  res.status(204).end();
};
