const { badRequest } = require('./httpError');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * ตรวจและแปลงค่า input ตาม rules
 * rule: { required, type: string|int|number|bool|date|email, min, max, maxLength, minLength, pattern, enum, nullable }
 * partial=true ใช้กับการแก้ไข (PUT/PATCH) — ตรวจเฉพาะฟิลด์ที่ส่งมา
 */
function validate(input, rules, { partial = false } = {}) {
  const out = {};
  const errors = {};
  const body = input || {};

  for (const [field, rule] of Object.entries(rules)) {
    let v = body[field];
    const missing = v === undefined || v === null || v === '';

    if (missing) {
      if (rule.required && !partial) errors[field] = 'จำเป็นต้องกรอก';
      else if (v === null && rule.nullable) out[field] = null;
      continue;
    }

    switch (rule.type) {
      case 'int':
      case 'number': {
        const n = Number(v);
        if (!Number.isFinite(n) || (rule.type === 'int' && !Number.isInteger(n))) {
          errors[field] = rule.type === 'int' ? 'ต้องเป็นจำนวนเต็ม' : 'ต้องเป็นตัวเลข';
          continue;
        }
        if (rule.min !== undefined && n < rule.min) { errors[field] = `ต้องไม่น้อยกว่า ${rule.min}`; continue; }
        if (rule.max !== undefined && n > rule.max) { errors[field] = `ต้องไม่มากกว่า ${rule.max}`; continue; }
        v = n;
        break;
      }
      case 'bool':
        if (![true, false, 0, 1, '0', '1', 'true', 'false'].includes(v)) { errors[field] = 'ต้องเป็น true/false'; continue; }
        v = v === true || v === 1 || v === '1' || v === 'true' ? 1 : 0;
        break;
      case 'date':
        if (!DATE_RE.test(String(v)) || Number.isNaN(Date.parse(v))) { errors[field] = 'รูปแบบวันที่ต้องเป็น YYYY-MM-DD'; continue; }
        v = String(v);
        break;
      case 'email':
        v = String(v).trim().toLowerCase();
        if (!EMAIL_RE.test(v)) { errors[field] = 'รูปแบบอีเมลไม่ถูกต้อง'; continue; }
        break;
      default:
        v = String(v).trim();
    }

    if (typeof v === 'string') {
      if (rule.minLength && v.length < rule.minLength) { errors[field] = `ต้องยาวอย่างน้อย ${rule.minLength} ตัวอักษร`; continue; }
      if (rule.maxLength && v.length > rule.maxLength) { errors[field] = `ต้องยาวไม่เกิน ${rule.maxLength} ตัวอักษร`; continue; }
      if (rule.pattern && !rule.pattern.test(v)) { errors[field] = rule.patternMessage || 'รูปแบบไม่ถูกต้อง'; continue; }
    }
    if (rule.enum && !rule.enum.includes(v)) { errors[field] = `ต้องเป็นค่าใดค่าหนึ่ง: ${rule.enum.join(', ')}`; continue; }
    out[field] = v;
  }

  if (Object.keys(errors).length) {
    const first = Object.entries(errors)[0];
    throw badRequest(`${first[0]}: ${first[1]}`, errors);
  }
  return out;
}

module.exports = { validate };
