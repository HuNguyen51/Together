# Kết quả gọi API thật — Bước 4 (Tham gia)

Chạy ngày 08/12/2026 trên backend Go đang chạy bằng `docker compose up -d --build` (cổng 3000), gọi bằng `curl`
(một script nhỏ gọi `curl` lần lượt, riêng lần 31 gọi 2 `curl` song song).
Token lấy bằng `POST /api/auth/login` với `an`, `binh`, `chi`, `demo` (mật khẩu `123456`), trong kết quả ghi là `<token của …>`.
Id plan mẫu trong bảng tóm tắt được rút gọn: `…13` = `b0000000-0000-4000-8000-000000000013`.

Hai bài thử do `an` tạo ("Thử bước 4: đi ăn ốc" FULL 2/2 với binh + chi, "Thử bước 4: duyệt cùng lúc" FULL 1/1) vẫn còn trong DB để thử trên app. Xoá bằng:
`docker compose exec db psql -U together -c "DELETE FROM plans WHERE title LIKE 'Thử bước 4:%';"`

Test đơn vị: `go test ./...` → `ok together/internal/domain` (quy tắc duyệt / từ chối / gửi yêu cầu) và `ok together/internal/usecase` (JoinService, `pendingCount`).

## Endpoint mới

| Method | Path | Ai gọi | Trả về |
|---|---|---|---|
| POST | `/api/plans/{id}/join-requests` | người xem (không phải host) | 201 `{ id, status }`. Body `{ message? }` không bắt buộc, lời nhắn ≤ 300 ký tự |
| GET | `/api/plans/{id}/join-requests` | chỉ host | `{ items: [{ id, status, message, createdAt, user }] }`, chỉ yêu cầu `PENDING`, cũ nhất trước |
| POST | `/api/join-requests/{id}/approve` | chỉ host | `{ id, status, planId, planStatus, memberCount }` |
| POST | `/api/join-requests/{id}/decline` | chỉ host | như trên |
| GET | `/api/me/plans` | ai cũng được | `{ hosting, joined, pending }`, mỗi phần là mảng plan như ở danh sách, mới nhất trước |

`GET /api/plans/{id}` có thêm `pendingCount` (số yêu cầu đang chờ, chỉ khác 0 khi `myRole = HOST`) cho nút "Xem yêu cầu (n)".
Mã lỗi mới: `409 REQUEST_NOT_PENDING` khi duyệt/từ chối một yêu cầu đã xử lý.

Duyệt chạy đúng các bước ở docs/03: một transaction, `SELECT … FROM plans … FOR UPDATE`, đọc lại yêu cầu, đếm thành viên,
quyết định bằng `domain.DecideApprove`, cập nhật yêu cầu và đổi plan sang `FULL` khi người cuối được duyệt.
Partial unique index R-02 (`join_requests_one_active_idx`) đã có sẵn từ đầu trong `db/schema/03_join_requests.sql`; vi phạm được đổi thành `409 ALREADY_REQUESTED`.

## Tóm tắt

