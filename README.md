# ระบบประเมินบุคลากร (Personnel Evaluation System)

งานสอบมาตรฐานวิชาชีพ ปวส. สาขาเทคโนโลยีสารสนเทศ — **สมรรถนะงานที่ 1 งานพัฒนาระบบ (ภาคปฏิบัติ)**

| ส่วน | เทคโนโลยี |
|---|---|
| Backend (API) | Node.js 20, Express 4, Knex 3 (mysql2), JWT, bcryptjs, helmet, cors, multer + file-type |
| Database | MySQL 8.0 (ใช้ MariaDB 10.6+ แทนได้) + phpMyAdmin |
| Frontend | Nuxt 3 (Vue 3, SPA), Vuetify 3, Tailwind CSS, Vite |
| DevOps | Docker Compose, Nginx (Reverse Proxy + Load Balancer), API 2 replicas |
| เอกสาร API | OpenAPI 3 (`/api/openapi.json`), Swagger UI (`/api/docs`), Redoc (`/api/redoc`) |
| ทดสอบ | Vitest + Supertest (API 34 เคส), Playwright (UI 15 เคส), autocannon / k6 (Load) |

## 1. วิธีรัน (Runbook)

```bash
cp .env.example .env          # แก้รหัสผ่าน/JWT_SECRET ก่อนใช้งานจริง
docker compose up -d --build
docker compose ps             # api-1, api-2 ต้องขึ้น (healthy)
```

| URL | ใช้ทำอะไร |
|---|---|
| http://localhost:8080 | เว็บแอป (ผ่าน Nginx) |
| http://localhost:8080/api/docs | Swagger UI |
| http://localhost:8080/api/system/health | Health check (เรียกซ้ำจะเห็น `instance` สลับ 2 ตัว) |
| http://localhost:8081 | phpMyAdmin (user `root`) |

**บัญชีทดลอง** (รหัสผ่านทุกบัญชี `Passw0rd!`)

| บทบาท | อีเมล |
|---|---|
| Admin | admin@ccollege.ac.th |
| Evaluator (กรรมการ) | eva.it@ccollege.ac.th, eva.me@ccollege.ac.th |
| Evaluatee (ครู) | t.it01@ccollege.ac.th (id 3, assignment 10), t.me01@ccollege.ac.th |

### รันแบบพัฒนา (ไม่ใช้ Docker สำหรับโค้ด)
```bash
docker compose up -d db phpmyadmin
cd backend && npm install && npm run dev        # :7000  (ตั้งค่าใน backend/.env ดู .env.example)
cd frontend && npm install && npm run dev       # :3000  (proxy /api → :7000)
```

### Health / Logs / Restart
```bash
curl http://localhost:8080/system/health        # {"status":"ok","db":"up","instance":"..."}
docker compose logs -f api                      # log ของ API ทุก replica (จำกัด 10MB x 3 ไฟล์)
docker compose logs nginx | grep upstream=      # ดูว่า request ไป instance ไหน
docker compose restart api                      # ทุก service ตั้ง restart: unless-stopped
```

### Backup / Restore / Reset ฐานข้อมูล
```bash
./scripts/backup-db.sh                          # → backups/eval_db_YYYYmmdd_HHMMSS.sql.gz (mysqldump)
./scripts/restore-db.sh backups/eval_db_xxx.sql.gz
./scripts/reset-db.sh                           # กลับเป็นข้อมูลตั้งต้น (ก่อนสาธิต/ทดสอบ)
```

## 2. โครงสร้างโปรเจกต์

```
backend/src/  routes/ controllers/ services/ middlewares/ utils/  openapi.js
backend/tests/api.spec.js            ชุดทดสอบ API ↔ DB จริง
db/init/  01_schema.sql 02_seed.sql 03_app_user.sh
frontend/ pages/(admin|evaluator|me|reports|system) components/ composables/ middleware/auth.global.js
nginx/nginx.lb.conf                  Reverse Proxy + Load Balancer
loadtest/                            autocannon.js, k6-results.js
tests/ui/ui.test.js                  ทดสอบหน้าเว็บ (Playwright) + ภาพหน้าจอใน docs/screenshots
```

