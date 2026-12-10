# Kết quả gọi API thật — Bước 5 (Chat)

Chạy ngày 09/12/2026, gọi bằng một script Python nhỏ (`urllib`) lần lượt từng request.
**Môi trường:** máy làm việc của Claude (không phải máy Mac), cùng code `backend/` này, Go 1.26, nhưng PostgreSQL **16** cài sẵn
thay vì `postgres:17-alpine` của `docker-compose.yml`. Schema + seed chạy đúng thứ tự như `db/run.sh`. SQL dùng ở bước này không có gì riêng của bản 17.
Nên chạy lại trên máy bằng `docker compose up -d --build api` để chắc chắn.

Token lấy bằng `POST /api/auth/login` với `an`, `binh`, `chi`, `demo` (mật khẩu `123456`).
Id plan mẫu rút gọn: `…01` = `b0000000-0000-4000-8000-000000000001`.
Dữ liệu seed liên quan: plan 1 (host `an`, thành viên `binh`, `chi` đang chờ), plan 3 (host `chi`, thành viên `an` + `demo`), plan 13 (host `binh`, đã huỷ).

Test đơn vị: `go test ./...` → `ok together/internal/domain` (R-05, R-07, độ dài tin) và `ok together/internal/usecase` (MessageService). `go vet ./...` sạch.

## Endpoint mới

| Method | Path | Ai gọi | Trả về |
|---|---|---|---|
| GET | `/api/plans/{id}/messages?after=<ISO time>` | host + thành viên `APPROVED` | `{ items: [{ id, body, createdAt, sender }] }`, cũ → mới, tối đa 100 |
| POST | `/api/plans/{id}/messages` | host + thành viên `APPROVED`, plan chưa huỷ | 201 tin vừa gửi (cùng dạng một phần tử của `items`) |

Ghi chú quan trọng cho app:
- `createdAt` luôn là UTC với **đúng 6 chữ số micro giây** (`2026-12-08T17:48:30.329190Z`, giữ cả số 0 ở cuối). Gửi lại **đúng chuỗi này** làm `after`; độ dài cố định nên app so sánh chuỗi là đúng thứ tự thời gian.
- Không có `after` → 100 tin **mới nhất**. Có `after` → tối đa 100 tin **đầu tiên** mới hơn mốc đó.
- `after` phải được `encodeURIComponent` (dấu `+` của múi giờ sẽ thành khoảng trắng nếu không mã hoá).
- Đọc vẫn được khi plan đã huỷ; chỉ gửi bị chặn (`409 PLAN_CLOSED`). Plan đã qua giờ vẫn chat bình thường.

## Tóm tắt (25/25 đạt)

