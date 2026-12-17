const bcrypt = require('bcryptjs');
const db = require('../db');
const { validate } = require('../utils/validate');
const { parseListQuery, applySearch, paginate, applyFilters } = require('../utils/list');
const { notFound, conflict, badRequest } = require('../utils/httpError');
const { PASSWORD_RULE } = require('./auth.controller');

const COLUMNS = ['u.id', 'u.email', 'u.name_th', 'u.role', 'u.status', 'u.department_id', 'd.name_th as department_name', 'u.created_at', 'u.updated_at'];
const base = () => db('users as u').leftJoin('departments as d', 'd.id', 'u.department_id').select(COLUMNS);

const RULES = {
  email: { type: 'email', required: true, maxLength: 255 },
  name_th: { required: true, minLength: 2, maxLength: 255 },
  role: { required: true, enum: ['admin', 'evaluator', 'evaluatee'] },
  status: { enum: ['active', 'disabled'] },
  department_id: { type: 'int', min: 1, nullable: true },
};

exports.list = async (req, res) => {
  const opts = parseListQuery(req.query, {
    sortable: { id: 'u.id', email: 'u.email', name_th: 'u.name_th', role: 'u.role', status: 'u.status', created_at: 'u.created_at', department_name: 'd.name_th' },
  });
  const qb = base();
  applySearch(qb, opts.q, ['u.email', 'u.name_th']);
  applyFilters(qb, req.query, { role: 'u.role', status: 'u.status', department_id: 'u.department_id' });
  res.json(await paginate(qb, opts, 'u.id'));
};

exports.get = async (req, res) => {
  const row = await base().where('u.id', req.params.id).first();
  if (!row) throw notFound('ผู้ใช้');
  res.json(row);
};

exports.create = async (req, res) => {
  const data = validate(req.body, { ...RULES, password: PASSWORD_RULE });
  if (await db('users').where('email', data.email).first('id')) throw conflict('EMAIL_EXISTS', 'อีเมลนี้ถูกใช้แล้ว');
  const { password, ...rest } = data;
  const [id] = await db('users').insert({ ...rest, password_hash: await bcrypt.hash(password, 10) });
  res.status(201).json(await base().where('u.id', id).first());
};

exports.update = async (req, res) => {
  const existing = await db('users').where('id', req.params.id).first('id');
  if (!existing) throw notFound('ผู้ใช้');
  const data = validate(req.body, { ...RULES, password: { ...PASSWORD_RULE, required: false } }, { partial: true });
  if (data.email && (await db('users').where('email', data.email).whereNot('id', req.params.id).first('id'))) {
    throw conflict('EMAIL_EXISTS', 'อีเมลนี้ถูกใช้แล้ว');
  }
  if (Number(req.params.id) === Number(req.user.id) && (data.role && data.role !== 'admin' || data.status === 'disabled')) {
    throw badRequest('ไม่สามารถลดสิทธิ์หรือปิดบัญชีของตนเองได้');
  }
  const { password, ...rest } = data;
  if (password) rest.password_hash = await bcrypt.hash(password, 10);
  if (Object.keys(rest).length) await db('users').where('id', req.params.id).update(rest);
  res.json(await base().where('u.id', req.params.id).first());
};

exports.remove = async (req, res) => {
  if (Number(req.params.id) === Number(req.user.id)) throw badRequest('ไม่สามารถลบบัญชีของตนเองได้');
  const n = await db('users').where('id', req.params.id).del();
  if (!n) throw notFound('ผู้ใช้');
  res.status(204).end();
};
