# Kết quả gọi API thật — Bước 3 (Đăng & xem bài)

Chạy ngày 08/12/2026 trên backend Go đang chạy bằng `docker compose up -d --build` (cổng 3000), gọi bằng `curl`.
Token lấy bằng `POST /api/auth/login` với `an` và `binh` (mật khẩu `123456`), trong kết quả ghi là `<token của …>`.
Danh sách dài được rút gọn mỗi bài một dòng cho dễ đọc; API thật trả đầy đủ các trường như ở lần gọi số 2.

Hai bài thử do `an` tạo ("Cầu lông tối thứ 4", "Tối nay ai rảnh đi ăn kem không?") vẫn còn trong DB để thử trên app. Xoá bằng:
`docker compose exec db psql -U together -c "DELETE FROM plans WHERE title IN ('Cầu lông tối thứ 4','Tối nay ai rảnh đi ăn kem không?');"`

Test đơn vị: `go test ./...` → `ok together/internal/usecase` (thêm test cho `Create`: tạo thành công 2 loại, 10 trường hợp dữ liệu sai).

## Dữ liệu mock của mobile đã chuyển vào PostgreSQL

6 plan trong `mobile/src/services/mockData.ts` (p-1 … p-6) được thêm vào seed, giữ tiêu đề, danh mục, khu vực, địa chỉ, số chỗ, trạng thái và số thành viên:
6 chủ buổi thành user mới ở `db/seed/00_users.sql` (có `avatar_url` như mock), 6 plan ở cuối `db/seed/01_plans.sql`,
thành viên là `join_requests` APPROVED ở `db/seed/02_join_requests.sql`. Giờ hẹn đổi từ "vài giờ nữa" sang ngày mai trở đi để không bị qua giờ.
Sau đó mobile bỏ hẳn file mock. Kiểm tra lại: `GET /api/plans?limit=50` (đăng nhập `minhanh`) trả 19 bài, gồm đủ 6 bài này:

| Bài (từ mock) | Chủ buổi | Thành viên | Trạng thái |
|---|---|---|---|
| Cà phê cuối tuần ở Thảo Điền | Minh Anh | 2/4 | OPEN |
| Cuối tuần ai rảnh đi đâu đó không? | Gia Bảo | 0/2 | OPEN |
| Xem phim suất tối | Thuỳ Trang | 3/3 | FULL |
| Ăn lẩu hải sản | Quốc Huy | 3/6 | OPEN |
| Đi dạo phố đi bộ Nguyễn Huệ | Lan Chi | 1/5 | OPEN |
| Tìm người đá cầu sáng Chủ nhật | Đức Thịnh | 1/3 | OPEN |

DB đang chạy được cập nhật bằng `docker compose run --rm db-init` (các file seed dùng `ON CONFLICT DO NOTHING` nên chạy lại an toàn).

## Tóm tắt

| # | Request | Mong đợi | Thực tế |
|---|---|---|---|
| 1 | `GET /plans` — Danh sách khi chưa đăng nhập | 401 `UNAUTHORIZED` | ✅ 401 |
| 2 | `GET /plans?limit=3` — Danh sách trang 1 (binh, limit=3) | 200, 3 bài + `nextCursor` | ✅ 200 |
| 3 | `GET /plans?limit=3&cursor=…` — Danh sách trang 2 (cursor) | 200, 3 bài tiếp theo | ✅ 200 |
| 4 | `GET /plans?kind=OPEN&area=Quận 1` — Lọc loại OPEN ở Quận 1 | 200, chỉ bài OPEN ở Quận 1 | ✅ 200 |
| 5 | `GET /plans?category=karaoke` — Danh mục không tồn tại | 400 `VALIDATION_ERROR` | ✅ 400 |
| 6 | `GET /plans/b0000000-0000-4000-8000-000000000003` — Chi tiết bài mẫu "Xem phim tối thứ 6" (binh xem) | 200 + `members`, `myRole` | ✅ 200 |
| 7 | `POST /plans` — Tạo bài có lịch (an) | 201 + bài vừa tạo | ✅ 201 |
| 8 | `POST /plans` — Tạo bài tìm bạn (an) | 201, `address`/`startAt` là null | ✅ 201 |
| 9 | `POST /plans` — SCHEDULED thiếu address | 400 `VALIDATION_ERROR` | ✅ 400 |
| 10 | `POST /plans` — SCHEDULED có startAt đã qua | 400 `VALIDATION_ERROR` | ✅ 400 |
| 11 | `POST /plans` — startAt sai định dạng | 400 `VALIDATION_ERROR` | ✅ 400 |
| 12 | `POST /plans` — capacity = 21 | 400 `VALIDATION_ERROR` | ✅ 400 |
| 13 | `POST /plans` — Tiêu đề rỗng | 400 `VALIDATION_ERROR` | ✅ 400 |
| 14 | `POST /plans` — Tạo bài khi chưa đăng nhập | 401 `UNAUTHORIZED` | ✅ 401 |
| 15 | `GET /plans?limit=50` — binh thấy 2 bài của an trong Khám phá | 200, có 2 bài vừa tạo | ✅ 200 |
| 16 | `GET /plans/d4c09070-5bf2-48f1-88ef-c64e1fbd707c` — binh mở chi tiết bài vừa tạo | 200, `myRole` = NONE | ✅ 200 |
| 17 | `GET /plans/d4c09070-5bf2-48f1-88ef-c64e1fbd707c` — an mở chi tiết bài của mình | 200, `myRole` = HOST | ✅ 200 |
| 18 | `GET /plans/khong-phai-uuid` — Chi tiết với id không hợp lệ | 404 `NOT_FOUND` | ✅ 404 |

