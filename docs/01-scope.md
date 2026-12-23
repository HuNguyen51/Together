# 01 — Phạm vi & tính năng

## 1. Mục tiêu bản demo

Một người cầm điện thoại có thể làm trọn vòng sau, trên dữ liệu thật:

> Đăng ký → đăng một buổi đi chơi → người thứ hai thấy buổi đó trong danh sách → xin tham gia → người đăng duyệt → hai người nhắn tin với nhau.

Mọi thứ không phục vụ vòng này đều để sau.

## 2. Thuật ngữ

| Thuật ngữ | Tên trong code | Nghĩa |
|---|---|---|
| Bài đăng / buổi đi chơi | `Plan` | Thứ người dùng đăng lên để rủ người khác. Có 2 loại, xem dưới |
| Người đăng | `host` | Người tạo `Plan` |
| Yêu cầu tham gia | `JoinRequest` | Người khác xin vào một `Plan` |
| Thành viên | `member` | Host + những người có `JoinRequest` đã `APPROVED` |
| Khu vực | `area` | Chữ tự do dùng để lọc, ví dụ "Quận 1", "Thủ Đức" |

### Hai loại `Plan`

| Loại (`kind`) | Khi nào dùng | Trường bắt buộc |
|---|---|---|
| `SCHEDULED` — Có lịch | "Tối thứ 7 20h đi cà phê ở 123 Lê Lợi, cần thêm 2 người" | tiêu đề, giờ bắt đầu, địa chỉ, khu vực, số người |
| `OPEN` — Tìm bạn đi chơi | "Cuối tuần này mình rảnh, ai muốn đi đâu đó ở Quận 3 không?" | tiêu đề, khu vực. Giờ và địa chỉ **không bắt buộc** |

Hai loại dùng **chung một bảng, chung một luồng tham gia và chat**. Khác nhau chỉ ở trường nào bắt buộc và cách hiển thị. Nhờ vậy ý tưởng "không biết đi đâu, chỉ muốn có bạn" có trong demo mà gần như không tốn thêm công.

## 3. Tính năng có trong demo

Đánh số theo thứ tự nên làm. Mức **M** = bắt buộc cho demo, **S** = nên có nếu kịp.

### Tài khoản
| ID | Tính năng | Mức |
|---|---|---|
| F-01 | Đăng ký bằng username + mật khẩu + tên hiển thị | M |
| F-02 | Đăng nhập, giữ đăng nhập khi mở lại app | M |
| F-03 | Đăng xuất | M |
| F-04 | Xem / sửa hồ sơ: tên hiển thị, giới thiệu ngắn, ảnh đại diện chọn từ thư viện ảnh | S |

### Bài đăng
| ID | Tính năng | Mức |
|---|---|---|
| F-10 | Tạo `Plan` (2 loại) | M |
| F-11 | Danh sách `Plan` đang mở, mới/gần giờ nhất lên trên | M |
| F-12 | Lọc theo khu vực, theo danh mục; tìm theo từ khoá trong tiêu đề | S |
| F-13 | Xem chi tiết `Plan`: nội dung, host, số chỗ còn, danh sách thành viên | M |
| F-14 | Sửa / huỷ `Plan` của mình (không đổi được loại bài; không giảm số chỗ dưới số người đã duyệt; đổi giờ/địa điểm hoặc huỷ thì báo vào chat) | S ✅ |
| F-15 | "Buổi của tôi": các `Plan` mình tạo và mình đã tham gia | M |
| F-16 | Ảnh của `Plan`: host đăng **0–10 ảnh** (địa điểm, không khí, kỷ niệm các lần chơi trước) để thu hút người tham gia. Ảnh đầu tiên luôn là **thumbnail**. Không bắt buộc có ảnh | M |

### Tham gia
| ID | Tính năng | Mức |
|---|---|---|
| F-20 | Gửi yêu cầu tham gia kèm lời nhắn ngắn | M |
| F-21 | Host xem danh sách yêu cầu, duyệt hoặc từ chối | M |
| F-22 | Người gửi rút yêu cầu; thành viên rời khỏi `Plan` | S |
| F-23 | Khi đủ người, `Plan` tự chuyển `FULL` và không nhận thêm yêu cầu | M |
| F-24 | Host xem yêu cầu của **mọi** `Plan` mình tạo ở một chỗ, thấy ai xin vào buổi nào, duyệt / từ chối tại chỗ | S ✅ |