| # | Request | Mong đợi | Thực tế |
|---|---|---|---|
| 1 | `POST /plans` — an tạo bài thử 2 chỗ (an) | 201 | ✅ 201 |
| 2 | `POST /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests` — binh xin tham gia kèm lời nhắn (binh) | 201 | ✅ 201 |
| 3 | `POST /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests` — binh gửi lần 2 (R-02) (binh) | 409 `ALREADY_REQUESTED` | ✅ 409 |
| 4 | `POST /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests` — an tự xin vào bài của mình (R-01) (an) | 409 `CANNOT_JOIN_OWN_PLAN` | ✅ 409 |
| 5 | `GET /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b` — binh xem chi tiết: đang chờ duyệt (binh) | 200 | ✅ 200 |
| 6 | `POST /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests` — chi xin tham gia, không gửi body (chi) | 201 | ✅ 201 |
| 7 | `POST /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests` — demo xin tham gia (demo) | 201 | ✅ 201 |
| 8 | `GET /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b` — an xem chi tiết: pendingCount = 3 (an) | 200 | ✅ 200 |
| 9 | `GET /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests` — an xem danh sách yêu cầu (M-07) (an) | 200 | ✅ 200 |
| 10 | `GET /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests` — binh (không phải host) xem danh sách yêu cầu (binh) | 403 `FORBIDDEN` | ✅ 403 |
| 11 | `POST /join-requests/fa049200-ecd1-4bca-92f1-523024f07a39/approve` — binh tự duyệt yêu cầu của mình (binh) | 403 `FORBIDDEN` | ✅ 403 |
| 12 | `POST /join-requests/fa049200-ecd1-4bca-92f1-523024f07a39/approve` — an duyệt binh (an) | 200 | ✅ 200 |
| 13 | `POST /join-requests/fa049200-ecd1-4bca-92f1-523024f07a39/approve` — an duyệt binh lần nữa (an) | 409 `REQUEST_NOT_PENDING` | ✅ 409 |
| 14 | `GET /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b` — binh xem chi tiết: đã là thành viên (binh) | 200 | ✅ 200 |
| 15 | `POST /join-requests/fe170199-952a-4d26-8ccd-7e4e1e61d02c/approve` — an duyệt chi → đủ người, plan FULL (R-04) (an) | 200 | ✅ 200 |
| 16 | `POST /join-requests/025ffa95-a7a7-4bde-8c15-981d712f26f2/approve` — an duyệt demo khi đã đủ (R-03) (an) | 409 `PLAN_FULL` | ✅ 409 |
| 17 | `POST /join-requests/025ffa95-a7a7-4bde-8c15-981d712f26f2/decline` — an từ chối demo (an) | 200 | ✅ 200 |
| 18 | `GET /plans?limit=50&area=Qu%E1%BA%ADn%204` — Khám phá: bài hiện FULL 2/2 (demo) | 200 | ✅ 200 |
| 19 | `POST /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests` — Người mới xin vào bài đã đủ (demo) | 409 `PLAN_FULL` | ✅ 409 |
| 20 | `POST /plans/…13/join-requests` — Xin vào bài đã huỷ (R-07) (chi) | 409 `PLAN_CLOSED` | ✅ 409 |
| 21 | `POST /plans/…12/join-requests` — Xin vào bài đã qua giờ (R-06) (binh) | 409 `PLAN_CLOSED` | ✅ 409 |
| 22 | `POST /plans/…04/join-requests` — Lời nhắn dài 301 ký tự (demo) | 400 `VALIDATION_ERROR` | ✅ 400 |
| 23 | `POST /plans/b0000000-0000-4000-8000-999999999999/join-requests` — Plan không tồn tại (demo) | 404 `NOT_FOUND` | ✅ 404 |
| 24 | `POST /join-requests/c0000000-0000-4000-8000-999999999999/approve` — Duyệt yêu cầu không tồn tại (an) | 404 `NOT_FOUND` | ✅ 404 |
| 25 | `POST /plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests` — Gửi yêu cầu khi chưa đăng nhập (không token) | 401 `UNAUTHORIZED` | ✅ 401 |
| 26 | `GET /me/plans` — Buổi của tôi (binh) (binh) | 200 | ✅ 200 |
| 27 | `GET /me/plans` — Buổi của tôi (an): bài thử nằm trong hosting (an) | 200 | ✅ 200 |
| 28 | `POST /plans` — an tạo bài 1 chỗ để thử duyệt cùng lúc (an) | 201 | ✅ 201 |
| 29 | `POST /plans/be82ca2a-98c1-4800-9c7f-4600db8b533a/join-requests` — binh xin vào bài 1 chỗ (binh) | 201 | ✅ 201 |
| 30 | `POST /plans/be82ca2a-98c1-4800-9c7f-4600db8b533a/join-requests` — chi xin vào bài 1 chỗ (chi) | 201 | ✅ 201 |
| 31 | 2 × `POST /join-requests/…/approve` cùng lúc — bài 1 chỗ (an) | một 200, một 409 `PLAN_FULL` | ✅ 200 + 409 |
| 32 | `GET /plans/be82ca2a-98c1-4800-9c7f-4600db8b533a` — Chi tiết bài 1 chỗ sau khi duyệt cùng lúc (an) | 200 | ✅ 200 |

