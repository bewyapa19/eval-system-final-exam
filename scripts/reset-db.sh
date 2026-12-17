#!/usr/bin/env bash
# รีเซ็ตฐานข้อมูลกลับเป็นข้อมูลตั้งต้น (ใช้ก่อนสาธิต/ทดสอบ)
set -euo pipefail
cd "$(dirname "$0")/.."
source .env
for f in db/init/01_schema.sql db/init/02_seed.sql; do
  docker compose exec -T db mysql -uroot -p"$MYSQL_ROOT_PASSWORD" < "$f" 2>&1 | grep -v "Using a password" || true
done
echo "reset done"