| # | Request | Mong đợi | Thực tế |
|---|---|---|---|
| 1 | `GET /plans/…01/messages` — binh (thành viên) mở chat plan 1 lần đầu, không `after` (binh) | 200 | ✅ 200 |
| 2 | `GET /plans/…01/messages` — an (host) mở chat plan 1 (an) | 200 | ✅ 200 |
| 3 | `GET /plans/…01/messages?after=2026-12-08T17%3A48%3A30.329190Z` — Polling ngay sau đó với `after` = createdAt tin cuối: chưa có gì mới (an) | 200 | ✅ 200 |
| 4 | `POST /plans/…01/messages` — binh gửi tin (có khoảng trắng hai đầu, server cắt bỏ) (binh) | 201 | ✅ 201 |
| 5 | `POST /plans/…01/messages` — an (host) trả lời (an) | 201 | ✅ 201 |
| 6 | `GET /plans/…01/messages?after=2026-12-08T17%3A48%3A30.329190Z` — binh polling với `after` = tin cuối cũ: nhận đúng 2 tin mới, cũ → mới (binh) | 200 | ✅ 200 |
| 7 | `GET /plans/…01/messages?after=2026-12-09T08%3A48%3A32.643071Z` — an polling với `after` = createdAt tin của chính an: rỗng (không lặp) (an) | 200 | ✅ 200 |
| 8 | `GET /plans/…01/messages` — chi đang chờ duyệt plan 1 đọc chat (R-05) (chi) | 403 `FORBIDDEN` | ✅ 403 |
| 9 | `POST /plans/…01/messages` — chi đang chờ duyệt gửi tin (R-05) (chi) | 403 `FORBIDDEN` | ✅ 403 |
| 10 | `GET /plans/…01/messages` — demo (người ngoài) đọc chat plan 1 (demo) | 403 `FORBIDDEN` | ✅ 403 |
| 11 | `GET /plans/…03/messages` — an là thành viên plan 3 (host chi) đọc chat (an) | 200 | ✅ 200 |
| 12 | `POST /plans/…13/messages` — binh (host) gửi tin vào plan đã huỷ (R-07) (binh) | 409 `PLAN_CLOSED` | ✅ 409 |
| 13 | `GET /plans/…13/messages` — binh (host) vẫn đọc được chat plan đã huỷ (binh) | 200 | ✅ 200 |
| 14 | `POST /plans/…01/messages` — Tin rỗng (chỉ khoảng trắng) (an) | 400 `VALIDATION_ERROR` | ✅ 400 |
| 15 | `POST /plans/…01/messages` — Thiếu trường `body` (an) | 400 `VALIDATION_ERROR` | ✅ 400 |
| 16 | `POST /plans/…01/messages` — Tin dài 2001 ký tự (an) | 400 `VALIDATION_ERROR` | ✅ 400 |
| 17 | `POST /plans/…01/messages` — Tin dài đúng 2000 ký tự tiếng Việt có dấu (an) | 201 | ✅ 201 |
| 18 | `POST /plans/…01/messages` — Body không phải JSON (an) | 400 `VALIDATION_ERROR` | ✅ 400 |
| 19 | `GET /plans/…01/messages?after=hom-qua` — `after` sai định dạng (an) | 400 `VALIDATION_ERROR` | ✅ 400 |
| 20 | `GET /plans/…01/messages?after=2020-01-01T00:00:00%2B07:00` — `after` dạng có múi giờ +07:00 (an) | 200 | ✅ 200 |
| 21 | `GET /plans/b0000000-0000-4000-8000-999999999999/messages` — Plan không tồn tại (an) | 404 `NOT_FOUND` | ✅ 404 |
| 22 | `POST /plans/abc/messages` — Id plan sai định dạng (an) | 404 `NOT_FOUND` | ✅ 404 |
| 23 | `GET /plans/…01/messages` — Không gửi token (không token) | 401 `UNAUTHORIZED` | ✅ 401 |
| 24 | `GET /plans/b0000000-0000-4000-8000-000000000004/messages` — Plan 4 có 120 tin: mở lần đầu nhận 100 tin MỚI NHẤT (tin 21 → 120) (an) | 200 | ✅ 200 |
| 25 | `GET /plans/b0000000-0000-4000-8000-000000000004/messages?after=2020-01-01T00:00:00Z` — Plan 4: `after` rất cũ → 100 tin CŨ NHẤT sau mốc (tin 1 → 100), app gọi tiếp để bắt kịp (an) | 200 | ✅ 200 |

Các lần 16, 17, 24, 25 không ghi chi tiết bên dưới vì body / kết quả quá dài (2000 ký tự, 100 tin). Lần 24–25 gửi trước 120 tin "tin 1" … "tin 120" vào plan 4 bằng tài khoản `an`.

## Chi tiết

### 1. binh (thành viên) mở chat plan 1 lần đầu, không `after`
Người gọi: `binh`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000001/messages
```
```json
// 200
{
  "items": [
    {
      "id": "d0000000-0000-4000-8000-000000000001",
      "body": "Chào Bình, tối thứ 7 gặp ở quán nhé!",
      "createdAt": "2026-12-08T16:48:30.329190Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
    {
      "id": "d0000000-0000-4000-8000-000000000002",
      "body": "Ok, mình tới tầm 19h45.",
      "createdAt": "2026-12-08T17:48:30.329190Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000002",
        "displayName": "Bình Trần",
        "avatarUrl": null
      }
    }
  ]
}
```

### 2. an (host) mở chat plan 1
Người gọi: `an`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000001/messages
```
```json
// 200
{
  "items": [
    {
      "id": "d0000000-0000-4000-8000-000000000001",
      "body": "Chào Bình, tối thứ 7 gặp ở quán nhé!",
      "createdAt": "2026-12-08T16:48:30.329190Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
    {
      "id": "d0000000-0000-4000-8000-000000000002",
      "body": "Ok, mình tới tầm 19h45.",
      "createdAt": "2026-12-08T17:48:30.329190Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000002",
        "displayName": "Bình Trần",
        "avatarUrl": null
      }
    }
  ]
}
```