## Chi tiết từng lần gọi

### 1. Danh sách khi chưa đăng nhập

```http
GET /api/plans
```

Kết quả: **HTTP 401**

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Unauthorized"
  }
}
```

### 2. Danh sách trang 1 (binh, limit=3)

```http
GET /api/plans?limit=3
Authorization: Bearer <token của binh>
```

Kết quả: **HTTP 200**

```json
{
  "items": [
    {
      "id": "b0000000-0000-4000-8000-000000000002",
      "kind": "OPEN",
      "title": "Cuối tuần ai rảnh đi chơi không?",
      "category": "other",
      "area": "Quận 3",
      "address": null,
      "startAt": null,
      "capacity": 2,
      "memberCount": 0,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000002",
        "displayName": "Bình Trần",
        "avatarUrl": null
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000004",
      "kind": "OPEN",
      "title": "Đi dạo phố đi bộ Nguyễn Huệ",
      "category": "walk",
      "area": "Quận 1",
      "address": null,
      "startAt": null,
      "capacity": 4,
      "memberCount": 0,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000008",
      "kind": "OPEN",
      "title": "Tìm bạn chơi board game",
      "category": "game",
      "area": "Phú Nhuận",
      "address": null,
      "startAt": null,
      "capacity": 3,
      "memberCount": 0,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000004",
        "displayName": "Người dùng Demo",
        "avatarUrl": null
      }
    }
  ],
  "nextCursor": "b0000000-0000-4000-8000-000000000008"
}
```

### 3. Danh sách trang 2 (cursor)

```http
GET /api/plans?limit=3&cursor=b0000000-0000-4000-8000-000000000008
Authorization: Bearer <token của binh>
```

Kết quả: **HTTP 200** (rút gọn: mỗi bài một dòng `id · kind · title · area · status · memberCount/capacity`)

```json
{
  "items": [
    "b0000000… · OPEN · Học nhóm tiếng Anh · Gò Vấp · OPEN · 0/5",
    "b0000000… · OPEN · Đi Vũng Tàu cuối tháng · Quận 7 · OPEN · 0/3",
    "b0000000… · SCHEDULED · Xem phim tối thứ 6 · Quận 1 · FULL · 2/2"
  ],
  "nextCursor": "b0000000-0000-4000-8000-000000000003"
}
```

### 4. Lọc loại OPEN ở Quận 1

```http
GET /api/plans?kind=OPEN&area=Quận 1
Authorization: Bearer <token của binh>
```

Kết quả: **HTTP 200** (rút gọn: mỗi bài một dòng `id · kind · title · area · status · memberCount/capacity`)

```json
{
  "items": [
    "b0000000… · OPEN · Đi dạo phố đi bộ Nguyễn Huệ · Quận 1 · OPEN · 0/4"
  ],
  "nextCursor": null
}
```

### 5. Danh mục không tồn tại

```http
GET /api/plans?category=karaoke
Authorization: Bearer <token của binh>
```

Kết quả: **HTTP 400**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "unknown category"
  }
}
```

### 6. Chi tiết bài mẫu "Xem phim tối thứ 6" (binh xem)

```http
GET /api/plans/b0000000-0000-4000-8000-000000000003
Authorization: Bearer <token của binh>
```

