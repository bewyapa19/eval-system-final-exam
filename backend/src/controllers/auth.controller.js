const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const config = require('../config');
const { validate } = require('../utils/validate');
const { HttpError, conflict } = require('../utils/httpError');

const PASSWORD_RULE = { required: true, minLength: 8, maxLength: 72, pattern: /^(?=.*[A-Za-z])(?=.*\d).+$/, patternMessage: 'ต้องมีตัวอักษรและตัวเลขอย่างน้อยอย่างละ 1 ตัว' };

const publicUser = (u) => ({ id: u.id, email: u.email, name_th: u.name_th, role: u.role, department_id: u.department_id });

exports.register = async (req, res) => {
  const body = { ...req.body, name_th: req.body?.name_th ?? req.body?.name };
  const data = validate(body, {
    email: { type: 'email', required: true, maxLength: 255 },
    name_th: { required: true, minLength: 2, maxLength: 255 },
    password: PASSWORD_RULE,
    department_id: { type: 'int', min: 1 },
  });
  if (await db('users').where('email', data.email).first('id')) throw conflict('EMAIL_EXISTS', 'อีเมลนี้ถูกใช้แล้ว');

  const [id] = await db('users').insert({
    email: data.email,
    name_th: data.name_th,
    department_id: data.department_id ?? null,
    password_hash: await bcrypt.hash(data.password, 10),
    role: 'evaluatee', // สมัครเองได้แค่ผู้ถูกประเมิน — Admin ปรับบทบาทภายหลังที่ /admin/users
  });
  const user = await db('users').where('id', id).first();
  res.status(201).json({ user: publicUser(user) });
};

exports.login = async (req, res) => {
  const data = validate(req.body, { email: { type: 'email', required: true }, password: { required: true, maxLength: 72 } });
  const user = await db('users').where('email', data.email).first();
  const ok = user && (await bcrypt.compare(data.password, user.password_hash.replace(/^\$2y\$/, '$2b$')));
  if (!ok) throw new HttpError(401, 'INVALID_CREDENTIALS', 'อีเมลหรือรหัสผ่านไม่ถูกต้อง');
  if (user.status !== 'active') throw new HttpError(403, 'ACCOUNT_DISABLED', 'บัญชีนี้ถูกปิดการใช้งาน');

  const token = jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpires });
  res.json({ token, access_token: token, token_type: 'Bearer', expires_in: config.jwtExpires, user: publicUser(user) });
};

exports.me = async (req, res) => res.json({ user: publicUser(req.user) });

exports.PASSWORD_RULE = PASSWORD_RULE;