### 3. Polling ngay sau đó với `after` = createdAt tin cuối: chưa có gì mới
Người gọi: `an`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000001/messages?after=2026-12-08T17%3A48%3A30.329190Z
```
```json
// 200
{
  "items": []
}
```

### 4. binh gửi tin (có khoảng trắng hai đầu, server cắt bỏ)
Người gọi: `binh`
```http
POST /api/plans/b0000000-0000-4000-8000-000000000001/messages
{"body": "  Mình tới rồi nha, ngồi bàn gần cửa sổ  "}
```
```json
// 201
{
  "id": "1f86d7b9-0bf4-4b3e-bf58-4dfab8b781ce",
  "body": "Mình tới rồi nha, ngồi bàn gần cửa sổ",
  "createdAt": "2026-12-09T08:48:32.641497Z",
  "sender": {
    "id": "a0000000-0000-4000-8000-000000000002",
    "displayName": "Bình Trần",
    "avatarUrl": null
  }
}
```

### 5. an (host) trả lời
Người gọi: `an`
```http
POST /api/plans/b0000000-0000-4000-8000-000000000001/messages
{"body": "Ok, 5 phút nữa mình tới 👋"}
```
```json
// 201
{
  "id": "15811a72-1f3f-4393-b267-f8a1d456d97b",
  "body": "Ok, 5 phút nữa mình tới 👋",
  "createdAt": "2026-12-09T08:48:32.643071Z",
  "sender": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "displayName": "An Nguyễn",
    "avatarUrl": null
  }
}
```

### 6. binh polling với `after` = tin cuối cũ: nhận đúng 2 tin mới, cũ → mới
Người gọi: `binh`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000001/messages?after=2026-12-08T17%3A48%3A30.329190Z
```
```json
// 200
{
  "items": [
    {
      "id": "1f86d7b9-0bf4-4b3e-bf58-4dfab8b781ce",
      "body": "Mình tới rồi nha, ngồi bàn gần cửa sổ",
      "createdAt": "2026-12-09T08:48:32.641497Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000002",
        "displayName": "Bình Trần",
        "avatarUrl": null
      }
    },
    {
      "id": "15811a72-1f3f-4393-b267-f8a1d456d97b",
      "body": "Ok, 5 phút nữa mình tới 👋",
      "createdAt": "2026-12-09T08:48:32.643071Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    }
  ]
}
```

### 7. an polling với `after` = createdAt tin của chính an: rỗng (không lặp)
Người gọi: `an`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000001/messages?after=2026-12-09T08%3A48%3A32.643071Z
```
```json
// 200
{
  "items": []
}
```

### 8. chi đang chờ duyệt plan 1 đọc chat (R-05)
Người gọi: `chi`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000001/messages
```
```json
// 403
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Forbidden"
  }
}
```

### 9. chi đang chờ duyệt gửi tin (R-05)
Người gọi: `chi`
```http
POST /api/plans/b0000000-0000-4000-8000-000000000001/messages
{"body": "cho mình vào với"}
```
```json
// 403
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Forbidden"
  }
}
```