Kết quả: **HTTP 200**

```json
{
  "id": "b0000000-0000-4000-8000-000000000003",
  "kind": "SCHEDULED",
  "title": "Xem phim tối thứ 6",
  "category": "movie",
  "area": "Quận 1",
  "address": "Vincom Đồng Khởi, 72 Lê Thánh Tôn, Q1",
  "startAt": "2026-12-09T13:00:00Z",
  "capacity": 2,
  "memberCount": 2,
  "status": "FULL",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000003",
    "displayName": "Chi Lê",
    "avatarUrl": null
  },
  "description": "Xem suất 20h, mua vé trước nên báo sớm nha.",
  "members": [
    {
      "id": "a0000000-0000-4000-8000-000000000001",
      "displayName": "An Nguyễn",
      "avatarUrl": null
    },
    {
      "id": "a0000000-0000-4000-8000-000000000004",
      "displayName": "Người dùng Demo",
      "avatarUrl": null
    }
  ],
  "myRole": "NONE",
  "myJoinRequestId": null
}
```

### 7. Tạo bài có lịch (an)

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{"kind": "SCHEDULED", "title": "Cầu lông tối thứ 4", "description": "Sân có sẵn, mang vợt theo nhé.", "category": "sport", "area": "Quận 10", "address": "Nhà thi đấu Phú Thọ, 1 Lữ Gia, Q11", "startAt": "2026-12-11T13:00:00Z", "capacity": 3}
```

Kết quả: **HTTP 201**

```json
{
  "id": "d4c09070-5bf2-48f1-88ef-c64e1fbd707c",
  "kind": "SCHEDULED",
  "title": "Cầu lông tối thứ 4",
  "category": "sport",
  "area": "Quận 10",
  "address": "Nhà thi đấu Phú Thọ, 1 Lữ Gia, Q11",
  "startAt": "2026-12-11T13:00:00Z",
  "capacity": 3,
  "memberCount": 0,
  "status": "OPEN",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  }
}
```

### 8. Tạo bài tìm bạn (an)

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{"kind": "OPEN", "title": "Tối nay ai rảnh đi ăn kem không?", "category": "food", "area": "Quận 3", "capacity": 2}
```

Kết quả: **HTTP 201**

```json
{
  "id": "7959bca1-e8c4-4ab7-bfa4-205093d858bc",
  "kind": "OPEN",
  "title": "Tối nay ai rảnh đi ăn kem không?",
  "category": "food",
  "area": "Quận 3",
  "address": null,
  "startAt": null,
  "capacity": 2,
  "memberCount": 0,
  "status": "OPEN",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  }
}
```

### 9. SCHEDULED thiếu address

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{"kind": "SCHEDULED", "title": "Cầu lông tối thứ 4", "description": "Sân có sẵn, mang vợt theo nhé.", "category": "sport", "area": "Quận 10", "startAt": "2026-12-11T13:00:00Z", "capacity": 3}
```

Kết quả: **HTTP 400**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "address is required for SCHEDULED plans"
  }
}
```

### 10. SCHEDULED có startAt đã qua

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{"kind": "SCHEDULED", "title": "Cầu lông tối thứ 4", "description": "Sân có sẵn, mang vợt theo nhé.", "category": "sport", "area": "Quận 10", "address": "Nhà thi đấu Phú Thọ, 1 Lữ Gia, Q11", "startAt": "2025-01-01T13:00:00Z", "capacity": 3}
```

Kết quả: **HTTP 400**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "startAt must be in the future"
  }
}
```

### 11. startAt sai định dạng

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{"kind": "SCHEDULED", "title": "Cầu lông tối thứ 4", "description": "Sân có sẵn, mang vợt theo nhé.", "category": "sport", "area": "Quận 10", "address": "Nhà thi đấu Phú Thọ, 1 Lữ Gia, Q11", "startAt": "thứ 7 tuần sau", "capacity": 3}
```

Kết quả: **HTTP 400**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "startAt must be an ISO 8601 time, e.g. 2026-12-12T13:00:00Z"
  }
}
```

### 12. capacity = 21

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{"kind": "OPEN", "title": "Tối nay ai rảnh đi ăn kem không?", "category": "food", "area": "Quận 3", "capacity": 21}
```

Kết quả: **HTTP 400**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "capacity must be 1-20"
  }
}
```