## 3. ฐานข้อมูล

`departments, users, evaluation_periods, evaluation_topics, indicators, evidence_types, indicator_evidence, assignments, evaluation_results, attachments, evaluation_result_logs` (11 ตาราง)

- หัวข้อ A5-1..A5-4 น้ำหนัก 15/21/15/9 = 60 · ตัวชี้วัด 17 ตัว (score_1_4 / yes_no)
- `assignments` UNIQUE (period_id, evaluator_id, evaluatee_id) · `evaluation_results` UNIQUE (assignment_id, indicator_id)
- สถานะผล: `draft → submitted → locked` (ปิดรอบ = locked ทั้งหมด) · ทุกการแก้ไขบันทึกใน `evaluation_result_logs`
- แอปต่อ DB ด้วยบัญชี `eval_app` ที่มีสิทธิ์แค่ SELECT/INSERT/UPDATE/DELETE (ไม่ใช้ root)

## 4. API หลัก

ทุก list รองรับ `?q=&page=&pageSize=&sort=field:asc|desc` และตอบ `{ data, meta: { total, page, pageSize, totalPages } }`

| Method | Path | หมายเหตุ |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | register → role=evaluatee |
| CRUD | /api/users, topics, indicators, periods, assignments | เขียนได้เฉพาะ admin |
| GET/POST/PUT/PATCH | /api/results | POST = upsert, `PATCH {status:"submitted"}` = ยืนยัน |
| POST | /api/evidence, /api/me/evidence | multipart `file` ≤10MB (413), PDF/PNG/JPG/DOCX/XLSX/PPTX (415) |
| GET | /api/reports/normalized, /api/reports/progress | |
| PATCH | /api/periods/:id/close, /reopen | ปิดรอบ + ล็อกผล |
| GET | /task1/evaluation-results?user_id=&assignment_id= | 2.8.1 IDOR Guard → 403 `{ error: 'forbidden' }` |
| PATCH | /task2/results/:id/submit | 2.8.2 → 400 `EVIDENCE_REQUIRED` |
| GET | /task3/reports/normalized?period_id=1 | 2.8.3 |
| POST | /task4/assignments | 2.8.4 → 409 `DUPLICATE_ASSIGNMENT` |
| GET | /task5/reports/progress?period_id=1 | 2.8.5 → `[{department, submitted, total, percent}]` |

### สูตร Normalized /60
- score_1_4: `r = (score − 1) / 3` · yes_no: `r = 0 | 1` (ตัวชี้วัดที่ยังไม่มีผล = 0)
- คะแนนหัวข้อ = `น้ำหนักหัวข้อ × Σ(w·r) / Σw` · รวม = ผลบวก 4 หัวข้อ (เต็ม 60)
- **ตัวอย่างคำนวณมือ (ครูเครื่องกล 01, assignment 11):**

| หัวข้อ | r ของตัวชี้วัด | เฉลี่ย | × น้ำหนัก | คะแนน |
|---|---|---|---|---|
| A5-1 | 1, ⅔, ⅔, 1, ⅓ | 0.7333 | × 15 | **11.00** |
| A5-2 | 1, 1, 0, ⅔ | 0.6667 | × 21 | **14.00** |
| A5-3 | 1, 1, 1, 1, ⅓ | 0.8667 | × 15 | **13.00** |
| A5-4 | 1, ⅔, 1 | 0.8889 | × 9 | **8.00** |
| รวม | | | | **46.00 / 60** (API ได้ค่าเดียวกัน) |

### Progress ต่อแผนก
`total = งานที่มอบหมาย(active) × ตัวชี้วัด(active)`, `submitted = ผลที่ submitted/locked`, `percent = submitted/total×100` (ปัด 2 ตำแหน่ง, total=0 → 0)

