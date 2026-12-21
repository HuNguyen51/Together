# Together — Docs bản Demo

Bộ tài liệu **tinh gọn** để dựng lại Together từ đầu và có **bản demo chạy được càng nhanh càng tốt**.

Đây là bộ tài liệu duy nhất của dự án, đi cùng code ở `backend/` (Go) và `mobile/` (Expo). Khi tài liệu và code khác nhau, sửa tài liệu cho khớp code đang chạy.

## Ý tưởng sản phẩm trong một câu

Together là app điện thoại giúp mọi người **đi chơi cùng nhau**. Có hai cách:

1. **Có lịch rồi, tìm người đi cùng.** Đăng một buổi đi chơi có giờ và địa chỉ cụ thể, người khác tìm thấy và xin tham gia.
2. **Chưa biết đi đâu, chỉ muốn có bạn đi chơi.** Đăng một lời rủ chung chung ("cuối tuần này ai rảnh đi đâu đó không?"), người khác thấy và kết nối với nhau.

## Nguyên tắc của bản demo

| Nguyên tắc | Nghĩa là |
|---|---|
| **Chạy được trước, đúng sau** | Ưu tiên luồng chính chạy từ đầu đến cuối trên điện thoại thật |
| **Bỏ qua bảo mật và an toàn** | Không OTP, không xác minh SĐT, không eKYC, không Trust Score, không báo cáo/kiểm duyệt, không rate limit |
| **Không bản đồ** | Địa điểm chỉ là **địa chỉ dạng chữ** + tên khu vực để lọc. Không toạ độ, không PostGIS, không check-in GPS |
| **Ít công nghệ nhất có thể** | Một API, một database, một app. Không Redis, không worker, không WebSocket, không object storage |

## Stack

| Phần | Công nghệ |
|---|---|
| Mobile | Expo SDK 58 + React Native (expo-router, TanStack Query, axios, expo-secure-store), ưu tiên Liquid Glass |
| Backend API | Go 1.26, `net/http` + pgx, Clean Architecture |
| Database | PostgreSQL 17 |
| Chạy local | Docker Compose (`db` → `db-init` → `api`), không cần cài Go |

## Chỉ mục

| # | Tài liệu | Nội dung |
|---|---|---|
| 01 | [Phạm vi & tính năng](01-scope.md) | Tính năng có trong demo, tính năng cố ý bỏ, luồng người dùng |
| 02 | [Dữ liệu](02-data-model.md) | 5 bảng, trạng thái, quan hệ |
| 03 | [API](03-api.md) | Danh sách endpoint, request/response mẫu |
| 04 | [Màn hình](04-screens.md) | 9 màn hình và điều hướng |
| 05 | [Kiến trúc & cách chạy](05-architecture.md) | Cấu trúc thư mục, quy ước, cách chạy local |
| 06 | [Lộ trình làm](06-roadmap.md) | **Đọc cái này trước.** Thứ tự làm để có demo nhanh nhất |
| 07 | [Ngôn ngữ thiết kế](07-design-language.md) | "Night Glass": tầng nội dung vs kính, màu, chữ, khoảng cách, thành phần, phông nền, fallback |
| 08 | [Hướng dẫn dùng app](08-user-guide.md) | Thao tác của người dùng trên từng màn (bấm vào đâu thì ra gì), nguồn để viết hướng dẫn trong app |

## Bản demo rút gọn những gì

So với phiên bản đầy đủ từng lên kế hoạch (tài liệu cũ đã bỏ, chỉ giữ lại bảng so sánh này để biết phần nào còn thiếu):

| Chủ đề | Bộ đầy đủ | Bản demo |
|---|---|---|
| Số bảng DB | 37 | 5 |
| Số module backend | 10 + Worker + Chat Gateway + Back-office | 1 API |
| Số màn hình | 38 + 10 lớp phủ | 9 |
| Đăng nhập | Username + mật khẩu, rồi OTP SĐT, eKYC tuỳ chọn | Username + mật khẩu |
| Địa điểm | Ghim bản đồ, làm mờ vị trí ≤ 300m | Địa chỉ chữ |
| Chat | WebSocket + fallback polling | Polling mỗi vài giây |
| Sau buổi gặp | Check-in GPS, đánh giá 2 chiều, Trust Score | Không có |
