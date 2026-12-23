# Together — Backend (Go + PostgreSQL)

API cho bản demo Together, theo `../docs` (dữ liệu: `docs/02`, API: `docs/03`).
Stack: Go 1.26, PostgreSQL 17, chạy toàn bộ bằng Docker Compose. Không cần cài Go trên máy.

## Cần cài

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (có sẵn Docker Compose). Không cần cài Go hay PostgreSQL.

## Chạy

```bash
cd backend
docker compose up -d --build
curl http://localhost:3000/api/health      # {"status":"ok"}
```

Thứ tự khởi động: `db` (chờ healthy) → `db-init` (chạy các file SQL rồi thoát) → `api` (cổng 3000).

| Việc | Lệnh |
|---|---|
| Xem log API | `docker compose logs -f api` |
| Build lại sau khi sửa code | `docker compose up -d --build api` |
| Chạy lại các file SQL | `docker compose run --rm db-init` |
| Xoá sạch DB, làm lại từ đầu | `docker compose down -v && docker compose up -d --build` |
| Vào psql | `docker compose exec db psql -U together` |
| Dừng | `docker compose down` |
| Chạy test | `docker run --rm -v "$PWD":/src -w /src golang:1.26-alpine go test ./...` |

Đổi cổng, mật khẩu DB hoặc `JWT_SECRET`: `cp .env.example .env` rồi sửa. Không có `.env` thì dùng giá trị mặc định.

Tài khoản mẫu: `an`, `binh`, `chi`, `demo` và 6 chủ buổi lấy từ mock cũ của mobile (`minhanh`, `giabao`, `thuytrang`, `quochuy`, `lanchi`, `ducthinh`), cùng mật khẩu `123456`.

## Mobile gọi API thật

Trong `mobile/.env` (copy từ `mobile/.env.example`), xem thêm [mobile/README.md](../mobile/README.md):

```
EXPO_PUBLIC_API_URL=http://<IP-LAN-của-máy-tính>:3000/api
```

Trên điện thoại thật, `localhost` là chính điện thoại, nên phải dùng IP LAN (xem bằng `ipconfig getifaddr en0`), máy tính và điện thoại chung Wi-Fi.

## Endpoint hiện có

| Method | Path | 🔒 | |
|---|---|---|---|
| GET | `/api/health` | | Server + DB còn sống |
| POST | `/api/auth/register` | | `{ username, password, displayName }` → 201 `{ token, user }` |
| POST | `/api/auth/login` | | `{ username, password }` → 200 `{ token, user }` |
| GET | `/api/me` | 🔒 | User hiện tại (kiểm tra token) |
| PATCH | `/api/me` | 🔒 | Sửa hồ sơ: `{ displayName?, bio?, avatarKey? }` → user sau khi sửa. `avatarKey` lấy từ `POST /api/plan-images`; `""` = xoá giới thiệu / ảnh |
| GET | `/api/plans` | 🔒 | Query: `kind`, `area`, `category`, `q`, `limit` (≤ 50), `cursor` → `{ items, nextCursor }` |
| POST | `/api/plans` | 🔒 | `{ kind, title, description?, category, area, address?, startAt?, capacity, imageKeys? }` → 201 plan vừa tạo. `imageKeys` ≤ 10, key đầu là thumbnail. `SCHEDULED` bắt buộc `address` + `startAt` ở tương lai; `capacity` 1–20; `startAt` dạng ISO 8601 |
| GET | `/api/plans/{id}` | 🔒 | Thêm `description`, `members`, `myRole`, `myJoinRequestId`, `pendingCount` (chỉ host) |
| POST | `/api/plans/{id}/join-requests` | 🔒 | `{ message? }` → 201 `{ id, status }` |
| GET | `/api/me/join-requests` | 🔒 | `{ total, items: [{ plan, requests }] }` yêu cầu đang chờ trên mọi plan tôi tạo |
| GET | `/api/plans/{id}/join-requests` | 🔒 | Chỉ host: `{ items }` yêu cầu đang chờ, kèm `user` |
| POST | `/api/join-requests/{id}/approve` | 🔒 | Chỉ host; transaction + `FOR UPDATE`, tự `FULL` → `{ id, status, planId, planStatus, memberCount }` |
| POST | `/api/join-requests/{id}/decline` | 🔒 | Chỉ host → như trên |
| GET | `/api/me/plans` | 🔒 | Query `time=upcoming\|past` (không bắt buộc) → `{ hosting, joined, pending }`. `upcoming` = chưa huỷ, chưa qua giờ (sớm nhất trước); `past` = đã huỷ hoặc qua giờ |
| POST | `/api/plan-images` | 🔒 | `multipart/form-data` field `file` (≤ 5 MB, JPEG/PNG/WebP) → 201 `{ key, url }`. Gửi `key` trong `imageKeys` khi tạo plan |
| GET | `/uploads/{key}` | | File ảnh, cache 1 năm. Mọi plan trả `thumbnailUrl`; chi tiết trả thêm `images: [{ id, url }]` |
| GET | `/api/plans/{id}/messages` | 🔒 | Chỉ host + thành viên. Query `after` (ISO, giữ micro giây) → `{ items }` cũ → mới, ≤ 100. Không `after` = 100 tin mới nhất |
| POST | `/api/plans/{id}/messages` | 🔒 | Chỉ host + thành viên, plan chưa huỷ. `{ body }` 1–2000 ký tự → 201 tin vừa gửi |

