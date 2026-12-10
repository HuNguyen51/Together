# Kết quả gọi API thật — Ảnh của plan (F-16)

Chạy ngày 09/12/2026, gọi bằng một script Python nhỏ (thư viện `requests`) lần lượt từng request.
**Khác các bước trước:** lần này không chạy trên Docker của máy Mac mà trên bản sao backend trong môi trường cloud của Claude:
PostgreSQL 16 thật, chạy `db/schema` + `db/seed` bằng chính `db/run.sh`, API Go build từ đúng code này, cổng 3999 (`localhost:3999`).
Vì vậy các URL ảnh trong kết quả có host `localhost:3999`; trên máy Hưng sẽ là `localhost:3000` hoặc IP LAN, tuỳ app gọi bằng địa chỉ nào (xem lần gọi 4).
Docker Compose (volume `uploads`, `db-init` chép ảnh mẫu, user 10001) **chưa chạy thử**, cần chạy `docker compose down -v && docker compose up -d --build` trên máy để xác nhận.

Token lấy bằng `POST /api/auth/login` với `an`, `binh` (mật khẩu `123456`), trong kết quả ghi là `<token của …>`.
Ảnh thử là ảnh một màu sinh bằng Pillow: JPEG 1600×1200 và PNG 800×600.

Test đơn vị: `go test ./...` → `ok` cho `domain` (nhận dạng JPEG/PNG/WebP), `usecase` (upload, giới hạn 10 ảnh, ảnh người khác, trùng, key lạ, thứ tự/thumbnail) và `adapter/storage` (ghi file an toàn, chặn `../`).

Các plan thử ("Thử ảnh plan: …") tạo trên DB của môi trường cloud, không có trên máy Hưng.

## Endpoint mới / thay đổi

| Method | Path | 🔒 | Thay đổi |
|---|---|---|---|
| POST | `/api/plan-images` | 🔒 | **Mới.** `multipart/form-data`, field `file`, ≤ 5 MB, JPEG/PNG/WebP (kiểm bằng nội dung file) → 201 `{ key, url }` |
| GET | `/uploads/{key}` | | **Mới.** Trả file ảnh, `Cache-Control: public, max-age=31536000, immutable`, không liệt kê thư mục |
| POST | `/api/plans` | 🔒 | Body thêm `imageKeys?: string[]` (≤ 10, key đầu là thumbnail) |
| GET | `/api/plans`, `/api/me/plans` | 🔒 | Mỗi plan thêm `thumbnailUrl: string \| null` |
| GET | `/api/plans/{id}` | 🔒 | Thêm `thumbnailUrl` và `images: [{ id, url }]` |

Mã lỗi mới: `413 FILE_TOO_LARGE`.

Thử thêm ngoài bảng: chạy lại API với `PUBLIC_BASE_URL=https://api.together.example/` thì `GET /api/plans/…05` trả `thumbnailUrl: "https://api.together.example/uploads/seed/food-1.jpg"` và 4 ảnh, tức biến này ghi đè cách lấy host theo request.

## Tóm tắt