## Chi tiết từng lần gọi

### 1. an tạo bài thử 2 chỗ

Người gọi: `an`

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "kind": "OPEN",
  "title": "Thử bước 4: đi ăn ốc",
  "category": "food",
  "area": "Quận 4",
  "capacity": 2
}
```

Phản hồi `201`:

```json
{
  "id": "baa5dafb-3de1-4c9a-82fd-fe5c4195310b",
  "kind": "OPEN",
  "title": "Thử bước 4: đi ăn ốc",
  "category": "food",
  "area": "Quận 4",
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

### 2. binh xin tham gia kèm lời nhắn

Người gọi: `binh`

```http
POST /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests
Authorization: Bearer <token của binh>
Content-Type: application/json

{
  "message": "Cho mình đi với nhé!"
}
```

Phản hồi `201`:

```json
{
  "id": "fa049200-ecd1-4bca-92f1-523024f07a39",
  "status": "PENDING"
}
```

### 3. binh gửi lần 2 (R-02)

Người gọi: `binh`

```http
POST /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests
Authorization: Bearer <token của binh>
Content-Type: application/json

{}
```

Phản hồi `409`:

```json
{
  "error": {
    "code": "ALREADY_REQUESTED",
    "message": "You already have an active request for this plan"
  }
}
```

### 4. an tự xin vào bài của mình (R-01)

Người gọi: `an`

```http
POST /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests
Authorization: Bearer <token của an>
Content-Type: application/json

{}
```

Phản hồi `409`:

```json
{
  "error": {
    "code": "CANNOT_JOIN_OWN_PLAN",
    "message": "You cannot join your own plan"
  }
}
```

### 5. binh xem chi tiết: đang chờ duyệt

Người gọi: `binh`

```http
GET /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b
Authorization: Bearer <token của binh>
```

Phản hồi `200`:

```json
{
  "id": "baa5dafb-3de1-4c9a-82fd-fe5c4195310b",
  "kind": "OPEN",
  "title": "Thử bước 4: đi ăn ốc",
  "category": "food",
  "area": "Quận 4",
  "address": null,
  "startAt": null,
  "capacity": 2,
  "memberCount": 0,
  "status": "OPEN",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  },
  "description": null,
  "members": [],
  "myRole": "PENDING",
  "myJoinRequestId": "fa049200-ecd1-4bca-92f1-523024f07a39",
  "pendingCount": 0
}
```

### 6. chi xin tham gia, không gửi body

Người gọi: `chi`

```http
POST /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests
Authorization: Bearer <token của chi>
```

Phản hồi `201`:

```json
{
  "id": "fe170199-952a-4d26-8ccd-7e4e1e61d02c",
  "status": "PENDING"
}
```

### 7. demo xin tham gia

Người gọi: `demo`

```http
POST /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests
Authorization: Bearer <token của demo>
Content-Type: application/json

{
  "message": "Mình mang thêm bánh tráng"
}
```

Phản hồi `201`:

```json
{
  "id": "025ffa95-a7a7-4bde-8c15-981d712f26f2",
  "status": "PENDING"
}
```

### 8. an xem chi tiết: pendingCount = 3

Người gọi: `an`

```http
GET /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b
Authorization: Bearer <token của an>
```

Phản hồi `200`:

```json
{
  "id": "baa5dafb-3de1-4c9a-82fd-fe5c4195310b",
  "kind": "OPEN",
  "title": "Thử bước 4: đi ăn ốc",
  "category": "food",
  "area": "Quận 4",
  "address": null,
  "startAt": null,
  "capacity": 2,
  "memberCount": 0,
  "status": "OPEN",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  },
  "description": null,
  "members": [],
  "myRole": "HOST",
  "myJoinRequestId": null,
  "pendingCount": 3
}
```

### 9. an xem danh sách yêu cầu (M-07)

Người gọi: `an`

```http
GET /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests
Authorization: Bearer <token của an>
```

Phản hồi `200`:

```json
{
  "items": [
    {
      "id": "fa049200-ecd1-4bca-92f1-523024f07a39",
      "status": "PENDING",
      "message": "Cho mình đi với nhé!",
      "createdAt": "2026-12-08T14:03:30Z",
      "user": {
        "id": "a0000000-0000-4000-8000-000000000002",
        "displayName": "Bình Trần",
        "avatarUrl": null
      }
    },
    {
      "id": "fe170199-952a-4d26-8ccd-7e4e1e61d02c",
      "status": "PENDING",
      "message": null,
      "createdAt": "2026-12-08T14:03:30Z",
      "user": {
        "id": "a0000000-0000-4000-8000-000000000003",
        "displayName": "Chi Lê",
        "avatarUrl": null
      }
    },
    {
      "id": "025ffa95-a7a7-4bde-8c15-981d712f26f2",
      "status": "PENDING",
      "message": "Mình mang thêm bánh tráng",
      "createdAt": "2026-12-08T14:03:30Z",
      "user": {
        "id": "a0000000-0000-4000-8000-000000000004",
        "displayName": "Người dùng Demo",
        "avatarUrl": null
      }
    }
  ]
}
```

### 10. binh (không phải host) xem danh sách yêu cầu

Người gọi: `binh`

```http
GET /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests
Authorization: Bearer <token của binh>
```

Phản hồi `403`:

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Forbidden"
  }
}
```

### 11. binh tự duyệt yêu cầu của mình

Người gọi: `binh`

```http
POST /api/join-requests/fa049200-ecd1-4bca-92f1-523024f07a39/approve
Authorization: Bearer <token của binh>
```

Phản hồi `403`:

```json
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Forbidden"
  }
}
```

### 12. an duyệt binh

Người gọi: `an`

```http
POST /api/join-requests/fa049200-ecd1-4bca-92f1-523024f07a39/approve
Authorization: Bearer <token của an>
```

Phản hồi `200`:

```json
{
  "id": "fa049200-ecd1-4bca-92f1-523024f07a39",
  "status": "APPROVED",
  "planId": "baa5dafb-3de1-4c9a-82fd-fe5c4195310b",
  "planStatus": "OPEN",
  "memberCount": 1
}
```

### 13. an duyệt binh lần nữa

Người gọi: `an`

```http
POST /api/join-requests/fa049200-ecd1-4bca-92f1-523024f07a39/approve
Authorization: Bearer <token của an>
```

Phản hồi `409`:

```json
{
  "error": {
    "code": "REQUEST_NOT_PENDING",
    "message": "This request is no longer pending"
  }
}
```

### 14. binh xem chi tiết: đã là thành viên

Người gọi: `binh`

```http
GET /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b
Authorization: Bearer <token của binh>
```

Phản hồi `200`:

```json
{
  "id": "baa5dafb-3de1-4c9a-82fd-fe5c4195310b",
  "kind": "OPEN",
  "title": "Thử bước 4: đi ăn ốc",
  "category": "food",
  "area": "Quận 4",
  "address": null,
  "startAt": null,
  "capacity": 2,
  "memberCount": 1,
  "status": "OPEN",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  },
  "description": null,
  "members": [
    {
      "id": "a0000000-0000-4000-8000-000000000002",
      "displayName": "Bình Trần",
      "avatarUrl": null
    }
  ],
  "myRole": "MEMBER",
  "myJoinRequestId": "fa049200-ecd1-4bca-92f1-523024f07a39",
  "pendingCount": 0
}
```

### 15. an duyệt chi → đủ người, plan FULL (R-04)

Người gọi: `an`

```http
POST /api/join-requests/fe170199-952a-4d26-8ccd-7e4e1e61d02c/approve
Authorization: Bearer <token của an>
```

Phản hồi `200`:

```json
{
  "id": "fe170199-952a-4d26-8ccd-7e4e1e61d02c",
  "status": "APPROVED",
  "planId": "baa5dafb-3de1-4c9a-82fd-fe5c4195310b",
  "planStatus": "FULL",
  "memberCount": 2
}
```

### 16. an duyệt demo khi đã đủ (R-03)

Người gọi: `an`

```http
POST /api/join-requests/025ffa95-a7a7-4bde-8c15-981d712f26f2/approve
Authorization: Bearer <token của an>
```

Phản hồi `409`:

```json
{
  "error": {
    "code": "PLAN_FULL",
    "message": "This plan is full"
  }
}
```

### 17. an từ chối demo

Người gọi: `an`

```http
POST /api/join-requests/025ffa95-a7a7-4bde-8c15-981d712f26f2/decline
Authorization: Bearer <token của an>
```

Phản hồi `200`:

```json
{
  "id": "025ffa95-a7a7-4bde-8c15-981d712f26f2",
  "status": "DECLINED",
  "planId": "baa5dafb-3de1-4c9a-82fd-fe5c4195310b",
  "planStatus": "FULL",
  "memberCount": 2
}
```

### 18. Khám phá: bài hiện FULL 2/2

Người gọi: `demo`

```http
GET /api/plans?limit=50&area=Qu%E1%BA%ADn%204
Authorization: Bearer <token của demo>
```

Phản hồi `200`:

```json
{
  "items": [
    {
      "id": "baa5dafb-3de1-4c9a-82fd-fe5c4195310b",
      "kind": "OPEN",
      "title": "Thử bước 4: đi ăn ốc",
      "category": "food",
      "area": "Quận 4",
      "address": null,
      "startAt": null,
      "capacity": 2,
      "memberCount": 2,
      "status": "FULL",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000017",
      "kind": "SCHEDULED",
      "title": "Ăn lẩu hải sản",
      "category": "food",
      "area": "Quận 4",
      "address": "45 Vĩnh Khánh",
      "startAt": "2026-12-10T12:00:00Z",
      "capacity": 6,
      "memberCount": 3,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000008",
        "displayName": "Quốc Huy",
        "avatarUrl": "https://picsum.photos/seed/together-host-4/200/200"
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000005",
      "kind": "SCHEDULED",
      "title": "Ăn ốc Vĩnh Khánh",
      "category": "food",
      "area": "Quận 4",
      "address": "534 Vĩnh Khánh, Q4",
      "startAt": "2026-12-11T12:00:00Z",
      "capacity": 4,
      "memberCount": 1,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000004",
        "displayName": "Người dùng Demo",
        "avatarUrl": null
      }
    }
  ],
  "nextCursor": null
}
```

### 19. Người mới xin vào bài đã đủ

Người gọi: `demo`

```http
POST /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests
Authorization: Bearer <token của demo>
Content-Type: application/json