## 5. ความปลอดภัยที่ทำไว้
- JWT + ตรวจสถานะบัญชีจาก DB ทุก request · รหัสผ่าน bcrypt · helmet, CORS จำกัด origin
- **IDOR guard**: ผล/หลักฐาน/รายงาน กรองตามบทบาททุก endpoint (admin ทั้งหมด, evaluator เฉพาะงานตน, evaluatee เฉพาะของตน)
- Query ทั้งหมด parameterized (Knex) · ชื่อคอลัมน์ `sort` ใช้ whitelist
- ตรวจชนิดไฟล์จาก magic bytes (ปลอมนามสกุล .exe → .pdf ก็ไม่ผ่าน) · ตั้งชื่อไฟล์ใหม่เป็น UUID · ดาวน์โหลดต้องมีสิทธิ์
- Frontend: Router Guard ตามบทบาท, token หมดอายุ → กลับหน้า Login

## 6. ผลการทดสอบ

```bash
cd backend && npm test                                   # API 34/34 ผ่าน → test-results/junit.xml, vitest.json
./scripts/reset-db.sh && node tests/ui/ui.test.js        # UI 15/15 ผ่าน → tests/ui/ui-results.json + docs/screenshots/
cd loadtest && npm i && node autocannon.js               # หรือ k6 run loadtest/k6-results.js
```

### Test Cases ตามโจทย์ข้อ 2.8 (ผ่านทั้งหมด)
| หมวด | TC | Input/Step | Expected | ผล |
|---|---|---|---|---|
| Functional | สมัคร/ล็อกอิน | POST /auth/register → POST /auth/login | 201 / 200 + token | ✅ |
| Functional | Home ตามบทบาท | login 3 บทบาท | การ์ด/เมนูต่างกัน | ✅ (UI-01) |
| Functional | ดูผลของตนเอง | GET /task1/evaluation-results?user_id=3&assignment_id=10 | 200 เฉพาะ assignment 10 | ✅ |
| Functional | มอบหมายซ้ำ | POST /task4/assignments ชุดเดิม | 409 DUPLICATE_ASSIGNMENT | ✅ |
| Security | IDOR | GET /task1/...?user_id=3&assignment_id=11 | 403 forbidden | ✅ |
| Security | Evidence Rule | ลบไฟล์ของ result 101 → PATCH /task2/results/101/submit | 400 EVIDENCE_REQUIRED | ✅ |
| Non-functional | ไฟล์ >10MB | POST /me/evidence | 413 | ✅ |
| Non-functional | ไฟล์ .exe | POST /me/evidence | 415 | ✅ |
| เพิ่มเอง 1 | Score range | POST /results score=0/5 | 400 | ✅ |
| เพิ่มเอง 2 | ปิดรอบ | PATCH /periods/1/close → PUT /results/102 | locked → 409 | ✅ |

### Load test (ผ่าน Nginx → API 2 instance, 50 connections × 20 วินาที/endpoint)
| Endpoint | requests | req/s | p50 | p90 | p97.5 | errors |
|---|---|---|---|---|---|---|
| /api/system/health | 58,398 | 2,920 | 18 ms | 33 ms | 48 ms | 0 |
| /api/results (q+sort+page) | 17,003 | 850 | 58 ms | 99 ms | 119 ms | 0 |
| /api/reports/normalized | 15,857 | 793 | 58 ms | 118 ms | 134 ms | 0 |

p95 < p97.5 < 500 ms ✅ · Nginx กระจายโหลด 45,762 / 45,761 request ไปยัง api-1 / api-2 (≈50:50)

### แนวทาง Auto-scale / Load Balancing
- เพิ่ม instance: `API_REPLICAS=4 docker compose up -d` — Nginx resolve ชื่อ `api` ผ่าน Docker DNS (`resolve`) จึงเห็น instance ใหม่เองภายใน 10 วินาที
- API เป็น stateless (JWT, ไฟล์อยู่ใน volume ร่วม) จึงขยายแนวนอนได้ · `proxy_next_upstream` ช่วยข้าม instance ที่ล่ม
- ระดับ production: Kubernetes HPA (scale ตาม CPU / p95 latency) + เก็บไฟล์ใน Object Storage + MySQL read replica
