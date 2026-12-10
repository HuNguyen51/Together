# 03 — API

REST + JSON. Tiền tố: `/api`. Mọi thời gian là chuỗi ISO 8601 (UTC).

## 1. Quy ước

| Chủ đề | Quy ước |
|---|---|
| Xác thực | Đăng nhập trả về một `token` (JWT, sống 30 ngày, không refresh). App gửi `Authorization: Bearer <token>` cho mọi endpoint đánh dấu 🔒 |
| Kiểm tra đầu vào | Viết tay trong backend Go (`internal/domain`, `internal/usecase`), không dùng thư viện validate. Sai → `400 VALIDATION_ERROR` |
| Lỗi | Luôn trả `{ "error": { "code": "PLAN_FULL", "message": "..." } }` |
| Phân trang | `?limit=20&cursor=<id cuối trang trước>`; trả `{ items, nextCursor }` |

### Mã lỗi
| HTTP | `code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_ERROR` | Dữ liệu gửi lên sai |
| 401 | `UNAUTHORIZED` | Thiếu token / token sai |
| 403 | `FORBIDDEN` | Không phải host / không phải thành viên |
| 404 | `NOT_FOUND` | Không tồn tại |
| 409 | `USERNAME_TAKEN` | Đăng ký trùng username |
| 409 | `ALREADY_REQUESTED` | Đã có yêu cầu còn hiệu lực (R-02) |
| 409 | `PLAN_FULL` | Hết chỗ (R-03) |
| 409 | `PLAN_CLOSED` | Plan đã huỷ hoặc đã qua giờ (R-06, R-07) |
| 409 | `CANNOT_JOIN_OWN_PLAN` | Host tự xin vào plan của mình (R-01) |
| 409 | `REQUEST_NOT_PENDING` | Host duyệt/từ chối yêu cầu không còn ở `PENDING` |
| 413 | `FILE_TOO_LARGE` | Ảnh upload lớn hơn 5 MB |

## 2. Danh sách endpoint

Cột **Bước** chỉ bước trong [06 — Lộ trình](06-roadmap.md) làm endpoint đó.

| Bước | Method | Path | 🔒 | Mô tả |
|---|---|---|---|---|
| 1 | `GET` | `/api/health` | | Kiểm tra server sống |
| 2 | `POST` | `/api/auth/register` | | Đăng ký |
| 2 | `POST` | `/api/auth/login` | | Đăng nhập |
| 2 | `GET` | `/api/me` | 🔒 | Thông tin của tôi |
| 6 | `PATCH` | `/api/me` | 🔒 | Sửa hồ sơ |
| 3 | `GET` | `/api/plans` | 🔒 | Danh sách plan đang mở |
| 3 | `POST` | `/api/plans` | 🔒 | Tạo plan |
| 3 | `GET` | `/api/plans/:id` | 🔒 | Chi tiết plan |
| F-16 | `POST` | `/api/plan-images` | 🔒 | Upload 1 ảnh plan (multipart) → `{ key, url }` |
| F-16 | `GET` | `/uploads/:key` | | File ảnh (link mà API trả về; không có tiền tố `/api`) |
| 6 | `PATCH` | `/api/plans/:id` | 🔒 | Host sửa plan |
| 6 | `POST` | `/api/plans/:id/cancel` | 🔒 | Host huỷ plan |
| 4 | `GET` | `/api/me/plans` | 🔒 | Buổi của tôi (đã tạo + đã tham gia) |
| 4 | `POST` | `/api/plans/:id/join-requests` | 🔒 | Gửi yêu cầu tham gia |
| 4 | `GET` | `/api/plans/:id/join-requests` | 🔒 | Host xem yêu cầu |
| 4 | `POST` | `/api/join-requests/:id/approve` | 🔒 | Host duyệt |
| 4 | `POST` | `/api/join-requests/:id/decline` | 🔒 | Host từ chối |
| 6 | `POST` | `/api/join-requests/:id/withdraw` | 🔒 | Người gửi rút / thành viên rời |
| 5 | `GET` | `/api/plans/:id/messages?after=<ISO time>` | 🔒 | Lấy tin nhắn (mới hơn `after`) |
| 5 | `POST` | `/api/plans/:id/messages` | 🔒 | Gửi tin nhắn |
| 6 | `GET` | `/api/me/chats` | 🔒 | Danh sách phòng chat của tôi |

## 3. Chi tiết

### Đăng ký — `POST /api/auth/register`
```json
// request
{ "username": "an", "password": "123456", "displayName": "An Nguyễn" }
// 201
{ "token": "eyJ...", "user": { "id": "…", "username": "an", "displayName": "An Nguyễn" } }
```

