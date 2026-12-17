#!/bin/bash
# สร้างบัญชีฐานข้อมูลสำหรับแอป (least privilege — ไม่ใช้ root)
set -e
mysql -uroot -p"$MYSQL_ROOT_PASSWORD" <<SQL
CREATE USER IF NOT EXISTS '${APP_DB_USER:-eval_app}'@'%' IDENTIFIED WITH mysql_native_password BY '${APP_DB_PASSWORD:-eval_app_pass}';
GRANT SELECT, INSERT, UPDATE, DELETE ON eval_db.* TO '${APP_DB_USER:-eval_app}'@'%';
FLUSH PRIVILEGES;
SQL