| # | Request | Mong đợi | Thực tế |
|---|---|---|---|
| 1 | `GET /plans?limit=4` — Khám phá: plan có ảnh có thumbnailUrl, plan không ảnh là null (an) | 200 | ✅ 200 |
| 2 | `GET /plans/b0000000-0000-4000-8000-000000000001` — Chi tiết plan 3 ảnh (images theo thứ tự, images[0] = thumbnail) (binh) | 200 | ✅ 200 |
| 3 | `GET /plans/b0000000-0000-4000-8000-000000000002` — Chi tiết plan không có ảnh (images rỗng) (binh) | 200 | ✅ 200 |
| 4 | `GET /plans?limit=2&area=Qu%E1%BA%ADn%201` — Điện thoại gọi bằng IP LAN: link ảnh dùng đúng IP đó (an) | 200 | ✅ 200 |
| 5 | `GET /uploads/seed/coffee-1.jpg` — Tải ảnh mẫu (không cần token) | 200 | ✅ 200 |
| 6 | `POST /plan-images` — Upload ảnh khi chưa đăng nhập | 401 UNAUTHORIZED | ✅ 401 `UNAUTHORIZED` |
| 7 | `POST /plan-images` — Upload ảnh JPEG (an) | 201 | ✅ 201 |
| 8 | `POST /plan-images` — Upload ảnh PNG (an) | 201 | ✅ 201 |
| 9 | `POST /plan-images` — File không phải ảnh dù đặt tên .jpg (an) | 400 VALIDATION_ERROR | ✅ 400 `VALIDATION_ERROR` |
| 10 | `POST /plan-images` — Ảnh lớn hơn 5 MB (an) | 413 FILE_TOO_LARGE | ✅ 413 `FILE_TOO_LARGE` |
| 11 | `POST /plan-images` — Gửi JSON thay vì multipart (an) | 400 VALIDATION_ERROR | ✅ 400 `VALIDATION_ERROR` |
| 12 | `POST /plan-images` — Multipart thiếu field "file" (an) | 400 VALIDATION_ERROR | ✅ 400 `VALIDATION_ERROR` |
| 13 | `GET /uploads/plans/a0000000-0000-4000-8000-000000000001/d40ee5d2-d7de-4535-b7bb-30679c717051.jpg` — Tải ảnh vừa upload bằng url trả về | 200 | ✅ 200 |
| 14 | `POST /plan-images` — binh upload một ảnh (để thử dùng ảnh người khác) (binh) | 201 | ✅ 201 |
| 15 | `POST /plans` — Tạo plan 2 ảnh, ảnh PNG đặt lên đầu làm thumbnail (an) | 201 | ✅ 201 |
| 16 | `GET /plans/bc0cd62a-e4a7-4df7-8b03-4e0c193981d2` — Chi tiết plan vừa tạo: images đúng thứ tự gửi lên (an) | 200 | ✅ 200 |
| 17 | `POST /plans` — Tạo plan không có ảnh (không gửi imageKeys) (an) | 201 | ✅ 201 |
| 18 | `POST /plans` — Dùng ảnh do người khác upload (an) | 400 VALIDATION_ERROR | ✅ 400 `VALIDATION_ERROR` |
| 19 | `POST /plans` — Trùng key (an) | 400 VALIDATION_ERROR | ✅ 400 `VALIDATION_ERROR` |
| 20 | `POST /plans` — Key không tồn tại (an) | 400 VALIDATION_ERROR | ✅ 400 `VALIDATION_ERROR` |
| 21 | `POST /plans` — Key cố thoát khỏi thư mục ảnh (an) | 400 VALIDATION_ERROR | ✅ 400 `VALIDATION_ERROR` |
| 22 | `POST /plans` — 11 ảnh (đã upload đủ 11 ảnh trước đó) (an) | 400 VALIDATION_ERROR | ✅ 400 `VALIDATION_ERROR` |
| 23 | `POST /plans` — Đúng 10 ảnh (an) | 201 | ✅ 201 |
| 24 | `GET /me/plans` — Buổi của tôi: plan trong hosting có thumbnailUrl (an) | 200 | ✅ 200 |
| 25 | `GET /uploads/../go.mod` — Đường dẫn thoát thư mục | 404 | ✅ 404 `NOT_FOUND` |
| 26 | `GET /uploads/seed/` — Thư mục (không liệt kê) | 404 NOT_FOUND | ✅ 404 `NOT_FOUND` |
| 27 | `GET /uploads/seed/khong-co.jpg` — Ảnh không tồn tại | 404 NOT_FOUND | ✅ 404 `NOT_FOUND` |


## Chi tiết từng lần gọi

### 1. Khám phá: plan có ảnh có thumbnailUrl, plan không ảnh là null

Người gọi: `an`

```http
GET /api/plans?limit=4
Authorization: Bearer <token của an>
```