{}
```

Phản hồi `409`:

```json
{
  "error": {
    "code": "PLAN_FULL",
    "message": "This plan is full"
  }
}
```

### 20. Xin vào bài đã huỷ (R-07)

Người gọi: `chi`

```http
POST /api/plans/b0000000-0000-4000-8000-000000000013/join-requests
Authorization: Bearer <token của chi>
Content-Type: application/json

{}
```

Phản hồi `409`:

```json
{
  "error": {
    "code": "PLAN_CLOSED",
    "message": "This plan is cancelled or already started"
  }
}
```

### 21. Xin vào bài đã qua giờ (R-06)

Người gọi: `binh`

```http
POST /api/plans/b0000000-0000-4000-8000-000000000012/join-requests
Authorization: Bearer <token của binh>
Content-Type: application/json

{}
```

Phản hồi `409`:

```json
{
  "error": {
    "code": "PLAN_CLOSED",
    "message": "This plan is cancelled or already started"
  }
}
```

### 22. Lời nhắn dài 301 ký tự

Người gọi: `demo`

```http
POST /api/plans/b0000000-0000-4000-8000-000000000004/join-requests
Authorization: Bearer <token của demo>
Content-Type: application/json

{
  "message": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
}
```

Phản hồi `400`:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "message must be at most 300 characters"
  }
}
```

