// node loadtest/autocannon.js  — ยิงโหลดผ่าน Nginx แล้วสรุป p50/p90/p97.5/p99 + จำนวน request ต่อ instance
const autocannon = require('autocannon');
const BASE = process.env.BASE_URL || 'http://localhost:8080';
(async () => {
  const login = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'admin@ccollege.ac.th', password: 'Passw0rd!' }) });
  const { token } = await login.json();
  const run = (title, path) => autocannon({ title, url: `${BASE}${path}`, connections: 50, duration: 20, headers: { authorization: `Bearer ${token}` } });
  const out = [];
  for (const [t, p] of [['health', '/api/system/health'], ['results list', '/api/results?period_id=1&page=1&pageSize=10&sort=id:asc'], ['normalized report', '/api/reports/normalized?period_id=1']]) {
    const r = await run(t, p);
    out.push({ endpoint: t, requests: r.requests.total, rps: Math.round(r.requests.average), p50: r.latency.p50, p90: r.latency.p90, p97_5: r.latency.p97_5, p99: r.latency.p99, errors: r.errors + r.non2xx, pass_p95_lt_500: r.latency.p97_5 < 500 });
  }
  console.table(out);
  require('fs').writeFileSync(require('path').join(__dirname, 'autocannon-result.json'), JSON.stringify(out, null, 2));
})();