Phản hồi `200`:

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
      "thumbnailUrl": null,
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
      "thumbnailUrl": "http://localhost:3999/uploads/seed/walk-1.jpg",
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
      "thumbnailUrl": null,
      "host": {
        "id": "a0000000-0000-4000-8000-000000000004",
        "displayName": "Người dùng Demo",
        "avatarUrl": null
      }
    },
    "…"
  ],
  "nextCursor": "b0000000-0000-4000-8000-000000000015"
}
```

### 2. Chi tiết plan 3 ảnh (images theo thứ tự, images[0] = thumbnail)

Người gọi: `binh`

```http
GET /api/plans/b0000000-0000-4000-8000-000000000001
Authorization: Bearer <token của binh>
```

Phản hồi `200`:

```json
{
  "id": "b0000000-0000-4000-8000-000000000001",
  "kind": "SCHEDULED",
  "title": "Cà phê tối thứ 7",
  "category": "coffee",
  "area": "Quận 1",
  "address": "123 Lê Lợi, Q1",
  "startAt": "2026-12-11T13:00:00Z",
  "capacity": 3,
  "memberCount": 1,
  "status": "OPEN",
  "thumbnailUrl": "http://localhost:3999/uploads/seed/coffee-1.jpg",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  },
  "description": "Ngồi cà phê nói chuyện linh tinh, ai mới tới thành phố cũng được.",
  "images": [
    {
      "id": "e0000000-0000-4000-8000-000000000001",
      "url": "http://localhost:3999/uploads/seed/coffee-1.jpg"
    },
    {
      "id": "e0000000-0000-4000-8000-000000000002",
      "url": "http://localhost:3999/uploads/seed/coffee-2.jpg"
    },
    {
      "id": "e0000000-0000-4000-8000-000000000003",
      "url": "http://localhost:3999/uploads/seed/coffee-3.jpg"
    }
  ],
  "members": [
    {
      "id": "a0000000-0000-4000-8000-000000000002",
      "displayName": "Bình Trần",
      "avatarUrl": null
    }
  ],
  "myRole": "MEMBER",
  "myJoinRequestId": "c0000000-0000-4000-8000-000000000001",
  "pendingCount": 0
}
```

### 3. Chi tiết plan không có ảnh (images rỗng)

Người gọi: `binh`

```http
GET /api/plans/b0000000-0000-4000-8000-000000000002
Authorization: Bearer <token của binh>
```

Phản hồi `200`:

```json
{
  "id": "b0000000-0000-4000-8000-000000000002",
  "title": "Cuối tuần ai rảnh đi chơi không?",
  "thumbnailUrl": null,
  "images": [],
  "…": "…"
}
```

### 4. Điện thoại gọi bằng IP LAN: link ảnh dùng đúng IP đó

Người gọi: `an`

```http
GET /api/plans?limit=2&area=Qu%E1%BA%ADn%201
Authorization: Bearer <token của an>
Host: 192.168.1.107:3000
```

Phản hồi `200`:

```json
{
  "items": [
    {
      "id": "b0000000-0000-4000-8000-000000000004",
      "title": "Đi dạo phố đi bộ Nguyễn Huệ",
      "thumbnailUrl": "http://192.168.1.107:3000/uploads/seed/walk-1.jpg"
    },
    {
      "id": "b0000000-0000-4000-8000-000000000003",
      "title": "Xem phim tối thứ 6",
      "thumbnailUrl": null
    }
  ]
}
```

### 5. Tải ảnh mẫu (không cần token)

Không gửi token

```http
GET /uploads/seed/coffee-1.jpg
```

Phản hồi `200`:

```http
Content-Type: image/jpeg
Content-Length: 43164
Cache-Control: public, max-age=31536000, immutable

<43164 byte ảnh>
```

### 6. Upload ảnh khi chưa đăng nhập

Không gửi token

```http
POST /api/plan-images
Content-Type: multipart/form-data; boundary=…

--…
Content-Disposition: form-data; name="file"; filename="a.jpg"
Content-Type: image/jpeg

<30629 byte>
--…--
```

Phản hồi `401`:

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Unauthorized"
  }
}
```

### 7. Upload ảnh JPEG

Người gọi: `an`

```http
POST /api/plan-images
Authorization: Bearer <token của an>
Content-Type: multipart/form-data; boundary=…

--…
Content-Disposition: form-data; name="file"; filename="cafe.jpg"
Content-Type: image/jpeg

<30629 byte>
--…--
```

Phản hồi `201`:

```json
{
  "key": "plans/a0000000-0000-4000-8000-000000000001/d40ee5d2-d7de-4535-b7bb-30679c717051.jpg",
  "url": "http://localhost:3999/uploads/plans/a0000000-0000-4000-8000-000000000001/d40ee5d2-d7de-4535-b7bb-30679c717051.jpg"
}
```

### 8. Upload ảnh PNG

Người gọi: `an`

```http
POST /api/plan-images
Authorization: Bearer <token của an>
Content-Type: multipart/form-data; boundary=…

--…
Content-Disposition: form-data; name="file"; filename="view.png"
Content-Type: image/png

<2791 byte>
--…--
```

Phản hồi `201`:

```json
{
  "key": "plans/a0000000-0000-4000-8000-000000000001/1a4cce9d-b94f-49ce-bd12-ebb135324346.png",
  "url": "http://localhost:3999/uploads/plans/a0000000-0000-4000-8000-000000000001/1a4cce9d-b94f-49ce-bd12-ebb135324346.png"
}
```

### 9. File không phải ảnh dù đặt tên .jpg

Người gọi: `an`

```http
POST /api/plan-images
Authorization: Bearer <token của an>
Content-Type: multipart/form-data; boundary=…

--…
Content-Disposition: form-data; name="file"; filename="fake.jpg"
Content-Type: image/jpeg

<18 byte>
--…--
```

Phản hồi `400`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "file must be a JPEG, PNG or WebP image"
  }
}
```

### 10. Ảnh lớn hơn 5 MB

Người gọi: `an`

```http
POST /api/plan-images
Authorization: Bearer <token của an>
Content-Type: multipart/form-data; boundary=…

--…
Content-Disposition: form-data; name="file"; filename="big.jpg"
Content-Type: image/jpeg

<5242883 byte>
--…--
```

Phản hồi `413`:

```json
{
  "error": {
    "code": "FILE_TOO_LARGE",
    "message": "Image must be at most 5 MB"
  }
}
```

### 11. Gửi JSON thay vì multipart

Người gọi: `an`

```http
POST /api/plan-images
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "file": "abc"
}
```

Phản hồi `400`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "body must be multipart/form-data with a \"file\" field"
  }
}
```

### 12. Multipart thiếu field "file"

Người gọi: `an`

```http
POST /api/plan-images
Authorization: Bearer <token của an>
Content-Type: multipart/form-data; boundary=…

--…
Content-Disposition: form-data; name="photo"; filename="a.jpg"
Content-Type: image/jpeg

<30629 byte>
--…--
```

Phản hồi `400`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "missing \"file\" field"
  }
}
```

### 13. Tải ảnh vừa upload bằng url trả về

Không gửi token

```http
GET /uploads/plans/a0000000-0000-4000-8000-000000000001/d40ee5d2-d7de-4535-b7bb-30679c717051.jpg
```

Phản hồi `200`:

```http
Content-Type: image/jpeg
Content-Length: 30629
Cache-Control: public, max-age=31536000, immutable

<30629 byte ảnh>
```

### 14. binh upload một ảnh (để thử dùng ảnh người khác)

Người gọi: `binh`

```http
POST /api/plan-images
Authorization: Bearer <token của binh>
Content-Type: multipart/form-data; boundary=…

--…
Content-Disposition: form-data; name="file"; filename="b.jpg"
Content-Type: image/jpeg

<30629 byte>
--…--
```

Phản hồi `201`:

```json
{
  "key": "plans/a0000000-0000-4000-8000-000000000002/3c34a0e5-029b-4e7b-8deb-26cfb898f523.jpg",
  "url": "http://localhost:3999/uploads/plans/a0000000-0000-4000-8000-000000000002/3c34a0e5-029b-4e7b-8deb-26cfb898f523.jpg"
}
```

### 15. Tạo plan 2 ảnh, ảnh PNG đặt lên đầu làm thumbnail

Người gọi: `an`

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "kind": "OPEN",
  "title": "Thử ảnh plan: cà phê view đẹp",
  "description": "Quán có ban công nhìn ra sông.",
  "category": "coffee",
  "area": "Quận 1",
  "capacity": 3,
  "imageKeys": [
    "plans/a0000000-0000-4000-8000-000000000001/1a4cce9d-b94f-49ce-bd12-ebb135324346.png",
    "plans/a0000000-0000-4000-8000-000000000001/d40ee5d2-d7de-4535-b7bb-30679c717051.jpg"
  ]
}
```

