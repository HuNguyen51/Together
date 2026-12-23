# 02 — Dữ liệu

Năm bảng. Không PostGIS, không Redis.

## 1. Sơ đồ

```mermaid
erDiagram
    users ||--o{ plans : "host"
    users ||--o{ join_requests : "gửi"
    plans ||--o{ join_requests : "có"
    plans ||--o{ plan_images : "có 0–10"
    plans ||--o{ messages : "có"
    users ||--o{ messages : "gửi"

    users {
        uuid id PK
        text username UK
        text password_hash
        text display_name
        text bio
        text avatar_url
        timestamptz created_at
    }
    plans {
        uuid id PK
        uuid host_id FK
        text kind
        text title
        text description
        text category
        text area
        text address
        timestamptz start_at
        int capacity
        text status
        timestamptz created_at
        timestamptz updated_at
    }
    plan_images {
        uuid id PK
        uuid plan_id FK
        int position
        text file_key
        timestamptz created_at
    }
    join_requests {
        uuid id PK
        uuid plan_id FK
        uuid user_id FK
        text message
        text status
        timestamptz created_at
        timestamptz updated_at
    }
    messages {
        uuid id PK
        uuid plan_id FK
        uuid sender_id FK
        text body
        timestamptz created_at
    }
```

## 2. Chi tiết từng bảng

### `users`
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `uuid` | PK, mặc định `gen_random_uuid()` | |
| `username` | `text` | `UNIQUE`, `NOT NULL`, 2–30 ký tự `[a-z0-9_]` | Lưu chữ thường |
| `password_hash` | `text` | `NOT NULL` | Băm bằng bcrypt hoặc argon2. Đây là mức bảo mật tối thiểu duy nhất giữ lại, vì không tốn công |
| `display_name` | `text` | `NOT NULL`, 1–50 ký tự | |
| `bio` | `text` | null được, ≤ 300 ký tự | |
| `avatar_url` | `text` | null được | Key ảnh trong kho (`plans/<userId>/<uuid>.jpg`) khi người dùng tự đặt; dữ liệu mẫu có thể là URL đầy đủ. API luôn trả URL đầy đủ |
| `created_at` | `timestamptz` | mặc định `now()` | |

