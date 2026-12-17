// k6 run loadtest/k6-results.js   (เกณฑ์: p95 < 500ms, error < 1%)
import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE = __ENV.BASE_URL || 'http://localhost:8080';
export const options = {
  stages: [{ duration: '10s', target: 20 }, { duration: '30s', target: 50 }, { duration: '10s', target: 0 }],
  thresholds: { http_req_duration: ['p(95)<500'], http_req_failed: ['rate<0.01'] },
};
export function setup() {
  const r = http.post(`${BASE}/api/auth/login`, JSON.stringify({ email: 'admin@ccollege.ac.th', password: 'Passw0rd!' }), { headers: { 'Content-Type': 'application/json' } });
  return { token: r.json('token') };
}
export default function ({ token }) {
  const h = { headers: { Authorization: `Bearer ${token}` } };
  check(http.get(`${BASE}/api/system/health`), { 'health 200': (r) => r.status === 200 });
  check(http.get(`${BASE}/api/results?period_id=1&page=1&pageSize=10&sort=id:asc`, h), { 'results 200': (r) => r.status === 200 });
  check(http.get(`${BASE}/api/reports/normalized?period_id=1`, h), { 'report 200': (r) => r.status === 200 });
  sleep(0.2);
}
