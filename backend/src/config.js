require('dotenv').config();

const config = {
  port: Number(process.env.PORT || 7000),
  corsOrigin: (process.env.CORS_ORIGIN || '*').split(',').map((s) => s.trim()),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'eval_db',
  },
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
  jwtExpires: process.env.JWT_EXPIRES || '8h',
  uploadDir: process.env.UPLOAD_DIR || './uploads',
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB || 10) * 1024 * 1024,
};

if (process.env.NODE_ENV === 'production' && config.jwtSecret === 'dev-secret') {
  throw new Error('JWT_SECRET must be set in production');
}

module.exports = config;
