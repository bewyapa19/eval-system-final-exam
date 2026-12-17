const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const FileType = require('file-type');
const config = require('../config');
const { HttpError } = require('../utils/httpError');

// ชนิดไฟล์ที่ยอมรับ — ตรวจจาก "เนื้อไฟล์จริง" (magic bytes) ไม่เชื่อนามสกุล/Content-Type ที่ client ส่งมา
const ALLOWED = {
  'application/pdf': 'pdf',
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
};
const BLOCKED_EXT = /\.(exe|msi|bat|cmd|com|scr|ps1|sh|js|vbs|jar|dll|php|html?)$/i;

const memory = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.maxUploadBytes, files: 1 } });

/** รับไฟล์ field "file" → ตรวจขนาด (413) / ชนิด (415) → บันทึกลงดิสก์ → req.savedFile */
function evidenceUpload(req, res, next) {
  memory.single('file')(req, res, async (err) => {
    try {
      if (err) throw err;
      if (!req.file) throw new HttpError(400, 'FILE_REQUIRED', 'กรุณาแนบไฟล์ (field: file)');

      const original = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
      const detected = await FileType.fromBuffer(req.file.buffer);
      if (BLOCKED_EXT.test(original) || !detected || !ALLOWED[detected.mime]) {
        throw new HttpError(415, 'UNSUPPORTED_MEDIA_TYPE',
          `ชนิดไฟล์ไม่รองรับ (${detected?.mime || 'unknown'}) — รองรับ: PDF, PNG, JPG, DOCX, XLSX, PPTX`,
          { accepted: Object.keys(ALLOWED) });
      }

      const rel = path.join(String(req.user.id), `${crypto.randomUUID()}.${ALLOWED[detected.mime]}`);
      const abs = path.join(config.uploadDir, rel);
      await fs.promises.mkdir(path.dirname(abs), { recursive: true });
      await fs.promises.writeFile(abs, req.file.buffer);

      req.savedFile = { file_name: original.slice(0, 255), mime_type: detected.mime, size_bytes: req.file.size, storage_path: rel };
      next();
    } catch (e) {
      next(e);
    }
  });
}

module.exports = { evidenceUpload, ALLOWED };
