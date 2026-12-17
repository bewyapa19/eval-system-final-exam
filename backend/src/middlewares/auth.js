const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');
const { HttpError, forbidden } = require('../utils/httpError');

/** ตรวจ JWT จาก Authorization: Bearer <token> → req.user */
async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'UNAUTHORIZED', 'กรุณาเข้าสู่ระบบ (ไม่พบ token)');

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      throw new HttpError(401, 'UNAUTHORIZED', 'token ไม่ถูกต้องหรือหมดอายุ');
    }

    // อ่านบทบาทล่าสุดจากฐานข้อมูล (กันกรณีถูกปิดบัญชี/เปลี่ยนบทบาทหลังออก token)
    const user = await db('users').select('id', 'email', 'name_th', 'role', 'status', 'department_id')
      .where('id', payload.sub).first();
    if (!user || user.status !== 'active') throw new HttpError(401, 'UNAUTHORIZED', 'บัญชีนี้ไม่สามารถใช้งานได้');

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/** จำกัดสิทธิ์ตามบทบาท เช่น requireRole('admin') */
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : next(forbidden(`ต้องเป็นบทบาท ${roles.join('/')} เท่านั้น`));

module.exports = { authenticate, requireRole };