### Đăng nhập — `POST /api/auth/login`
```json
// request
{ "username": "an", "password": "123456" }
// 200 — giống đăng ký. Sai thông tin → 401
```

### Thông tin của tôi — `GET /api/me` 🔒
```json
// 200 — cùng dạng `user` trong response đăng ký / đăng nhập
{ "id": "…", "username": "an", "displayName": "An Nguyễn",
  "bio": "Mê cà phê và đi bộ buổi tối.",   // string | null, ≤ 300 ký tự
  "avatarUrl": null }                       // string | null
```
Lỗi: `401 UNAUTHORIZED` (thiếu token, token sai, hoặc user đã bị xoá).

#### Màn Hồ sơ (M-09) dùng gì
| Trên màn | Nguồn |
|---|---|
| Avatar, tên, `@username`, giới thiệu | `GET /api/me` |
| Số buổi đã tạo · đã tham gia · đang chờ | Độ dài `hosting`, `joined`, `pending` của `GET /api/me/plans` (không cần endpoint đếm riêng) |
| Ảnh cá nhân | Chưa có trong demo, app hiện "Chưa thêm ảnh" |
| Nút Chỉnh sửa hồ sơ | Sẽ gọi `PATCH /api/me` (bước 6); hiện chỉ là lối vào |

Kết quả gọi thật: `backend/docs/api-calls-ho-so.md`.

### Danh sách plan — `GET /api/plans`
Query (đều không bắt buộc): `kind`, `area`, `category`, `q` (từ khoá trong tiêu đề, `ILIKE`), `limit`, `cursor`.

Chỉ trả plan `status IN ('OPEN','FULL')` và chưa qua giờ. Sắp xếp: `SCHEDULED` theo `start_at` gần nhất trước; `OPEN` theo `created_at` mới nhất. Cách đơn giản: `ORDER BY COALESCE(start_at, created_at)`.

```json
// 200
{
  "items": [
    {
      "id": "…",
      "kind": "SCHEDULED",
      "title": "Cà phê tối thứ 7",
      "category": "coffee",
      "area": "Quận 1",
      "address": "123 Lê Lợi, Q1",
      "startAt": "2026-12-12T13:00:00Z",
      "capacity": 3,
      "memberCount": 1,
      "status": "OPEN",
      "thumbnailUrl": "http://192.168.1.10:3000/uploads/plans/…/….jpg",
      "host": { "id": "…", "displayName": "An Nguyễn", "avatarUrl": null }
    }
  ],
  "nextCursor": null
}
```

