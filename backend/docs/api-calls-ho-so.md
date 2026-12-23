# Kết quả gọi API thật — Trang Hồ sơ (M-09)

Chạy ngày 09/12/2026 bằng một script Python nhỏ (`urllib`).
**Môi trường:** máy làm việc của Claude (không phải máy Mac), cùng code `backend/` này, PostgreSQL **16** thay vì `postgres:17-alpine`.
Schema + seed chạy đúng thứ tự như `db/run.sh`. Nên chạy lại trên máy bằng `docker compose up -d --build` để chắc chắn.

## Kết luận

Backend **đã có đủ API** cho trang Hồ sơ, không phải thêm endpoint hay trường mới:

| Dữ liệu trên màn | Lấy từ |
|---|---|
| Avatar, tên hiển thị, `@username`, giới thiệu (bio) | `GET /api/me` |
| Số buổi **đã tạo** / **đã tham gia** / **đang chờ** | Độ dài 3 mảng `hosting`, `joined`, `pending` của `GET /api/me/plans` (app đã dùng ở tab Buổi của tôi, nên dùng chung cache) |
| Ảnh cá nhân | Chưa có trong demo → app hiện "Chưa thêm ảnh" |
| Sửa hồ sơ | Lúc chạy file này chưa có. Đã làm ngày 23/12/2026: [api-calls-sua-ho-so.md](api-calls-sua-ho-so.md) |

`hosting` gồm mọi buổi đã tạo (kể cả đã huỷ / đã qua), `joined` gồm mọi buổi được duyệt, nên số đếm đúng nghĩa "từ trước tới giờ".

## Tóm tắt (8/8 đạt)

| # | Request | Tài khoản | Mong đợi | Thực tế |
|---|---|---|---|---|
| 1 | `GET /me` | an | 200, có `bio`, `avatarUrl: null` | ✅ 200 |
| 2 | `GET /me/plans` | an | 200 | ✅ 200 — hosting 4 · joined 3 · pending 1 |
| 3 | `GET /me` | demo | 200, `bio: null`, `avatarUrl: null` | ✅ 200 |
| 4 | `GET /me/plans` | demo | 200 | ✅ 200 — hosting 2 · joined 3 · pending 1 |
| 5 | `GET /me` | minhanh | 200, có `avatarUrl` | ✅ 200 |
| 6 | `GET /me/plans` | minhanh | 200 | ✅ 200 — hosting 1 · joined 0 · pending 0 |
| 7 | `GET /me` không có token | — | 401 `UNAUTHORIZED` | ✅ 401 |
| 8 | `GET /me` token sai (`abc`) | — | 401 `UNAUTHORIZED` | ✅ 401 |

## Response thật

```json
// 1. GET /api/me (an)
{ "id": "a0000000-0000-4000-8000-000000000001", "username": "an", "displayName": "An Nguyễn",
  "bio": "Mê cà phê và đi bộ buổi tối.", "avatarUrl": null }

// 3. GET /api/me (demo)
{ "id": "a0000000-0000-4000-8000-000000000004", "username": "demo", "displayName": "Người dùng Demo",
  "bio": null, "avatarUrl": null }

// 5. GET /api/me (minhanh)
{ "id": "a0000000-0000-4000-8000-000000000005", "username": "minhanh", "displayName": "Minh Anh",
  "bio": null, "avatarUrl": "https://picsum.photos/seed/together-host-1/200/200" }

// 7, 8. Không có token / token sai
{ "error": { "code": "UNAUTHORIZED", "message": "Unauthorized" } }
```