### 23. Plan không tồn tại

Người gọi: `demo`

```http
POST /api/plans/b0000000-0000-4000-8000-999999999999/join-requests
Authorization: Bearer <token của demo>
Content-Type: application/json

{}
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

### 24. Duyệt yêu cầu không tồn tại

Người gọi: `an`

```http
POST /api/join-requests/c0000000-0000-4000-8000-999999999999/approve
Authorization: Bearer <token của an>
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

### 25. Gửi yêu cầu khi chưa đăng nhập

Người gọi: `không token`

```http
POST /api/plans/baa5dafb-3de1-4c9a-82fd-fe5c4195310b/join-requests
Content-Type: application/json

{}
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

### 26. Buổi của tôi (binh)

Người gọi: `binh`

```http
GET /api/me/plans
Authorization: Bearer <token của binh>
```

Phản hồi `200`:

```json
{
  "hosting": [
    {
      "id": "b0000000-0000-4000-8000-000000000013",
      "kind": "SCHEDULED",
      "title": "Lẩu nướng tối Chủ nhật",
      "category": "food",
      "area": "Quận 5",
      "address": "200 Trần Hưng Đạo, Q5",
      "startAt": "2026-12-12T12:00:00Z",
      "capacity": 4,
      "memberCount": 0,
      "status": "CANCELLED",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000002",
        "displayName": "Bình Trần",
        "avatarUrl": null
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000006",
      "kind": "SCHEDULED",
      "title": "Đá banh mini sáng Chủ nhật",
      "category": "sport",
      "area": "Bình Thạnh",
      "address": "Sân bóng Thanh Đa, Bình Thạnh",
      "startAt": "2026-12-12T00:00:00Z",
      "capacity": 8,
      "memberCount": 0,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000002",
        "displayName": "Bình Trần",
        "avatarUrl": null
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000010",
      "kind": "OPEN",
      "title": "Học nhóm tiếng Anh",
      "category": "study",
      "area": "Gò Vấp",
      "address": null,
      "startAt": null,
      "capacity": 5,
      "memberCount": 0,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000002",
        "displayName": "Bình Trần",
        "avatarUrl": null
      }
    },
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
    }
  ],
  "joined": [
    {
      "id": "b0000000-0000-4000-8000-000000000005",
      "kind": "SCHEDULED",
      "title": "Ăn ốc Vĩnh Khánh",
      "category": "food",
      "area": "Quận 4",
      "address": "534 Vĩnh Khánh, Q4",
      "startAt": "2026-12-11T12:00:00Z",
      "capacity": 4,
      "memberCount": 1,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000004",
        "displayName": "Người dùng Demo",
        "avatarUrl": null
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000001",
      "kind": "SCHEDULED",
      "title": "Cà phê tối thứ 7",
      "category": "coffee",
      "area": "Quận 1",
      "address": "123 Lê Lợi, Q1",
      "startAt": "2026-12-10T13:00:00Z",
      "capacity": 3,
      "memberCount": 1,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000017",
      "kind": "SCHEDULED",
      "title": "Ăn lẩu hải sản",
      "category": "food",
      "area": "Quận 4",
      "address": "45 Vĩnh Khánh",
      "startAt": "2026-12-10T12:00:00Z",
      "capacity": 6,
      "memberCount": 3,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000008",
        "displayName": "Quốc Huy",
        "avatarUrl": "https://picsum.photos/seed/together-host-4/200/200"
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000014",
      "kind": "SCHEDULED",
      "title": "Cà phê cuối tuần ở Thảo Điền",
      "category": "coffee",
      "area": "Thủ Đức",
      "address": "12 Ngô Quang Huy, Thảo Điền",
      "startAt": "2026-12-09T03:00:00Z",
      "capacity": 4,
      "memberCount": 2,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000005",
        "displayName": "Minh Anh",
        "avatarUrl": "https://picsum.photos/seed/together-host-1/200/200"
      }
    },
    {
      "id": "baa5dafb-3de1-4c9a-82fd-fe5c4195310b",
      "kind": "OPEN",
      "title": "Thử bước 4: đi ăn ốc",
      "category": "food",
      "area": "Quận 4",
      "address": null,
      "startAt": null,
      "capacity": 2,
      "memberCount": 2,
      "status": "FULL",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000019",
      "kind": "OPEN",
      "title": "Tìm người đá cầu sáng Chủ nhật",
      "category": "sport",
      "area": "Bình Thạnh",
      "address": null,
      "startAt": null,
      "capacity": 3,
      "memberCount": 1,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000010",
        "displayName": "Đức Thịnh",
        "avatarUrl": "https://picsum.photos/seed/together-host-6/200/200"
      }
    }
  ],
  "pending": []
}
```

### 27. Buổi của tôi (an): bài thử nằm trong hosting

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
      "id": "b0000000-0000-4000-8000-000000000009",
      "kind": "SCHEDULED",
      "title": "Nghe nhạc acoustic",
      "category": "music",
      "area": "Quận 3",
      "address": "6E1 Ngô Thời Nhiệm, Q3",
      "startAt": "2026-12-14T13:00:00Z",
      "capacity": 3,
      "memberCount": 0,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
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
    },
    {
      "id": "b0000000-0000-4000-8000-000000000001",
      "kind": "SCHEDULED",
      "title": "Cà phê tối thứ 7",
      "category": "coffee",
      "area": "Quận 1",
      "address": "123 Lê Lợi, Q1",
      "startAt": "2026-12-10T13:00:00Z",
      "capacity": 3,
      "memberCount": 1,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
    {
      "id": "baa5dafb-3de1-4c9a-82fd-fe5c4195310b",
      "kind": "OPEN",
      "title": "Thử bước 4: đi ăn ốc",
      "category": "food",
      "area": "Quận 4",
      "address": null,
      "startAt": null,
      "capacity": 2,
      "memberCount": 2,
      "status": "FULL",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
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
      "id": "b0000000-0000-4000-8000-000000000012",
      "kind": "SCHEDULED",
      "title": "Trà sữa chiều qua",
      "category": "drink",
      "area": "Quận 1",
      "address": "45 Nguyễn Huệ, Q1",
      "startAt": "2026-12-07T07:18:28Z",
      "capacity": 2,
      "memberCount": 0,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    }
  ],
  "joined": [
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
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000016",
      "kind": "SCHEDULED",
      "title": "Xem phim suất tối",
      "category": "movie",
      "area": "Quận 1",
      "address": "CGV Vincom Đồng Khởi",
      "startAt": "2026-12-09T13:00:00Z",
      "capacity": 3,
      "memberCount": 3,
      "status": "FULL",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000007",
        "displayName": "Thuỳ Trang",
        "avatarUrl": "https://picsum.photos/seed/together-host-3/200/200"
      }
    },
    {
      "id": "b0000000-0000-4000-8000-000000000014",
      "kind": "SCHEDULED",
      "title": "Cà phê cuối tuần ở Thảo Điền",
      "category": "coffee",
      "area": "Thủ Đức",
      "address": "12 Ngô Quang Huy, Thảo Điền",
      "startAt": "2026-12-09T03:00:00Z",
      "capacity": 4,
      "memberCount": 2,
      "status": "OPEN",
      "host": {
        "id": "a0000000-0000-4000-8000-000000000005",
        "displayName": "Minh Anh",
        "avatarUrl": "https://picsum.photos/seed/together-host-1/200/200"
      }
    }
  ],
  "pending": [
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
    }
  ]
}
```

