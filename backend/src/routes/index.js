const express = require('express');
const h = require('../utils/asyncHandler');
const { authenticate, requireRole } = require('../middlewares/auth');
const { evidenceUpload } = require('../middlewares/upload');
const auth = require('../controllers/auth.controller');
const users = require('../controllers/users.controller');
const topics = require('../controllers/topics.controller');
const indicators = require('../controllers/indicators.controller');
const periods = require('../controllers/periods.controller');
const assignments = require('../controllers/assignments.controller');
const results = require('../controllers/results.controller');
const evidence = require('../controllers/evidence.controller');
const reports = require('../controllers/reports.controller');
const misc = require('../controllers/misc.controller');

const r = express.Router();
const admin = requireRole('admin');
const staff = requireRole('admin', 'evaluator');

/** ผูก CRUD มาตรฐาน: list/get เปิดตาม readGuard, เขียนต้องเป็น admin */
function crud(path, c, readGuard = (req, res, next) => next()) {
  r.get(path, readGuard, h(c.list));
  r.get(`${path}/:id(\\d+)`, readGuard, h(c.get));
  r.post(path, admin, h(c.create));
  r.put(`${path}/:id(\\d+)`, admin, h(c.update));
  r.patch(`${path}/:id(\\d+)`, admin, h(c.update));
  r.delete(`${path}/:id(\\d+)`, admin, h(c.remove));
}

// ---------- สาธารณะ ----------
r.get('/system/health', h(misc.health));
r.get('/health', h(misc.health));
r.post('/auth/register', h(auth.register));
r.post('/auth/login', h(auth.login));
r.get('/departments', h(misc.departments));

// ---------- ต้องล็อกอิน ----------
r.use(authenticate);
r.get('/auth/me', h(auth.me));
r.get('/dashboard/summary', h(misc.dashboard));
r.get('/history', h(misc.history));
r.get('/evidence-types', h(indicators.evidenceTypes));

crud('/users', users, admin);
crud('/topics', topics);
crud('/indicators', indicators);
crud('/periods', periods);
r.patch('/periods/:id(\\d+)/close', admin, h(periods.close));
r.patch('/periods/:id(\\d+)/reopen', admin, h(periods.reopen));
crud('/assignments', assignments);

r.get('/results', h(results.list));
r.get('/results/export.csv', admin, h(results.exportCsv));
r.get('/results/:id(\\d+)', h(results.get));
r.post('/results', staff, h(results.upsert));
r.put('/results/:id(\\d+)', staff, h(results.update));
r.patch('/results/:id(\\d+)', staff, h(results.patch));
r.patch('/results/:id(\\d+)/submit', staff, h(results.submit));
r.delete('/results/:id(\\d+)', staff, h(results.remove));

r.get('/evidence', h(evidence.list));
r.post('/evidence', evidenceUpload, h(evidence.upload));
r.post('/me/evidence', evidenceUpload, h(evidence.upload));
r.get('/evidence/:id(\\d+)/download', h(evidence.download));
r.delete('/evidence/:id(\\d+)', h(evidence.remove));

r.get('/reports/normalized', h(reports.normalized));
r.get('/reports/progress', h(reports.progress));

// ---------- โจทย์ข้อ 2.8 (Task 1–5) ----------
r.get('/task1/evaluation-results', h(results.task1));
r.patch('/task2/results/:id(\\d+)/submit', staff, h(results.submit));
r.get('/task3/reports/normalized', h(reports.task3));
r.post('/task4/assignments', admin, h(assignments.create));
r.get('/task5/reports/progress', h(reports.task5));

module.exports = r;
