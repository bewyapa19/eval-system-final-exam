const app = require('./src/app');
const config = require('./src/config');
const db = require('./src/db');

const server = app.listen(config.port, () => console.log(`API listening on :${config.port}`));

// ปิดอย่างนุ่มนวลเมื่อ Docker ส่ง SIGTERM
const shutdown = () => server.close(() => db.destroy().finally(() => process.exit(0)));
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
