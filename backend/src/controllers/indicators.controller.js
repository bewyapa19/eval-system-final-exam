const db = require('../db');
const { validate } = require('../utils/validate');
const { parseListQuery, applySearch, paginate, applyFilters } = require('../utils/list');
const { notFound, badRequest } = require('../utils/httpError');

const base = () => db('indicators as i')
  .join('evaluation_topics as t', 't.id', 'i.topic_id')
  .select('i.*', 't.code as topic_code', 't.title_th as topic_title');

const RULES = {
  topic_id: { type: 'int', required: true, min: 1 },
  code: { required: true, maxLength: 40, pattern: /^[A-Za-z0-9._-]+$/, patternMessage: 'ใช้ได้เฉพาะ A-Z 0-9 . _ -' },
  name_th: { required: true, minLength: 2, maxLength: 255 },
  description: { maxLength: 2000, nullable: true },
  type: { required: true, enum: ['score_1_4', 'yes_no'] },
  weight: { type: 'number', min: 0, max: 100 },
  min_score: { type: 'int', min: 0, max: 10 },
  max_score: { type: 'int', min: 1, max: 10 },
  active: { type: 'bool' },
};

async function withEvidence(rows) {
  if (!rows.length) return rows;
  const links = await db('indicator_evidence as ie').join('evidence_types as e', 'e.id', 'ie.evidence_type_id')
    .whereIn('ie.indicator_id', rows.map((r) => r.id)).select('ie.indicator_id', 'e.id', 'e.code', 'e.name_th');
  return rows.map((r) => ({ ...r, evidence_types: links.filter((l) => l.indicator_id === r.id).map(({ indicator_id, ...e }) => e) }));
}

async function saveEvidence(trx, indicatorId, ids) {
  if (!Array.isArray(ids)) return;
  const clean = [...new Set(ids.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
  await trx('indicator_evidence').where('indicator_id', indicatorId).del();
  if (clean.length) await trx('indicator_evidence').insert(clean.map((id) => ({ indicator_id: indicatorId, evidence_type_id: id })));
}

function checkRange(d) {
  if (d.min_score !== undefined && d.max_score !== undefined && d.min_score >= d.max_score) {
    throw badRequest('min_score ต้องน้อยกว่า max_score');
  }
}

async function getOne(id) {
  const row = await base().where('i.id', id).first();
  if (!row) throw notFound('ตัวชี้วัด');
  return (await withEvidence([row]))[0];
}

exports.list = async (req, res) => {
  const opts = parseListQuery(req.query, {
    sortable: { id: 'i.id', code: 'i.code', name_th: 'i.name_th', type: 'i.type', weight: 'i.weight', topic_code: 't.code', created_at: 'i.created_at' },
  });
  const qb = base();
  applySearch(qb, opts.q, ['i.code', 'i.name_th', 'i.description']);
  applyFilters(qb, req.query, { topic_id: 'i.topic_id', type: 'i.type', active: 'i.active' });
  const result = await paginate(qb, opts, 'i.id');
  result.data = await withEvidence(result.data);
  res.json(result);
};

exports.get = async (req, res) => res.json(await getOne(req.params.id));

exports.create = async (req, res) => {
  const data = validate(req.body, RULES);
  checkRange(data);
  const id = await db.transaction(async (trx) => {
    const [newId] = await trx('indicators').insert(data);
    await saveEvidence(trx, newId, req.body.evidence_type_ids);
    return newId;
  });
  res.status(201).json(await getOne(id));
};

exports.update = async (req, res) => {
  const current = await db('indicators').where('id', req.params.id).first();
  if (!current) throw notFound('ตัวชี้วัด');
  const data = validate(req.body, RULES, { partial: true });
  checkRange({ ...current, ...data });
  await db.transaction(async (trx) => {
    if (Object.keys(data).length) await trx('indicators').where('id', req.params.id).update(data);
    await saveEvidence(trx, Number(req.params.id), req.body.evidence_type_ids);
  });
  res.json(await getOne(req.params.id));
};

exports.remove = async (req, res) => {
  const n = await db('indicators').where('id', req.params.id).del();
  if (!n) throw notFound('ตัวชี้วัด');
  res.status(204).end();
};

exports.evidenceTypes = async (req, res) => {
  res.json({ data: await db('evidence_types').select('*').orderBy('id') });
};
