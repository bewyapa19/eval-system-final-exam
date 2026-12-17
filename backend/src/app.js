const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');
const config = require('./config');
const routes = require('./routes');
const errorHandler = require('./middlewares/error');
const openapi = require('./openapi');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: config.corsOrigin.includes('*') ? true : config.corsOrigin }));
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan(':remote-addr :method :url :status :response-time ms'));

// เอกสาร API
app.get(['/openapi.json', '/api/openapi.json'], (req, res) => res.json(openapi));
app.use(['/docs', '/api/docs'], swaggerUi.serve, swaggerUi.setup(openapi, { swaggerOptions: { persistAuthorization: true } }));
app.get(['/redoc', '/api/redoc'], (req, res) => {
  res.set('Content-Security-Policy', "default-src 'self'; script-src 'self' https://cdn.redoc.ly blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src * data:; worker-src blob:");
  res.send('<!doctype html><html><head><title>Evaluation API – Redoc</title><meta charset="utf-8"/></head>'
    + '<body><redoc spec-url="openapi.json"></redoc><script src="https://cdn.redoc.ly/redoc/latest/bundles/redoc.standalone.js"></script></body></html>');
});

// ใช้ได้ทั้ง /api/... (ผ่าน Nginx) และ /... (เรียกตรง เช่น /task1/...)
app.use('/api', routes);
app.use('/', routes);

app.use((req, res) => res.status(404).json({ error: 'NOT_FOUND', message: `ไม่พบ endpoint ${req.method} ${req.path}` }));
app.use(errorHandler);

module.exports = app;
