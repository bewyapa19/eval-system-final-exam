// สร้างเอกสาร OpenAPI 3.0 (GET /openapi.json, Swagger UI ที่ /docs, Redoc ที่ /redoc)
const listParams = [
  { name: 'q', in: 'query', schema: { type: 'string' }, description: 'คำค้นหา' },
  { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
  { name: 'pageSize', in: 'query', schema: { type: 'integer', default: 10, maximum: 100 } },
  { name: 'sort', in: 'query', schema: { type: 'string', example: 'created_at:desc' }, description: 'field:asc|desc' },
];
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };
const q = (name, type = 'integer') => ({ name, in: 'query', schema: { type } });
const json = (schema) => ({ content: { 'application/json': { schema } } });
const ref = (n) => ({ $ref: `#/components/schemas/${n}` });
const err = (d) => ({ description: d, ...json(ref('Error')) });
const listOf = (n) => json({ type: 'object', properties: { data: { type: 'array', items: ref(n) }, meta: ref('Meta') } });

function crud(path, tag, schema, input, filters = []) {
  return {
    [path]: {
      get: { tags: [tag], summary: `รายการ ${tag}`, parameters: [...listParams, ...filters.map((f) => q(f))], responses: { 200: { description: 'OK', ...listOf(schema) }, 401: err('ไม่ได้ล็อกอิน') } },
      post: { tags: [tag], summary: `เพิ่ม ${tag} (admin)`, requestBody: json(ref(input)), responses: { 201: { description: 'Created', ...json(ref(schema)) }, 400: err('ข้อมูลไม่ถูกต้อง'), 403: err('ไม่มีสิทธิ์'), 409: err('ข้อมูลซ้ำ') } },
    },
    [`${path}/{id}`]: {
      parameters: [idParam],
      get: { tags: [tag], summary: `ดู ${tag}`, responses: { 200: { description: 'OK', ...json(ref(schema)) }, 403: err('ไม่มีสิทธิ์'), 404: err('ไม่พบ') } },
      put: { tags: [tag], summary: `แก้ไข ${tag} (admin)`, requestBody: json(ref(input)), responses: { 200: { description: 'OK', ...json(ref(schema)) }, 400: err('ข้อมูลไม่ถูกต้อง') } },
      delete: { tags: [tag], summary: `ลบ ${tag} (admin)`, responses: { 204: { description: 'Deleted' }, 409: err('มีข้อมูลอ้างอิง') } },
    },
  };
}

const obj = (props, required) => ({ type: 'object', properties: props, ...(required && { required }) });
const S = { type: 'string' };
const I = { type: 'integer' };
const N = { type: 'number' };