### Nhắn tin
| ID | Tính năng | Mức |
|---|---|---|
| F-30 | Mỗi `Plan` có một phòng chat nhóm cho host + thành viên | M |
| F-31 | Danh sách các phòng chat của mình | S |
| F-32 | Tin nhắn mới hiện ra bằng cách tự tải lại mỗi 3–5 giây (polling) | M |

## 4. Cố ý KHÔNG làm trong demo

| Không làm | Vì sao bỏ | Khi nào quay lại |
|---|---|---|
| OTP, liên kết SĐT, eKYC, mức xác minh | Bảo mật/an toàn, tạm bỏ theo yêu cầu | Sau demo |
| Bản đồ, toạ độ, làm mờ vị trí, tìm theo bán kính | Thay bằng địa chỉ chữ + khu vực | Khi cần "gần tôi" |
| Check-in, đánh giá, Trust Score | Không cần cho vòng demo | Sau demo |
| Báo cáo, chặn, kiểm duyệt, back-office | An toàn, tạm bỏ | Bắt buộc **trước khi** có người dùng thật |
| Push notification | Polling là đủ cho demo | Sau demo |
| Upload ảnh đại diện, nén/cắt ảnh nhiều kích cỡ, CDN | Ảnh đại diện vẫn dùng URL. Ảnh `Plan` thì **có** trong demo (F-16) nhưng chỉ ở mức tối thiểu | Sau demo |
| Tự chuyển trạng thái theo giờ (job nền) | Tính trạng thái "đã qua" khi đọc là đủ | Khi có Worker |
| Refresh token, quản lý phiên, rate limit, idempotency | Bảo mật/độ bền, tạm bỏ | Sau demo |
| Đa ngôn ngữ | Chỉ tiếng Việt; vẫn để mọi chuỗi trong 1 file `mobile/src/constants/strings.ts` để sau này dễ thêm | — |

> **Lưu ý quan trọng:** bản demo **không được** đưa cho người lạ dùng thật. Nó thiếu toàn bộ lớp an toàn (xác minh, báo cáo, chặn, kiểm duyệt) cần có trước khi cho người lạ gặp nhau.

## 5. Luồng người dùng chính

```mermaid
flowchart LR
    A[Đăng ký / Đăng nhập] --> B[Danh sách bài đăng]
    B --> C[Tạo bài đăng]
    B --> D[Chi tiết bài đăng]
    D --> E[Gửi yêu cầu tham gia]
    E --> F[Host duyệt]
    F --> G[Chat nhóm]
    C --> H[Buổi của tôi]
    H --> I[Xem & duyệt yêu cầu]
    I --> G
```

## 6. Quy tắc nghiệp vụ tối thiểu

Chỉ giữ những quy tắc mà thiếu thì dữ liệu sai hoặc demo trông lỗi.

| ID | Quy tắc |
|---|---|
| R-01 | Host không gửi yêu cầu tham gia `Plan` của chính mình |
| R-02 | Mỗi người chỉ có **một** yêu cầu còn hiệu lực (`PENDING` hoặc `APPROVED`) trên mỗi `Plan`. Ràng buộc này đặt ở DB |
| R-03 | Duyệt yêu cầu chỉ khi còn chỗ: `số thành viên (không tính host) < capacity`. Làm trong 1 transaction để hai lần duyệt cùng lúc không vượt chỗ |
| R-04 | Khi đủ chỗ: `Plan` → `FULL`. Khi có người rời: `FULL` → `OPEN` |
| R-05 | Chỉ host và thành viên `APPROVED` đọc/gửi được tin nhắn của `Plan` |
| R-06 | `Plan` loại `SCHEDULED` có `startAt` đã qua thì không hiện trong danh sách và không nhận yêu cầu mới (tính khi đọc, không cần job) |
| R-07 | Chỉ host được sửa / huỷ `Plan`, và chỉ khi plan chưa huỷ, chưa qua giờ. Huỷ không hoàn tác. `Plan` đã `CANCELLED` không nhận yêu cầu, không duyệt được, không gửi được tin nhắn mới (vẫn đọc được) |
| R-08 | Sửa `capacity` không được thấp hơn số thành viên đã duyệt; `status` tính lại `OPEN`/`FULL` theo số chỗ mới |