### Tạo plan — `POST /api/plans`
Plan có thể kèm 0–10 ảnh qua `imageKeys` (xem [§4 Ảnh của plan](#4-ảnh-của-plan-f-16)).

```json
// request — loại có lịch
{ "kind": "SCHEDULED", "title": "Cà phê tối thứ 7", "description": "…",
  "category": "coffee", "area": "Quận 1", "address": "123 Lê Lợi, Q1",
  "startAt": "2026-12-12T13:00:00Z", "capacity": 3,
  "imageKeys": ["plans/<userId>/<uuid>.jpg", "plans/<userId>/<uuid>.png"] }   // không bắt buộc

// request — loại tìm bạn
{ "kind": "OPEN", "title": "Cuối tuần ai rảnh đi chơi không?",
  "category": "other", "area": "Quận 3", "capacity": 2 }
// 201 → plan vừa tạo (hình dạng như phần tử trong danh sách)
```

### Chi tiết plan — `GET /api/plans/:id`
Như phần tử danh sách, thêm:
```json
{
  "description": "…",
  "images": [
    { "id": "…", "url": "http://192.168.1.10:3000/uploads/plans/…/….jpg" }
  ],
  "members": [ { "id": "…", "displayName": "Bình", "avatarUrl": null } ],
  "myRole": "HOST | MEMBER | PENDING | NONE",
  "myJoinRequestId": "… | null",
  "pendingCount": 2
}
```
`thumbnailUrl` (trong danh sách và chi tiết) là `images[0].url`, hoặc `null` nếu `images` rỗng.
`pendingCount` là số yêu cầu đang chờ, chỉ có nghĩa khi `myRole = HOST` (còn lại là `0`).
`myRole` giúp màn chi tiết biết hiện nút nào (xin tham gia / đang chờ / vào chat / quản lý).

### Gửi yêu cầu — `POST /api/plans/:id/join-requests`
```json
{ "message": "Cho mình đi với nhé!" }   // body không bắt buộc, lời nhắn ≤ 300 ký tự
// 201 → { "id": "…", "status": "PENDING" }
```
Lỗi: `CANNOT_JOIN_OWN_PLAN`, `ALREADY_REQUESTED`, `PLAN_FULL` (đã đủ người), `PLAN_CLOSED` (đã huỷ / qua giờ).

### Host xem yêu cầu — `GET /api/plans/:id/join-requests`
Chỉ host (người khác → `403`). Trả yêu cầu `PENDING`, cũ nhất trước:
```json
{ "items": [ { "id": "…", "status": "PENDING", "message": "…", "createdAt": "…",
               "user": { "id": "…", "displayName": "Bình", "avatarUrl": null } } ] }
```

### Duyệt — `POST /api/join-requests/:id/approve`
Trong **một transaction**:
1. `SELECT … FROM plans WHERE id = ? FOR UPDATE` (khoá dòng plan).
2. Kiểm tra người gọi là host, yêu cầu đang `PENDING`, plan chưa huỷ.
3. Đếm thành viên; nếu `>= capacity` → `409 PLAN_FULL`.
4. Đặt yêu cầu `APPROVED`; nếu giờ đã đủ người → plan `FULL`.

Trả về yêu cầu đã cập nhật + trạng thái plan:
```json
{ "id": "…", "status": "APPROVED", "planId": "…", "planStatus": "FULL", "memberCount": 2 }
```
Từ chối (`POST /api/join-requests/:id/decline`) trả cùng dạng, plan giữ nguyên trạng thái.

### Tin nhắn (bước 5)

Phòng chat = plan. Chỉ **host** và thành viên **`APPROVED`** đọc/gửi được (R-05). Không có WebSocket: app tự gọi lại (polling).

#### Đọc — `GET /api/plans/:id/messages?after=<createdAt>` 🔒
| Query | Ý nghĩa |
|---|---|
| (không có `after`) | Lần mở màn: trả **100 tin mới nhất** |
| `after` | Polling: trả tối đa 100 tin **đầu tiên** có `createdAt` lớn hơn `after`. Gửi **đúng chuỗi `createdAt`** của tin cuối **nhận từ GET** (xem "Cách app dùng"), nhớ `encodeURIComponent` |

```json
// 200 — luôn sắp cũ → mới
{ "items": [
  { "id": "d0000000-…-000000000002",
    "body": "Ok, mình tới tầm 19h45.",
    "createdAt": "2026-12-08T17:37:01.923942Z",
    "sender": { "id": "a0000000-…-000000000002", "displayName": "Bình Trần", "avatarUrl": null } }
] }
```
`createdAt` luôn ở dạng UTC có **đúng 6 chữ số micro giây** (`…T17:37:01.923942Z`), nên so sánh chuỗi = so sánh thời gian.

Nhận đủ 100 tin khi polling → còn tin nữa, gọi tiếp ngay với `after` mới (hiếm khi xảy ra trong demo).

#### Gửi — `POST /api/plans/:id/messages` 🔒
```json
{ "body": "Mình tới rồi nha" }   // 1–2000 ký tự, server cắt khoảng trắng hai đầu
// 201 → một tin, cùng dạng phần tử của items ở trên
```

#### Lỗi
| HTTP | `code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_ERROR` | `body` rỗng / chỉ khoảng trắng / > 2000 ký tự / thiếu; JSON hỏng; `after` không phải ISO 8601 |
| 401 | `UNAUTHORIZED` | Thiếu token |
| 403 | `FORBIDDEN` | Không phải host hay thành viên (kể cả đang chờ duyệt) |
| 404 | `NOT_FOUND` | Plan không tồn tại / id sai định dạng |
| 409 | `PLAN_CLOSED` | **Gửi** vào plan đã huỷ (R-07). Đọc vẫn được. Plan đã qua giờ vẫn chat bình thường |

#### Cách app dùng (M-08)
1. Mở màn: `GET` không `after`, hiện danh sách, cuộn xuống cuối.
2. Mỗi 3 giây khi màn đang mở (`refetchInterval: 3000`): `GET ?after=<cursor>`, nối tin mới (bỏ trùng theo `id`, sắp theo `createdAt`), nếu có tin mới thì cuộn xuống cuối.
3. Gửi: `POST`, nhận lại tin, nối vào danh sách luôn (không chờ lần polling sau).
4. `cursor` = `createdAt` của tin mới nhất **nhận từ GET**, không lấy từ tin vừa `POST`. Lý do: B gửi lúc t1, A gửi lúc t2 > t1 trước khi kịp polling; nếu A dùng t2 làm `after` thì tin của B bị sót mãi. Dùng cursor từ GET thì lần polling sau trả cả tin của B lẫn tin của A (tin của A bị bỏ vì trùng `id`).
5. Tin "của tôi" = `sender.id === me.id` (lấy từ `GET /api/me`).

```ts
// gợi ý kiểu cho mobile/src/types
type Message = { id: string; body: string; createdAt: string; sender: UserSummary };
type MessageList = { items: Message[] };
```

### Buổi của tôi — `GET /api/me/plans`
```json
{ "hosting": [ /* plan tôi tạo */ ], "joined": [ /* plan tôi là thành viên */ ], "pending": [ /* đang chờ duyệt */ ] }
```

## 4. Ảnh của plan (F-16)

Hợp đồng cho mobile. Nguyên tắc: **app chỉ gửi file lúc upload, mọi chỗ khác chỉ nhận URL** và đưa thẳng vào component ảnh (`expo-image`). Không cần token để tải ảnh, không tự ghép link.

### Luồng tạo plan có ảnh
```mermaid
sequenceDiagram
    participant App
    participant API
    App->>App: chọn ảnh, thu nhỏ ~1600px, JPEG 0.7
    loop mỗi ảnh (song song tối đa 3)
        App->>API: POST /api/plan-images (multipart "file")
        API-->>App: 201 { key, url }
    end
    App->>API: POST /api/plans { ..., imageKeys: [key1, key2, ...] }
    API-->>App: 201 plan (có thumbnailUrl)
```

### Upload — `POST /api/plan-images` 🔒
- `Content-Type: multipart/form-data`, **một** ảnh trong field `file`.
- ≤ 5 MB. Loại ảnh xét bằng nội dung file: chỉ nhận JPEG, PNG, WebP. HEIC của iPhone → app đổi sang JPEG trước khi gửi.
```json
// 201
{ "key": "plans/a000…0001/d40ee5d2-….jpg",
  "url": "http://192.168.1.107:3000/uploads/plans/a000…0001/d40ee5d2-….jpg" }
```
Lỗi: `400 VALIDATION_ERROR` (không phải multipart, thiếu field `file`, không phải ảnh, file rỗng), `413 FILE_TOO_LARGE`, `401 UNAUTHORIZED`.

`url` dùng để xem trước nếu muốn; thứ cần giữ lại là `key`.

### Tạo plan — `POST /api/plans`, trường `imageKeys`
| Trường | Kiểu | Quy tắc |
|---|---|---|
| `imageKeys` | `string[]`, không bắt buộc | Tối đa 10, không trùng, mỗi key phải do **chính người tạo plan** upload và file còn tồn tại. Thứ tự mảng = thứ tự hiển thị; **phần tử đầu là thumbnail**. Bỏ trống hoặc `[]` = plan không ảnh |

Vi phạm → `400 VALIDATION_ERROR`, plan **không** được tạo (plan và ảnh lưu trong một transaction).

### Đọc
| Endpoint | Trường thêm |
|---|---|
| `GET /api/plans`, `GET /api/me/plans`, response của `POST /api/plans` | `thumbnailUrl: string \| null` |
| `GET /api/plans/:id` | `thumbnailUrl` + `images: { id: string, url: string }[]` (theo thứ tự, `[]` nếu không có) |

```ts
// gợi ý kiểu cho mobile/src/types
type PlanImage = { id: string; url: string };
type Plan = { /* ...các trường cũ... */ thumbnailUrl: string | null };
type PlanDetail = Plan & { /* ... */ images: PlanImage[] };
type UploadedImage = { key: string; url: string };
```

### URL ảnh
- Dạng `<gốc>/uploads/<key>`. `<gốc>` = `PUBLIC_BASE_URL` nếu backend có đặt, nếu không thì **đúng scheme + host mà app vừa dùng để gọi API**. Điện thoại gọi `http://192.168.1.107:3000/api` thì nhận link `http://192.168.1.107:3000/uploads/…`; giả lập iOS gọi `localhost` thì nhận link `localhost`.
- Link không đổi theo thời gian, nội dung ở một link không bao giờ đổi (`Cache-Control: immutable`), nên app cache thoải mái (`cachePolicy="memory-disk"`).
- Đổi IP LAN: ảnh vẫn hiện vì link được ghép lại mỗi lần gọi API; chỉ link đã cache trong React Query cũ là còn IP cũ đến lần tải lại kế tiếp.

### Chưa có trong demo
Sửa/xoá ảnh của plan đã đăng (làm cùng `PATCH /api/plans/:id` ở bước 6), dọn ảnh upload mà không dùng tới, xoá EXIF ở server.