### 10. demo (người ngoài) đọc chat plan 1
Người gọi: `demo`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000001/messages
```
```json
// 403
{
  "error": {
    "code": "FORBIDDEN",
    "message": "Forbidden"
  }
}
```

### 11. an là thành viên plan 3 (host chi) đọc chat
Người gọi: `an`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000003/messages
```
```json
// 200
{
  "items": [
    {
      "id": "d0000000-0000-4000-8000-000000000003",
      "body": "Mình mua vé hàng G nha mọi người.",
      "createdAt": "2026-12-09T05:48:30.329190Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000003",
        "displayName": "Chi Lê",
        "avatarUrl": null
      }
    },
    {
      "id": "d0000000-0000-4000-8000-000000000004",
      "body": "Tuyệt, cảm ơn Chi!",
      "createdAt": "2026-12-09T06:48:30.329190Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000004",
        "displayName": "Người dùng Demo",
        "avatarUrl": null
      }
    },
    {
      "id": "d0000000-0000-4000-8000-000000000005",
      "body": "Gặp ở sảnh lúc 19h45 nhé.",
      "createdAt": "2026-12-09T07:48:30.329190Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    }
  ]
}
```

### 12. binh (host) gửi tin vào plan đã huỷ (R-07)
Người gọi: `binh`
```http
POST /api/plans/b0000000-0000-4000-8000-000000000013/messages
{"body": "Còn ai không?"}
```
```json
// 409
{
  "error": {
    "code": "PLAN_CLOSED",
    "message": "This plan is cancelled or already started"
  }
}
```

### 13. binh (host) vẫn đọc được chat plan đã huỷ
Người gọi: `binh`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000013/messages
```
```json
// 200
{
  "items": []
}
```

### 14. Tin rỗng (chỉ khoảng trắng)
Người gọi: `an`
```http
POST /api/plans/b0000000-0000-4000-8000-000000000001/messages
{"body": "   "}
```
```json
// 400
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "body is required"
  }
}
```

### 15. Thiếu trường `body`
Người gọi: `an`
```http
POST /api/plans/b0000000-0000-4000-8000-000000000001/messages
{}
```
```json
// 400
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "body is required"
  }
}
```

### 18. Body không phải JSON
Người gọi: `an`
```http
POST /api/plans/b0000000-0000-4000-8000-000000000001/messages
hello
```
```json
// 400
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "invalid JSON body"
  }
}
```

### 19. `after` sai định dạng
Người gọi: `an`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000001/messages?after=hom-qua
```
```json
// 400
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "after must be an ISO 8601 time"
  }
}
```

### 20. `after` dạng có múi giờ +07:00
Người gọi: `an`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000001/messages?after=2020-01-01T00:00:00%2B07:00
```
```json
// 200
{
  "items": [
    {
      "id": "d0000000-0000-4000-8000-000000000001",
      "body": "Chào Bình, tối thứ 7 gặp ở quán nhé!",
      "createdAt": "2026-12-08T16:48:30.329190Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
    {
      "id": "d0000000-0000-4000-8000-000000000002",
      "body": "Ok, mình tới tầm 19h45.",
      "createdAt": "2026-12-08T17:48:30.329190Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000002",
        "displayName": "Bình Trần",
        "avatarUrl": null
      }
    },
    {
      "id": "1f86d7b9-0bf4-4b3e-bf58-4dfab8b781ce",
      "body": "Mình tới rồi nha, ngồi bàn gần cửa sổ",
      "createdAt": "2026-12-09T08:48:32.641497Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000002",
        "displayName": "Bình Trần",
        "avatarUrl": null
      }
    },
    {
      "id": "15811a72-1f3f-4393-b267-f8a1d456d97b",
      "body": "Ok, 5 phút nữa mình tới 👋",
      "createdAt": "2026-12-09T08:48:32.643071Z",
      "sender": {
        "id": "a0000000-0000-4000-8000-000000000001",
        "displayName": "An Nguyễn",
        "avatarUrl": null
      }
    },
    {
      "id": "c4a89fea-5f8e-4353-ab09-047fa455ab0c",
      "body": "ạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạạ
…(cắt bớt)
```

### 21. Plan không tồn tại
Người gọi: `an`
```http
GET /api/plans/b0000000-0000-4000-8000-999999999999/messages
```
```json
// 404
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Not found"
  }
}
```

### 22. Id plan sai định dạng
Người gọi: `an`
```http
POST /api/plans/abc/messages
{"body": "hi"}
```
```json
// 404
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Not found"
  }
}
```

### 23. Không gửi token
Người gọi: `không token`
```http
GET /api/plans/b0000000-0000-4000-8000-000000000001/messages
```
```json
// 401
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Unauthorized"
  }
}
```