🔒 = gửi `Authorization: Bearer <token>`. Lỗi luôn có dạng `{ "error": { "code", "message" } }`.

Kết quả gọi thử các API: [bước 2](docs/api-calls-buoc-2.md), [bước 3](docs/api-calls-buoc-3.md), [bước 4](docs/api-calls-buoc-4.md), [ảnh plan](docs/api-calls-anh-plan.md), [bước 5 — chat](docs/api-calls-buoc-5.md), [trang hồ sơ](docs/api-calls-ho-so.md), [sửa / huỷ buổi](docs/api-calls-sua-huy.md), [sửa hồ sơ](docs/api-calls-sua-ho-so.md), [mọi yêu cầu chờ duyệt](docs/api-calls-yeu-cau-cho-duyet.md).

## Ảnh plan

- Lưu trên ổ đĩa ở `UPLOAD_DIR` (Docker: volume `uploads` mount vào `/data/uploads`), qua interface `usecase.FileStorage`. Muốn chuyển sang S3/R2: viết adapter mới trong `internal/adapter/storage`, đổi một dòng trong `main.go`.
- DB chỉ lưu `file_key` tương đối. URL ghép lúc trả về: `PUBLIC_BASE_URL` nếu có, không thì đúng scheme + host mà app vừa gọi, nên điện thoại (IP LAN) và giả lập iOS (`localhost`) đều load được mà không cần cấu hình.
- Ảnh mẫu nằm ở `db/seed/images/`, `db-init` chép vào volume (thư mục `seed/`). Thay bằng ảnh thật thì giữ nguyên tên file hoặc sửa `db/seed/04_plan_images.sql`.
- Xoá ảnh upload thử: `docker compose down -v` (xoá cả DB), hoặc `docker compose exec api sh -c 'rm -rf /data/uploads/plans'`.

## Kiến trúc

Clean Architecture gọn: mỗi vòng là một package, phụ thuộc chỉ đi vào trong.

```
cmd/api/main.go            Vòng 4  đọc config, mở DB, nối mọi thứ, chạy server
internal/domain/           Vòng 1  struct + quy tắc nghiệp vụ + lỗi có mã; chỉ import thư viện chuẩn
internal/usecase/          Vòng 2  việc app làm (auth.go, plan.go) + interface nó cần (ports.go)
internal/adapter/http/     Vòng 3  JSON ↔ use case, route, middleware JWT, đổi lỗi → HTTP
internal/adapter/postgres/ Vòng 3  hiện thực repository bằng pgx + SQL viết tay
internal/adapter/security/ Vòng 3  bcrypt, JWT
internal/adapter/storage/  Vòng 3  lưu file ảnh trên ổ đĩa (hiện thực usecase.FileStorage)
internal/config/                   biến môi trường
db/schema/                 SQL nhóm 1: bảng + ràng buộc + index (00_ … 05_)
db/seed/                   SQL nhóm 2: dữ liệu mẫu (00_ … 04_) + images/ ảnh mẫu
db/run.sh                  chạy schema/ rồi seed/ theo thứ tự tên file
```

Quy tắc:
- `domain` không import gì của dự án. `usecase` chỉ import `domain`. Adapter import `usecase` + `domain`. Chỉ `main.go` biết mọi thứ.
- Interface do bên dùng khai báo (`usecase/ports.go`), adapter hiện thực.
- Struct JSON chỉ nằm ở `adapter/http/dto.go`; domain không có tag JSON.
- File SQL phải chạy lại được nhiều lần (`IF NOT EXISTS`, seed có ID cố định + `ON CONFLICT DO NOTHING`).

Thêm tính năng mới (ví dụ tham gia): thêm `usecase/join_request.go` (+ interface trong `ports.go`), `adapter/postgres/join_request_repo.go`, `adapter/http/join_request_handler.go`, rồi nối trong `main.go` và `router.go`.
