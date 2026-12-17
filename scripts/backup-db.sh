#!/usr/bin/env bash
# สำรองฐานข้อมูล → backups/eval_db_YYYYmmdd_HHMMSS.sql.gz
set -euo pipefail
cd "$(dirname "$0")/.."
source .env
mkdir -p backups
OUT="backups/eval_db_$(date +%Y%m%d_%H%M%S).sql.gz"
docker compose exec -T db mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" --single-transaction --routines --triggers --databases eval_db 2>/dev/null | gzip > "$OUT"
echo "backup → $OUT ($(du -h "$OUT" | cut -f1))"
