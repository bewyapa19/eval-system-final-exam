// รีเซ็ตฐานข้อมูลให้เป็นข้อมูลตั้งต้นก่อนรันชุดทดสอบ (ใช้บัญชี root เพราะต้อง DROP/CREATE)
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

module.exports = async function setup() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: 'root',
    password: process.env.DB_ROOT_PASSWORD || 'rootpassword',
    multipleStatements: true,
    allowPublicKeyRetrieval: true,
  });
  const dir = path.join(__dirname, '..', '..', 'db', 'init');
  for (const f of ['01_schema.sql', '02_seed.sql']) await conn.query(fs.readFileSync(path.join(dir, f), 'utf8'));
  await conn.end();
};
