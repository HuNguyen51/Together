# Kết quả gọi API thật — Sửa hồ sơ (F-04)

Chạy ngày 23/12/2026 bằng một script Python nhỏ (`urllib`) trên một stack Docker riêng build từ code này
(`API_PORT=3100 DB_PORT=5433 docker compose -p together-test up -d --build`), dữ liệu seed gốc.
Hợp đồng: [docs/03 — Sửa hồ sơ](../../docs/03-api.md#sửa-hồ-sơ--patch-apime--f-04).

## Tóm tắt (27/27 đạt)

"Đạt" gồm cả mã HTTP lẫn nội dung response đúng như cột Việc mô tả.

| # | Việc | Ai gọi | Mong đợi | Thực tế |
|---|---|---|---|---|
| 1 | Chỉ sửa tên (có khoảng trắng thừa) → tên được cắt, bio giữ nguyên | an | 200 | ✅ 200  |
| 2 | Chỉ sửa giới thiệu → tên giữ nguyên | an | 200 | ✅ 200  |
| 3 | `bio: ""` → xoá, trả `null` | an | 200 | ✅ 200  |
| 4 | Body `{}` → không đổi gì | an | 200 | ✅ 200  |
| 5 | Mọi trường `null` → không đổi gì | an | 200 | ✅ 200  |
| 6 | Gửi `username` → bị bỏ qua | an | 200 | ✅ 200  |
| 7 | Upload ảnh (`POST /plan-images`) | an | 201 | ✅ 201  |
| 8 | Đặt ảnh đại diện bằng `avatarKey` | an | 200 | ✅ 200  |
| 9 | Tải ảnh từ `avatarUrl` | — | 200 | ✅ 200  |
| 10 | `GET /me` trả hồ sơ mới | an | 200 | ✅ 200  |
| 11 | `GET /me/plans`: `host` có tên và ảnh mới | an | 200 | ✅ 200  |
| 12 | `GET /plans/:id` người khác xem thấy ảnh mới của host | binh | 200 | ✅ 200  |
| 13 | Tin nhắn: `sender.avatarUrl` là URL đầy đủ | an | 201 | ✅ 201  |
| 14 | Đọc chat: `sender.avatarUrl` là URL đầy đủ | an | 200 | ✅ 200  |
| 15 | Tài khoản mẫu có `avatar_url` là link ngoài: giữ nguyên | minhanh | 200 | ✅ 200  |
| 16 | Dùng key ảnh do người khác upload | binh | 400 VALIDATION_ERROR | ✅ 400 VALIDATION_ERROR |
| 17 | `avatarKey` là một URL bất kỳ | an | 400 VALIDATION_ERROR | ✅ 400 VALIDATION_ERROR |
| 18 | Key đúng dạng nhưng không có file | an | 400 VALIDATION_ERROR | ✅ 400 VALIDATION_ERROR |
| 19 | Tên chỉ có khoảng trắng | an | 400 VALIDATION_ERROR | ✅ 400 VALIDATION_ERROR |
| 20 | Tên 51 ký tự | an | 400 VALIDATION_ERROR | ✅ 400 VALIDATION_ERROR |
| 21 | Giới thiệu 301 ký tự | an | 400 VALIDATION_ERROR | ✅ 400 VALIDATION_ERROR |
| 22 | Một trường đúng, một trường sai → không lưu trường nào | an | 400 VALIDATION_ERROR | ✅ 400 VALIDATION_ERROR |
| 23 | Đúng giới hạn 50 / 300 ký tự có dấu | an | 200 | ✅ 200  |
| 24 | JSON hỏng | an | 400 VALIDATION_ERROR | ✅ 400 VALIDATION_ERROR |
| 25 | Không có token | — | 401 UNAUTHORIZED | ✅ 401 UNAUTHORIZED |
| 26 | `avatarKey: ""` → xoá ảnh, trả `null` | an | 200 | ✅ 200  |
| 27 | Trả lại dữ liệu mẫu | an | 200 | ✅ 200  |

## Response mẫu

```json
// PATCH /api/me  { "avatarKey": "plans/a0000000-0000-4000-8000-000000000001/e9662b06-e1f7-46dd-8aba-39b3145e1e77.jpg" }
{
  "id": "a0000000-0000-4000-8000-000000000001",
  "username": "an",
  "displayName": "An Nguyễn B",
  "bio": null,
  "avatarUrl": "http://localhost:3100/uploads/plans/a0000000-0000-4000-8000-000000000001/e9662b06-e1f7-46dd-8aba-39b3145e1e77.jpg"
}
```
