const { badRequest } = require('./httpError');

/**
 * อ่าน query params มาตรฐานของหน้า List: ?q=&page=&pageSize=&sort=field:asc|desc
 * sortable = { field: 'table.column' } — ป้องกันการส่งชื่อคอลัมน์อื่นเข้ามา (SQL injection ผ่าน ORDER BY)
 */
function parseListQuery(query, { sortable, defaultSort = 'id:asc' }) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize, 10) || 10));
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 100) : '';

  const [field, dirRaw = 'asc'] = String(query.sort || defaultSort).split(':');
  const dir = dirRaw.toLowerCase();
  if (!sortable[field]) throw badRequest(`sort field ไม่รองรับ: ${field} (ใช้ได้: ${Object.keys(sortable).join(', ')})`);
  if (!['asc', 'desc'].includes(dir)) throw badRequest('sort direction ต้องเป็น asc หรือ desc');

  return { page, pageSize, q, sort: { field, column: sortable[field], dir } };
}

/** ใส่เงื่อนไขค้นหาแบบ LIKE ข้ามหลายคอลัมน์ (parameterized) */
function applySearch(qb, q, columns) {
  if (!q) return qb;
  const like = `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;
  return qb.where((w) => columns.forEach((c) => w.orWhere(c, 'like', like)));
}

/** นับจำนวนทั้งหมด + ดึงหน้าที่ต้องการ → { data, meta } (เรียงลำดับคงที่ด้วย id รอง) */
async function paginate(qb, { page, pageSize, sort }, idColumn) {
  const countRow = await qb.clone().clearSelect().clearOrder().count({ total: '*' }).first();
  const total = Number(countRow?.total || 0);
  const data = await qb
    .clone()
    .orderBy(sort.column, sort.dir)
    .orderBy(idColumn, sort.dir)
    .limit(pageSize)
    .offset((page - 1) * pageSize);
  return { data, meta: { total, page, pageSize, totalPages: Math.ceil(total / pageSize) } };
}

/** ใส่ filter แบบเท่ากับจาก query (เฉพาะคีย์ที่อนุญาต) */
function applyFilters(qb, query, map) {
  for (const [param, column] of Object.entries(map)) {
    const v = query[param];
    if (v !== undefined && v !== '') qb.where(column, v);
  }
  return qb;
}

module.exports = { parseListQuery, applySearch, paginate, applyFilters };