### `plans`
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `host_id` | `uuid` | FK → `users.id`, `NOT NULL` | |
| `kind` | `text` | `CHECK (kind IN ('SCHEDULED','OPEN'))` | Xem [01 §2](01-scope.md#hai-loại-plan) |
| `title` | `text` | `NOT NULL`, ≤ 100 ký tự | |
| `description` | `text` | null được, ≤ 1000 ký tự | |
| `category` | `text` | `NOT NULL` | Một trong danh mục cố định ở §3 |
| `area` | `text` | `NOT NULL` | Khu vực để lọc, ví dụ "Quận 1" |
| `address` | `text` | null được | Bắt buộc khi `kind = 'SCHEDULED'` |
| `start_at` | `timestamptz` | null được | Bắt buộc khi `kind = 'SCHEDULED'` |
| `capacity` | `int` | `NOT NULL`, `CHECK (capacity BETWEEN 1 AND 20)` | Số người **ngoài host** |
| `status` | `text` | `CHECK (status IN ('OPEN','FULL','CANCELLED'))`, mặc định `'OPEN'` | |
| `created_at`, `updated_at` | `timestamptz` | mặc định `now()` | |

Ràng buộc thêm:
```
CHECK (kind = 'OPEN' OR (address IS NOT NULL AND start_at IS NOT NULL))
```

### `plan_images`
Ảnh của plan (F-16). Một plan có **0 đến 10** ảnh. Tách bảng riêng thay vì nhét mảng vào `plans` để giữ thứ tự, giới hạn số lượng và xoá ảnh lẻ dễ dàng.

| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `plan_id` | `uuid` | FK → `plans.id` `ON DELETE CASCADE`, `NOT NULL` | |
| `position` | `int` | `NOT NULL`, `CHECK (position BETWEEN 0 AND 9)` | Thứ tự hiển thị. **`position = 0` là thumbnail** |
| `file_key` | `text` | `NOT NULL` | Đường dẫn **tương đối** của file ảnh trong kho lưu trữ, ví dụ `plans/<planId>/<uuid>.jpg`. **Không lưu URL đầy đủ**: API ghép thành URL khi trả về, nên đổi IP LAN / domain không phải sửa DB |
| `created_at` | `timestamptz` | mặc định `now()` | |

Ràng buộc:
```
UNIQUE (plan_id, position)      -- không trùng vị trí; cùng với CHECK 0–9 ⇒ tối đa 10 ảnh
```
Quy tắc:
- Thứ tự ảnh do host chọn khi đăng; ảnh nằm đầu danh sách là thumbnail.
- Khi xoá/đổi thứ tự, API ghi lại `position` liền mạch `0..n-1` (không để lỗ), để ảnh `position = 0` luôn tồn tại nếu plan có ảnh.
- Định dạng nhận: JPEG, PNG, WebP, HEIC được app chuyển sang JPEG trước khi gửi. Mỗi ảnh ≤ 5 MB.

### `join_requests`
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `plan_id` | `uuid` | FK → `plans.id`, `NOT NULL` | |
| `user_id` | `uuid` | FK → `users.id`, `NOT NULL` | |
| `message` | `text` | null được, ≤ 300 ký tự | Lời nhắn gửi host |
| `status` | `text` | `CHECK (status IN ('PENDING','APPROVED','DECLINED','WITHDRAWN','LEFT'))` | |
| `created_at`, `updated_at` | `timestamptz` | | |

Ràng buộc quy tắc R-02 (mỗi người một yêu cầu còn hiệu lực trên mỗi plan):
```
UNIQUE (plan_id, user_id) WHERE status IN ('PENDING','APPROVED')   -- partial unique index
```

### `messages`
| Cột | Kiểu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `uuid` | PK | |
| `plan_id` | `uuid` | FK → `plans.id`, `NOT NULL` | Phòng chat = plan, không cần bảng `conversations` |
| `sender_id` | `uuid` | FK → `users.id`, `NOT NULL` | |
| `body` | `text` | `NOT NULL`, 1–2000 ký tự | |
| `created_at` | `timestamptz` | mặc định `now()` | |

Index: `(plan_id, created_at)` để tải tin nhắn mới theo thời gian.

## 3. Danh mục (`category`)

Danh sách cố định trong code, không cần bảng:

`coffee` · `food` · `drink` · `movie` · `walk` · `sport` · `music` · `game` · `travel` · `study` · `other`

Nhãn tiếng Việt nằm trong `mobile/src/constants/strings.ts` (mục `categories`).

## 4. Trạng thái

### `Plan`
```mermaid
stateDiagram-v2
    [*] --> OPEN: tạo
    OPEN --> FULL: duyệt người cuối cùng / host giảm số chỗ
    FULL --> OPEN: có người rời / host tăng số chỗ
    OPEN --> CANCELLED: host huỷ
    FULL --> CANCELLED: host huỷ
```
"Đã qua giờ" **không** phải một trạng thái lưu trong DB; API tính khi đọc (`kind = 'SCHEDULED' AND start_at < now()`).

### `JoinRequest`
```mermaid
stateDiagram-v2
    [*] --> PENDING: gửi
    PENDING --> APPROVED: host duyệt
    PENDING --> DECLINED: host từ chối
    PENDING --> WITHDRAWN: người gửi rút
    APPROVED --> LEFT: thành viên rời
```

## 5. Giá trị dẫn xuất (không lưu)

| Giá trị | Cách tính |
|---|---|
| `thumbnailUrl` | URL của ảnh `position = 0`, hoặc `null` nếu plan không có ảnh |
| `images` | Danh sách URL ảnh theo `position` tăng dần (rỗng nếu không có) |
| `memberCount` | `COUNT(join_requests WHERE plan_id = ? AND status = 'APPROVED')` |
| `slotsLeft` | `capacity - memberCount` |
| `isPast` | `kind = 'SCHEDULED' AND start_at < now()` |

## 6. Dữ liệu mẫu (seed)

Một vài plan mẫu nên có ảnh (1 ảnh, nhiều ảnh) và một vài plan không có ảnh, để thử cả hai kiểu hiển thị.

Nên có một script seed tạo sẵn 3 user (`an`, `binh`, `chi`, cùng mật khẩu `123456`) và khoảng 10 `Plan` đủ hai loại, nhiều khu vực, để mở app ra là có thứ để xem ngay.
