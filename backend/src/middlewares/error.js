const multer = require('multer');
const { HttpError } = require('../utils/httpError');

// eslint-disable-next-line no-unused-vars
module.exports = (err, req, res, next) => {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.error, message: err.message, ...(err.details && { details: err.details }) });
  }
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: 'PAYLOAD_TOO_LARGE', message: 'ไฟล์มีขนาดเกินกำหนด' });
    }
    return res.status(400).json({ error: 'UPLOAD_ERROR', message: err.message });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'PAYLOAD_TOO_LARGE', message: 'ข้อมูลที่ส่งมามีขนาดใหญ่เกินไป' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'INVALID_JSON', message: 'รูปแบบ JSON ไม่ถูกต้อง' });
  }
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'DUPLICATE', message: 'ข้อมูลซ้ำกับที่มีอยู่แล้ว' });
  }
  if (err.code === 'ER_ROW_IS_REFERENCED_2' || err.code === 'ER_ROW_IS_REFERENCED') {
    return res.status(409).json({ error: 'IN_USE', message: 'ไม่สามารถลบได้ เนื่องจากมีข้อมูลอื่นอ้างอิงอยู่' });
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'INVALID_REFERENCE', message: 'ข้อมูลอ้างอิงไม่ถูกต้อง (ไม่พบรหัสที่อ้างถึง)' });
  }
  console.error(err);
  return res.status(500).json({ error: 'INTERNAL_ERROR', message: 'เกิดข้อผิดพลาดภายในระบบ' });
};