### 28. an tạo bài 1 chỗ để thử duyệt cùng lúc

Người gọi: `an`

```http
POST /api/plans
Authorization: Bearer <token của an>
Content-Type: application/json

{
  "kind": "OPEN",
  "title": "Thử bước 4: duyệt cùng lúc",
  "category": "game",
  "area": "Quận 4",
  "capacity": 1
}
```

Phản hồi `201`:

```json
{
  "id": "be82ca2a-98c1-4800-9c7f-4600db8b533a",
  "kind": "OPEN",
  "title": "Thử bước 4: duyệt cùng lúc",
  "category": "game",
  "area": "Quận 4",
  "address": null,
  "startAt": null,
  "capacity": 1,
  "memberCount": 0,
  "status": "OPEN",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  }
}
```

### 29. binh xin vào bài 1 chỗ

Người gọi: `binh`

```http
POST /api/plans/be82ca2a-98c1-4800-9c7f-4600db8b533a/join-requests
Authorization: Bearer <token của binh>
Content-Type: application/json

{}
```

Phản hồi `201`:

```json
{
  "id": "4b82ada0-1eee-4195-874b-ebc0e3340361",
  "status": "PENDING"
}
```

### 30. chi xin vào bài 1 chỗ

Người gọi: `chi`

```http
POST /api/plans/be82ca2a-98c1-4800-9c7f-4600db8b533a/join-requests
Authorization: Bearer <token của chi>
Content-Type: application/json

{}
```

