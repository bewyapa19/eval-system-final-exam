#!/usr/bin/env bash
# กู้คืนฐานข้อมูลจากไฟล์ backup: ./scripts/restore-db.sh backups/eval_db_xxx.sql.gz
set -euo pipefail
cd "$(dirname "$0")/.."
source .env
FILE="${1:?usage: restore-db.sh <backup.sql.gz>}"
gunzip -c "$FILE" | docker compose exec -T db mysql -uroot -p"$MYSQL_ROOT_PASSWORD" 2>&1 | grep -v "Using a password" || true
echo "restored from $FILE"