Phản hồi `201`:

```json
{
  "id": "bc0cd62a-e4a7-4df7-8b03-4e0c193981d2",
  "kind": "OPEN",
  "title": "Thử ảnh plan: cà phê view đẹp",
  "category": "coffee",
  "area": "Quận 1",
  "address": null,
  "startAt": null,
  "capacity": 3,
  "memberCount": 0,
  "status": "OPEN",
  "thumbnailUrl": "http://localhost:3999/uploads/plans/a0000000-0000-4000-8000-000000000001/1a4cce9d-b94f-49ce-bd12-ebb135324346.png",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  }
}
```

### 16. Chi tiết plan vừa tạo: images đúng thứ tự gửi lên

Người gọi: `an`

```http
GET /api/plans/bc0cd62a-e4a7-4df7-8b03-4e0c193981d2
Authorization: Bearer <token của an>
```

Phản hồi `200`:

```json
{
  "id": "bc0cd62a-e4a7-4df7-8b03-4e0c193981d2",
  "title": "Thử ảnh plan: cà phê view đẹp",
  "thumbnailUrl": "http://localhost:3999/uploads/plans/a0000000-0000-4000-8000-000000000001/1a4cce9d-b94f-49ce-bd12-ebb135324346.png",
  "images": [
    {
      "id": "699691ad-b648-4b5b-a772-d38e2a2cdee4",
      "url": "http://localhost:3999/uploads/plans/a0000000-0000-4000-8000-000000000001/1a4cce9d-b94f-49ce-bd12-ebb135324346.png"
    },
    {
      "id": "fe7c378d-69b1-47ee-b575-260ad2893363",
      "url": "http://localhost:3999/uploads/plans/a0000000-0000-4000-8000-000000000001/d40ee5d2-d7de-4535-b7bb-30679c717051.jpg"
    }
  ],
  "myRole": "HOST"
}
```

### 17. Tạo plan không có ảnh (không gửi imageKeys)

Người gọi: `an`

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "kind": "OPEN",
  "title": "Thử ảnh plan: không ảnh",
  "description": "Quán có ban công nhìn ra sông.",
  "category": "coffee",
  "area": "Quận 1",
  "capacity": 3
}
```

Phản hồi `201`:

```json
{
  "id": "b14f0dee-82ba-4b54-9d55-42e4e89d99cc",
  "kind": "OPEN",
  "title": "Thử ảnh plan: không ảnh",
  "category": "coffee",
  "area": "Quận 1",
  "address": null,
  "startAt": null,
  "capacity": 3,
  "memberCount": 0,
  "status": "OPEN",
  "thumbnailUrl": null,
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  }
}
```

### 18. Dùng ảnh do người khác upload

Người gọi: `an`

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "kind": "OPEN",
  "title": "Thử ảnh plan: cà phê view đẹp",
  "description": "Quán có ban công nhìn ra sông.",
  "category": "coffee",
  "area": "Quận 1",
  "capacity": 3,
  "imageKeys": [
    "plans/a0000000-0000-4000-8000-000000000002/3c34a0e5-029b-4e7b-8deb-26cfb898f523.jpg"
  ]
}
```

Phản hồi `400`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "unknown image key: plans/a0000000-0000-4000-8000-000000000002/3c34a0e5-029b-4e7b-8deb-26cfb898f523.jpg"
  }
}
```

### 19. Trùng key

Người gọi: `an`

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "kind": "OPEN",
  "title": "Thử ảnh plan: cà phê view đẹp",
  "description": "Quán có ban công nhìn ra sông.",
  "category": "coffee",
  "area": "Quận 1",
  "capacity": 3,
  "imageKeys": [
    "plans/a0000000-0000-4000-8000-000000000001/d40ee5d2-d7de-4535-b7bb-30679c717051.jpg",
    "plans/a0000000-0000-4000-8000-000000000001/d40ee5d2-d7de-4535-b7bb-30679c717051.jpg"
  ]
}
```

