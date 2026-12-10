# Together

**Đi chơi vui hơn khi có bạn.**

Together là app điện thoại giúp bạn tìm người đi chơi cùng. Đã có kế hoạch mà thiếu bạn đồng hành, hay chỉ đơn giản là cuối tuần rảnh và muốn ra ngoài cùng ai đó, Together kết nối bạn với những người có cùng mong muốn, ngay ở khu vực của bạn.

## Sứ mệnh

Chúng tôi tin rằng ai cũng xứng đáng có người để cùng trải nghiệm. Rất nhiều buổi cà phê, chuyến leo núi hay trận cầu lông không bao giờ diễn ra chỉ vì "không có ai đi cùng". Together muốn xoá đi rào cản đó, để **mọi người cùng nhau tận hưởng** cuộc sống, gặp gỡ người mới và biến thời gian rảnh thành những kỷ niệm đáng nhớ.

## Together giúp được gì

- **Không còn bỏ lỡ cuộc vui vì thiếu người.** Đăng kế hoạch và để người phù hợp tự tìm đến bạn.
- **Ra ngoài ngay cả khi chưa biết đi đâu.** Chỉ cần báo "mình rảnh", phần còn lại cùng nhau quyết.
- **Gặp người mới một cách tự nhiên.** Kết nối qua một hoạt động chung thay vì những cuộc trò chuyện gượng gạo.
- **Bạn luôn chủ động.** Người đăng tự duyệt ai được tham gia, nhóm nhỏ, vừa đủ người.

## Chức năng chính

| | Chức năng | Mô tả |
|---|---|---|
| 📅 | **Đăng buổi có lịch** | "Tối thứ 7, 20h, cà phê ở Quận 1, cần thêm 2 người": có giờ, địa chỉ và số chỗ rõ ràng |
| 🙋 | **Báo rảnh theo khu vực** | "Cuối tuần này ai ở Thủ Đức muốn đi đâu đó không?": chưa cần lịch hay địa điểm cụ thể |
| 🖼️ | **Ảnh cho buổi đi chơi** | Thêm tới 10 ảnh về địa điểm, không khí, kỷ niệm lần trước để rủ rê hấp dẫn hơn |
| 🔍 | **Khám phá và lọc** | Tìm buổi đang mở theo khu vực, danh mục hoặc từ khoá |
| ✋ | **Xin tham gia** | Gửi yêu cầu kèm lời nhắn giới thiệu bản thân |
| ✅ | **Host duyệt** | Người đăng xem ai muốn tham gia rồi chấp nhận hoặc từ chối. Buổi tự đóng khi đủ người |
| 💬 | **Chat nhóm** | Mỗi buổi có phòng chat riêng cho cả nhóm để hẹn giờ, chốt địa điểm |
| 👤 | **Hồ sơ cá nhân** | Tên, giới thiệu ngắn, thống kê số buổi đã tạo và đã tham gia |

## Dành cho ai

- **Người trẻ mới chuyển đến thành phố**, muốn làm quen bạn bè mới.
- **Người thích hoạt động** như cà phê, ăn uống, thể thao, du lịch, xem phim, board game, nhưng nhóm bạn quen không phải lúc nào cũng rảnh.
- **Người hướng nội** muốn gặp gỡ trong một khung cảnh có sẵn hoạt động chung, nhẹ nhàng hơn.
- **Người tổ chức** cần tìm thêm vài người cho đủ đội, đủ bàn, đủ xe.

## Cách hoạt động

```
Đăng ký  →  Đăng buổi hoặc khám phá  →  Xin tham gia  →  Host duyệt  →  Cùng chat và đi chơi
```

## Trạng thái dự án

Together đang ở giai đoạn **bản demo**: luồng chính từ đăng ký, đăng buổi, xin tham gia, duyệt tới chat nhóm đã chạy được trên điện thoại thật với dữ liệu thật. Các lớp an toàn cần cho người dùng thật (xác minh danh tính, báo cáo, chặn, kiểm duyệt) chưa có, nên bản demo **chưa dành cho người lạ sử dụng**. Lộ trình chi tiết ở [docs/06-roadmap.md](docs/06-roadmap.md).

## Dành cho nhà phát triển

| Thư mục | Nội dung | Công nghệ |
|---|---|---|
| [`mobile/`](mobile/README.md) | App điện thoại iOS và Android | Expo SDK 58, React Native, expo-router, TanStack Query, Liquid Glass |
| [`backend/`](backend/README.md) | API | Go 1.26, PostgreSQL 17, Clean Architecture, Docker Compose |
| [`docs/`](docs/README.md) | Đặc tả bản demo | Phạm vi, dữ liệu, API, màn hình, kiến trúc, lộ trình |

Chạy nhanh trên máy (cần Docker Desktop và Node.js):

```bash
# 1. Backend
cd backend
docker compose up -d --build

# 2. Mobile (terminal khác)
cd mobile
npm install
cp .env.example .env    # sửa EXPO_PUBLIC_API_URL thành IP LAN của máy tính
npx expo start
```

Đăng nhập bằng tài khoản mẫu `demo` / `123456`. Hướng dẫn đầy đủ xem README của [backend](backend/README.md) và [mobile](mobile/README.md).
