const knex = require('knex');
const config = require('./config');

const db = knex({
  client: 'mysql2',
  connection: { ...config.db, charset: 'utf8mb4', dateStrings: true, decimalNumbers: true },
  pool: { min: 0, max: 10 },
});

module.exports = db;