Phản hồi `400`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "imageKeys must not contain duplicates"
  }
}
```

### 20. Key không tồn tại

Người gọi: `an`

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "kind": "OPEN",
  "title": "Thử ảnh plan: cà phê view đẹp",
  "description": "Quán có ban công nhìn ra sông.",
  "category": "coffee",
  "area": "Quận 1",
  "capacity": 3,
  "imageKeys": [
    "plans/a0000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000000.jpg"
  ]
}
```

Phản hồi `400`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "unknown image key: plans/a0000000-0000-4000-8000-000000000001/00000000-0000-4000-8000-000000000000.jpg"
  }
}
```

### 21. Key cố thoát khỏi thư mục ảnh

Người gọi: `an`

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "kind": "OPEN",
  "title": "Thử ảnh plan: cà phê view đẹp",
  "description": "Quán có ban công nhìn ra sông.",
  "category": "coffee",
  "area": "Quận 1",
  "capacity": 3,
  "imageKeys": [
    "../../etc/passwd"
  ]
}
```

Phản hồi `400`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "unknown image key: ../../etc/passwd"
  }
}
```

### 22. 11 ảnh (đã upload đủ 11 ảnh trước đó)

Người gọi: `an`

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "kind": "OPEN",
  "title": "Thử ảnh plan: cà phê view đẹp",
  "description": "Quán có ban công nhìn ra sông.",
  "category": "coffee",
  "area": "Quận 1",
  "capacity": 3,
  "imageKeys": [
    "<11 key hợp lệ của an>"
  ]
}
```

Phản hồi `400`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "a plan can have at most 10 images"
  }
}
```

### 23. Đúng 10 ảnh

Người gọi: `an`

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "kind": "OPEN",
  "title": "Thử ảnh plan: 10 ảnh",
  "description": "Quán có ban công nhìn ra sông.",
  "category": "coffee",
  "area": "Quận 1",
  "capacity": 3,
  "imageKeys": [
    "<10 key hợp lệ của an>"
  ]
}
```

Phản hồi `201`:

```json
{
  "id": "70133691-a1b5-4c53-b192-0c02f0197472",
  "title": "Thử ảnh plan: 10 ảnh",
  "thumbnailUrl": "http://localhost:3999/uploads/plans/a0000000-0000-4000-8000-000000000001/a21093c9-cd32-4081-b57a-e83514dd3fd9.jpg",
  "…": "…"
}
```

### 24. Buổi của tôi: plan trong hosting có thumbnailUrl

Người gọi: `an`

```http
GET /api/me/plans
Authorization: Bearer <token của an>
```

Phản hồi `200`:

```json
{
  "hosting": [
    {
      "title": "Nghe nhạc acoustic",
      "thumbnailUrl": "http://localhost:3999/uploads/seed/music-1.jpg"
    },
    {
      "title": "Cà phê tối thứ 7",
      "thumbnailUrl": "http://localhost:3999/uploads/seed/coffee-1.jpg"
    },
    {
      "title": "Thử ảnh plan: 10 ảnh",
      "thumbnailUrl": "http://localhost:3999/uploads/plans/a0000000-0000-4000-8000-000000000001/a21093c9-cd32-4081-b57a-e83514dd3fd9.jpg"
    },
    {
      "title": "Thử ảnh plan: không ảnh",
      "thumbnailUrl": null
    },
    {
      "title": "Thử ảnh plan: cà phê view đẹp",
      "thumbnailUrl": "http://localhost:3999/uploads/plans/a0000000-0000-4000-8000-000000000001/1a4cce9d-b94f-49ce-bd12-ebb135324346.png"
    },
    "…"
  ],
  "joined": "…",
  "pending": "…"
}
```

### 25. Đường dẫn thoát thư mục

Không gửi token

```http
GET /uploads/../go.mod
```

Phản hồi `404`:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Not found"
  }
}
```

### 26. Thư mục (không liệt kê)

Không gửi token

```http
GET /uploads/seed/
```

Phản hồi `404`:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Not found"
  }
}
```

### 27. Ảnh không tồn tại

Không gửi token

```http
GET /uploads/seed/khong-co.jpg
```

Phản hồi `404`:

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Not found"
  }
}
```