module.exports = {
  openapi: '3.0.3',
  info: { title: 'ระบบประเมินบุคลากร API', version: '1.0.0', description: 'Express 4 + Knex + MySQL 8 — ใช้ Authorization: Bearer <token> จาก POST /api/auth/login' },
  servers: [{ url: '/api', description: 'ผ่าน Nginx / API ตรง' }],
  security: [{ bearerAuth: [] }],
  tags: ['Auth', 'Users', 'Topics', 'Indicators', 'Periods', 'Assignments', 'Results', 'Evidence', 'Reports', 'Tasks', 'System'].map((name) => ({ name })),
  paths: {
    '/auth/register': { post: { tags: ['Auth'], security: [], summary: 'สมัครสมาชิก (role=evaluatee)', requestBody: json(obj({ email: S, name_th: S, password: S, department_id: I }, ['email', 'name_th', 'password'])), responses: { 201: { description: 'Created' }, 400: err('ข้อมูลไม่ถูกต้อง'), 409: err('อีเมลซ้ำ') } } },
    '/auth/login': { post: { tags: ['Auth'], security: [], summary: 'เข้าสู่ระบบ', requestBody: json(obj({ email: { type: 'string', example: 'admin@ccollege.ac.th' }, password: { type: 'string', example: 'Passw0rd!' } }, ['email', 'password'])), responses: { 200: { description: 'token', ...json(obj({ token: S, access_token: S, user: ref('User') })) }, 401: err('รหัสผ่านผิด') } } },
    '/auth/me': { get: { tags: ['Auth'], summary: 'ข้อมูลผู้ใช้ปัจจุบัน', responses: { 200: { description: 'OK' }, 401: err('ไม่ได้ล็อกอิน') } } },
    ...crud('/users', 'Users', 'User', 'UserInput', ['role', 'status', 'department_id']),
    ...crud('/topics', 'Topics', 'Topic', 'TopicInput', ['active']),
    ...crud('/indicators', 'Indicators', 'Indicator', 'IndicatorInput', ['topic_id', 'type', 'active']),
    ...crud('/periods', 'Periods', 'Period', 'PeriodInput', ['status']),
    '/periods/{id}/close': { patch: { tags: ['Periods'], summary: 'ปิดรอบ + ล็อกผลทั้งหมด', parameters: [idParam], responses: { 200: { description: 'OK' } } } },
    '/periods/{id}/reopen': { patch: { tags: ['Periods'], summary: 'เปิดรอบอีกครั้ง', parameters: [idParam], responses: { 200: { description: 'OK' } } } },
    ...crud('/assignments', 'Assignments', 'Assignment', 'AssignmentInput', ['period_id', 'department_id', 'status', 'evaluator_id', 'evaluatee_id']),
    '/results': {
      get: { tags: ['Results'], summary: 'รายการผล (จำกัดตามสิทธิ์ — 403 ถ้าขอ assignment ของคนอื่น)', parameters: [...listParams, ...['period_id', 'assignment_id', 'evaluatee_id', 'department_id', 'indicator_id'].map((f) => q(f)), q('status', 'string')], responses: { 200: { description: 'OK', ...listOf('Result') }, 401: err('ไม่มี token'), 403: err('IDOR') } },
      post: { tags: ['Results'], summary: 'บันทึกผล (upsert ตาม assignment+indicator) — score 1–4 / value_yes_no 0|1', requestBody: json(ref('ResultInput')), responses: { 201: { description: 'Created' }, 200: { description: 'Updated' }, 400: err('คะแนนนอกช่วง'), 403: err('ไม่ใช่งานของตน'), 409: err('ล็อกแล้ว/ปิดรอบ') } },
    },
    '/results/{id}': {
      parameters: [idParam],
      get: { tags: ['Results'], responses: { 200: { description: 'OK', ...json(ref('Result')) }, 403: err('ไม่มีสิทธิ์') } },
      put: { tags: ['Results'], requestBody: json(ref('ResultInput')), responses: { 200: { description: 'OK' }, 400: err('คะแนนนอกช่วง') } },
      patch: { tags: ['Results'], summary: '{ status: "submitted" } = ยืนยันผล', requestBody: json(obj({ status: { type: 'string', enum: ['draft', 'submitted'] }, score: N, value_yes_no: I, notes: S })), responses: { 200: { description: 'OK' }, 400: err('EVIDENCE_REQUIRED') } },
      delete: { tags: ['Results'], responses: { 204: { description: 'Deleted' } } },
    },
    '/results/{id}/submit': { patch: { tags: ['Results'], parameters: [idParam], responses: { 200: { description: 'submitted' }, 400: err('EVIDENCE_REQUIRED') } } },
    '/results/export.csv': { get: { tags: ['Results'], summary: 'ส่งออก CSV (admin)', parameters: [q('period_id'), q('department_id')], responses: { 200: { description: 'text/csv' } } } },
    '/evidence': {
      get: { tags: ['Evidence'], parameters: [...listParams, q('period_id'), q('evaluatee_id'), q('indicator_id'), q('result_id')], responses: { 200: { description: 'OK', ...listOf('Evidence') } } },
      post: { tags: ['Evidence'], summary: 'อัปโหลดหลักฐาน (≤10MB, PDF/PNG/JPG/DOCX/XLSX/PPTX)', requestBody: { content: { 'multipart/form-data': { schema: obj({ file: { type: 'string', format: 'binary' }, indicator_id: I, period_id: I, evaluatee_id: I }, ['file', 'indicator_id']) } } }, responses: { 201: { description: 'Created' }, 413: err('ไฟล์ใหญ่เกิน'), 415: err('ชนิดไฟล์ต้องห้าม') } },
    },
    '/me/evidence': { post: { tags: ['Evidence'], summary: 'alias ของ POST /evidence', requestBody: { content: { 'multipart/form-data': { schema: obj({ file: { type: 'string', format: 'binary' }, indicator_id: I }) } } }, responses: { 201: { description: 'Created' }, 413: err('ไฟล์ใหญ่เกิน'), 415: err('ชนิดไฟล์ต้องห้าม') } } },
    '/evidence/{id}/download': { get: { tags: ['Evidence'], parameters: [idParam], responses: { 200: { description: 'ไฟล์' }, 403: err('ไม่มีสิทธิ์') } } },
    '/evidence/{id}': { delete: { tags: ['Evidence'], parameters: [idParam], responses: { 204: { description: 'Deleted' } } } },
    '/reports/normalized': { get: { tags: ['Reports'], summary: 'คะแนน Normalized /60 (A5-1..A5-4 + total)', parameters: [q('period_id'), q('department_id'), q('evaluatee_id'), q('include_draft')], responses: { 200: { description: 'OK' } } } },
    '/reports/progress': { get: { tags: ['Reports'], summary: '% ความคืบหน้าต่อแผนก', parameters: [q('period_id')], responses: { 200: { description: 'OK' } } } },
    '/history': { get: { tags: ['Reports'], summary: 'ประวัติตามบทบาท', parameters: [...listParams, q('period_id')], responses: { 200: { description: 'OK' } } } },
    '/dashboard/summary': { get: { tags: ['Reports'], summary: 'ตัวเลขสรุปหน้า Home', responses: { 200: { description: 'OK' } } } },
    '/departments': { get: { tags: ['System'], security: [], responses: { 200: { description: 'OK' } } } },
    '/evidence-types': { get: { tags: ['System'], responses: { 200: { description: 'OK' } } } },
    '/system/health': { get: { tags: ['System'], security: [], summary: 'Health check', responses: { 200: { description: 'ok' }, 503: { description: 'DB down' } } } },
    '/task1/evaluation-results': { get: { tags: ['Tasks'], summary: '2.8.1 IDOR Guard', parameters: [q('user_id'), { ...q('assignment_id'), required: true }], responses: { 200: { description: 'OK' }, 403: err('forbidden') } } },
    '/task2/results/{id}/submit': { patch: { tags: ['Tasks'], summary: '2.8.2 Evidence Submit Rule', parameters: [idParam], responses: { 200: { description: 'submitted' }, 400: err('EVIDENCE_REQUIRED') } } },
    '/task3/reports/normalized': { get: { tags: ['Tasks'], summary: '2.8.3 Normalized /60', parameters: [q('period_id')], responses: { 200: { description: 'OK' } } } },
    '/task4/assignments': { post: { tags: ['Tasks'], summary: '2.8.4 Unique Assignment', requestBody: json(ref('AssignmentInput')), responses: { 201: { description: 'Created' }, 409: err('DUPLICATE_ASSIGNMENT') } } },
    '/task5/reports/progress': { get: { tags: ['Tasks'], summary: '2.8.5 Progress by Department', parameters: [q('period_id')], responses: { 200: { description: '[{department, submitted, total, percent}]' } } } },
  },
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: obj({ error: S, message: S, details: { type: 'object' } }),
      Meta: obj({ total: I, page: I, pageSize: I, totalPages: I }),
      User: obj({ id: I, email: S, name_th: S, role: { type: 'string', enum: ['admin', 'evaluator', 'evaluatee'] }, status: S, department_id: I, department_name: S }),
      UserInput: obj({ email: S, name_th: S, password: S, role: S, status: S, department_id: I }, ['email', 'name_th', 'role']),
      Topic: obj({ id: I, code: S, title_th: S, description: S, weight: N, active: I }),
      TopicInput: obj({ code: S, title_th: S, description: S, weight: N, active: { type: 'boolean' } }, ['code', 'title_th', 'weight']),
      Indicator: obj({ id: I, topic_id: I, code: S, name_th: S, type: { type: 'string', enum: ['score_1_4', 'yes_no'] }, weight: N, min_score: I, max_score: I, active: I, evidence_types: { type: 'array', items: { type: 'object' } } }),
      IndicatorInput: obj({ topic_id: I, code: S, name_th: S, type: S, weight: N, evidence_type_ids: { type: 'array', items: I } }, ['topic_id', 'code', 'name_th', 'type']),
      Period: obj({ id: I, code: S, name_th: S, buddhist_year: I, start_date: S, end_date: S, status: { type: 'string', enum: ['active', 'closed'] } }),
      PeriodInput: obj({ code: S, name_th: S, buddhist_year: I, start_date: { type: 'string', format: 'date' }, end_date: { type: 'string', format: 'date' } }, ['code', 'name_th', 'buddhist_year', 'start_date', 'end_date']),
      Assignment: obj({ id: I, period_id: I, evaluator_id: I, evaluatee_id: I, dept_id: I, status: S, evaluation_status: S, progress_percent: N }),
      AssignmentInput: obj({ period_id: I, evaluator_id: I, evaluatee_id: I, dept_id: I }, ['period_id', 'evaluator_id', 'evaluatee_id']),
      Result: obj({ id: I, assignment_id: I, indicator_id: I, score: N, value_yes_no: I, notes: S, status: { type: 'string', enum: ['draft', 'submitted', 'locked'] }, evidence_count: I, submitted_at: S }),
      ResultInput: obj({ assignment_id: I, indicator_id: I, score: { type: 'integer', minimum: 1, maximum: 4 }, value_yes_no: { type: 'integer', enum: [0, 1] }, notes: S, status: { type: 'string', enum: ['submitted'] } }, ['assignment_id', 'indicator_id']),
      Evidence: obj({ id: I, result_id: I, indicator_id: I, evaluatee_id: I, file_name: S, mime_type: S, size_bytes: I, created_at: S }),
    },
  },
};
