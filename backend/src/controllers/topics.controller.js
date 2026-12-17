const db = require('../db');
const { validate } = require('../utils/validate');
const { parseListQuery, applySearch, paginate, applyFilters } = require('../utils/list');
const { notFound } = require('../utils/httpError');

const base = () => db('evaluation_topics as t')
  .select('t.*', db.raw('(SELECT COUNT(*) FROM indicators i WHERE i.topic_id = t.id) AS indicator_count'));

const RULES = {
  code: { required: true, maxLength: 30, pattern: /^[A-Za-z0-9._-]+$/, patternMessage: 'ใช้ได้เฉพาะ A-Z 0-9 . _ -' },
  title_th: { required: true, minLength: 2, maxLength: 255 },
  description: { maxLength: 2000, nullable: true },
  weight: { type: 'number', required: true, min: 0, max: 100 },
  active: { type: 'bool' },
};

exports.list = async (req, res) => {
  const opts = parseListQuery(req.query, { sortable: { id: 't.id', code: 't.code', title_th: 't.title_th', weight: 't.weight', created_at: 't.created_at' } });
  const qb = base();
  applySearch(qb, opts.q, ['t.code', 't.title_th', 't.description']);
  applyFilters(qb, req.query, { active: 't.active' });
  res.json(await paginate(qb, opts, 't.id'));
};

exports.get = async (req, res) => {
  const row = await base().where('t.id', req.params.id).first();
  if (!row) throw notFound('หัวข้อ');
  res.json(row);
};

exports.create = async (req, res) => {
  const [id] = await db('evaluation_topics').insert(validate(req.body, RULES));
  res.status(201).json(await base().where('t.id', id).first());
};

exports.update = async (req, res) => {
  const data = validate(req.body, RULES, { partial: true });
  if (!(await db('evaluation_topics').where('id', req.params.id).first('id'))) throw notFound('หัวข้อ');
  if (Object.keys(data).length) await db('evaluation_topics').where('id', req.params.id).update(data);
  res.json(await base().where('t.id', req.params.id).first());
};

exports.remove = async (req, res) => {
  const n = await db('evaluation_topics').where('id', req.params.id).del();
  if (!n) throw notFound('หัวข้อ');
  res.status(204).end();
};
