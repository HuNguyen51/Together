#!/bin/sh
# Chạy mọi file SQL theo nhóm và theo thứ tự tên file:
#   1. db/schema/*.sql  — bảng + ràng buộc + index
#   2. db/seed/*.sql    — dữ liệu mẫu
#   3. db/seed/images/  — ảnh mẫu, chép vào volume ảnh
# Kết nối đọc từ PGHOST, PGUSER, PGPASSWORD, PGDATABASE (docker-compose đặt sẵn).
# Dừng ngay khi một file lỗi (ON_ERROR_STOP), để service api không khởi động trên DB hỏng.
set -eu

for group in schema seed; do
  echo "== $group =="
  for file in /db/"$group"/*.sql; do
    echo "-> $(basename "$file")"
    psql -v ON_ERROR_STOP=1 --quiet --no-psqlrc -f "$file"
  done
done

# Ảnh mẫu cho seed (plan_images có file_key = seed/<tên file>). /uploads là volume ảnh dùng chung với api.
# Cấp thư mục cho user 10001 (user chạy api, xem Dockerfile) để api ghi được ảnh upload.
if [ -d /uploads ]; then
  echo "== seed images =="
  mkdir -p /uploads/seed
  cp /db/seed/images/* /uploads/seed/
  chown -R 10001:10001 /uploads
fi

echo "db-init: xong"