Phản hồi `201`:

```json
{
  "id": "c801f5d8-843f-4f8e-b457-10cb3629a4fd",
  "status": "PENDING"
}
```

### 31. Duyệt 2 yêu cầu cùng lúc trên bài 1 chỗ

Hai `curl` chạy song song. Nhờ `SELECT … FOR UPDATE` trên dòng plan, chỉ một yêu cầu được duyệt:

```json
[
  {
    "status": 200,
    "body": {
      "id": "4b82ada0-1eee-4195-874b-ebc0e3340361",
      "status": "APPROVED",
      "planId": "be82ca2a-98c1-4800-9c7f-4600db8b533a",
      "planStatus": "FULL",
      "memberCount": 1
    }
  },
  {
    "status": 409,
    "body": {
      "error": {
        "code": "PLAN_FULL",
        "message": "This plan is full"
      }
    }
  }
]
```

### 32. Chi tiết bài 1 chỗ sau khi duyệt cùng lúc

Người gọi: `an`

```http
GET /api/plans/be82ca2a-98c1-4800-9c7f-4600db8b533a
Authorization: Bearer <token của an>
```

Phản hồi `200`:

```json
{
  "id": "be82ca2a-98c1-4800-9c7f-4600db8b533a",
  "kind": "OPEN",
  "title": "Thử bước 4: duyệt cùng lúc",
  "category": "game",
  "area": "Quận 4",
  "address": null,
  "startAt": null,
  "capacity": 1,
  "memberCount": 1,
  "status": "FULL",
  "host": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  },
  "description": null,
  "members": [
    {
      "id": "a0000000-0000-4000-8000-000000000002",
      "displayName": "Bình Trần",
      "avatarUrl": null
    }
  ],
  "myRole": "HOST",
  "myJoinRequestId": null,
  "pendingCount": 1
}
```