### 13. Tiêu đề rỗng

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{"kind": "OPEN", "title": "   ", "category": "food", "area": "Quận 3", "capacity": 2}
```

Kết quả: **HTTP 400**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "title must be 1-100 characters"
  }
}
```

### 14. Tạo bài khi chưa đăng nhập

```http
POST /api/plans
Content-Type: application/json

{"kind": "OPEN", "title": "Tối nay ai rảnh đi ăn kem không?", "category": "food", "area": "Quận 3", "capacity": 2}
```

Kết quả: **HTTP 401**

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Unauthorized"
  }
}
```

### 15. binh thấy 2 bài của an trong Khám phá

```http
GET /api/plans?limit=50
Authorization: Bearer <token của binh>
```

Kết quả: **HTTP 200** (rút gọn: mỗi bài một dòng `id · kind · title · area · status · memberCount/capacity`)

```json
{
  "items": [
    "b0000000… · OPEN · Cuối tuần ai rảnh đi chơi không? · Quận 3 · OPEN · 0/2",
    "b0000000… · OPEN · Đi dạo phố đi bộ Nguyễn Huệ · Quận 1 · OPEN · 0/4",
    "b0000000… · OPEN · Tìm bạn chơi board game · Phú Nhuận · OPEN · 0/3",
    "b0000000… · OPEN · Học nhóm tiếng Anh · Gò Vấp · OPEN · 0/5",
    "b0000000… · OPEN · Đi Vũng Tàu cuối tháng · Quận 7 · OPEN · 0/3",
    "7959bca1… · OPEN · Tối nay ai rảnh đi ăn kem không? · Quận 3 · OPEN · 0/2",
    "b0000000… · SCHEDULED · Xem phim tối thứ 6 · Quận 1 · FULL · 2/2",
    "b0000000… · SCHEDULED · Cà phê tối thứ 7 · Quận 1 · OPEN · 1/3",
    "b0000000… · SCHEDULED · Ăn ốc Vĩnh Khánh · Quận 4 · OPEN · 1/4",
    "d4c09070… · SCHEDULED · Cầu lông tối thứ 4 · Quận 10 · OPEN · 0/3",
    "b0000000… · SCHEDULED · Đá banh mini sáng Chủ nhật · Bình Thạnh · OPEN · 0/8",
    "b0000000… · SCHEDULED · Cà phê sách cuối tuần · Thủ Đức · OPEN · 0/2",
    "b0000000… · SCHEDULED · Nghe nhạc acoustic · Quận 3 · OPEN · 0/3"
  ],
  "nextCursor": null
}
```

### 16. binh mở chi tiết bài vừa tạo

```http
GET /api/plans/d4c09070-5bf2-48f1-88ef-c64e1fbd707c
Authorization: Bearer <token của binh>
```

Kết quả: **HTTP 200**

```json
{
  "id": "d4c09070-5bf2-48f1-88ef-c64e1fbd707c",
  "kind": "SCHEDULED",
  "title": "Cầu lông tối thứ 4",
  "category": "sport",
  "area": "Quận 10",
  "address": "Nhà thi đấu Phú Thọ, 1 Lữ Gia, Q11",
  "startAt": "2026-12-11T13:00:00Z",
  "capacity": 3,
  "memberCount": 0,
  "status": "OPEN",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  },
  "description": "Sân có sẵn, mang vợt theo nhé.",
  "members": [],
  "myRole": "NONE",
  "myJoinRequestId": null
}
```

### 17. an mở chi tiết bài của mình

```http
GET /api/plans/d4c09070-5bf2-48f1-88ef-c64e1fbd707c
Authorization: Bearer <token của an>
```

Kết quả: **HTTP 200**

```json
{
  "id": "d4c09070-5bf2-48f1-88ef-c64e1fbd707c",
  "kind": "SCHEDULED",
  "title": "Cầu lông tối thứ 4",
  "category": "sport",
  "area": "Quận 10",
  "address": "Nhà thi đấu Phú Thọ, 1 Lữ Gia, Q11",
  "startAt": "2026-12-11T13:00:00Z",
  "capacity": 3,
  "memberCount": 0,
  "status": "OPEN",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  },
  "description": "Sân có sẵn, mang vợt theo nhé.",
  "members": [],
  "myRole": "HOST",
  "myJoinRequestId": null
}
```

### 18. Chi tiết với id không hợp lệ

```http
GET /api/plans/khong-phai-uuid
Authorization: Bearer <token của binh>
```

Kết quả: **HTTP 404**

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Not found"
  }
}
```
