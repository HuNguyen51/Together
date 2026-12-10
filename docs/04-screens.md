# 04 — Màn hình

9 màn hình, 3 tab. Tài liệu này chỉ nói màn hình **có gì** và **đi đâu**, không quy định bố cục hay màu sắc.

## 1. Bản đồ điều hướng

```mermaid
flowchart TD
    Start{Đã có token?} -->|Chưa| Login[M-01 Đăng nhập]
    Login <--> Register[M-02 Đăng ký]
    Login --> Tabs
    Register --> Tabs
    Start -->|Rồi| Tabs

    subgraph Tabs[3 tab chính]
        T1[M-03 Khám phá]
        T2[M-06 Buổi của tôi]
        T3[M-09 Hồ sơ]
    end

    T1 --> Detail[M-04 Chi tiết bài đăng]
    T1 --> Create[M-05 Tạo bài đăng]
    T2 --> Detail
    T2 --> Create
    Detail --> Requests[M-07 Yêu cầu tham gia]
    Detail --> Chat[M-08 Chat]
    T2 --> Chat
```

Ba tab là đủ: **Khám phá** (tìm), **Buổi của tôi** (đã tạo / đã tham gia, cũng là lối vào chat), **Hồ sơ**. Không cần tab Tin nhắn riêng cho demo; danh sách chat nằm trong "Buổi của tôi".

## 2. Danh sách màn hình

Cột **Bước** = bước trong [06 — Lộ trình](06-roadmap.md).

| Mã | Màn hình | Nội dung chính | Hành động | API | Bước |
|---|---|---|---|---|---|
| M-01 | Đăng nhập | Ô username, mật khẩu | Đăng nhập; sang Đăng ký | `POST /auth/login` | 2 |
| M-02 | Đăng ký | Username, mật khẩu, tên hiển thị | Đăng ký; quay lại Đăng nhập | `POST /auth/register` | 2 |
| M-03 | Khám phá | Danh sách thẻ bài đăng. Mỗi thẻ: nền là **thumbnail** nếu có (phủ gradient trong suốt → đen ở chân thẻ để chữ dễ đọc); không có ảnh thì giữ nền gradient màu như hiện tại. Trên thẻ: nhãn loại (Có lịch / Tìm bạn), tiêu đề, danh mục, khu vực, giờ (nếu có), "còn X chỗ", tên host. Ô tìm kiếm + bộ lọc khu vực/danh mục ở trên (bước 6). Kéo để tải lại. Nút "+" tạo bài: trên iOS 26 là nút tròn Liquid Glass tách riêng cạnh thanh tab native; iOS cũ / Android là nút glass nổi trên màn | Mở chi tiết; tạo bài | `GET /plans` | 3 |
| M-04 | Chi tiết bài đăng | Phía trên: **băng ảnh vuốt trái/phải** hiện đủ ảnh của plan (có chỉ báo trang); không có ảnh thì giữ đầu trang như hiện tại. Toàn bộ thông tin, địa chỉ, host, danh sách thành viên. **Nút chính thay đổi theo `myRole`**: `NONE` → "Xin tham gia" (mở ô nhập lời nhắn); `PENDING` → "Đang chờ duyệt"; `MEMBER` → "Vào chat"; `HOST` → "Xem yêu cầu (n)" + "Vào chat" | Xin tham gia; vào chat; xem yêu cầu | `GET /plans/:id`, `POST /plans/:id/join-requests` | 3, 4 |
| M-05 | Tạo bài đăng | Chọn loại trước (Có lịch / Tìm bạn). Rồi: tiêu đề, mô tả, danh mục, khu vực, địa chỉ + ngày giờ (chỉ khi Có lịch), số người cần. **Ảnh (không bắt buộc, tối đa 10)**: chọn từ thư viện, xem trước, xoá, ảnh đầu là thumbnail | Đăng → mở M-04 của bài vừa tạo | `POST /plans` | 3 |
| M-06 | Buổi của tôi | 3 nhóm: Tôi tạo · Tôi tham gia · Đang chờ duyệt | Mở chi tiết; mở chat | `GET /me/plans` | 4 |
| M-07 | Yêu cầu tham gia | (Chỉ host) Danh sách người xin vào: tên, lời nhắn | Duyệt / Từ chối | `GET /plans/:id/join-requests`, `approve`, `decline` | 4 |
| M-08 | Chat | Tin nhắn của plan, ô nhập. Tự tải tin mới mỗi 3–5 giây khi đang mở màn | Gửi tin | `GET/POST /plans/:id/messages` | 5 |
| M-09 | Hồ sơ | Bố cục kiểu trang cá nhân: avatar + 3 số liệu (đã tạo · đã tham gia · đang chờ), tên, username, giới thiệu, nút sửa hồ sơ, menu có đăng xuất, khu ảnh cá nhân (tạm "Chưa thêm ảnh") | Đăng xuất; sửa | `GET /me`, `GET /me/plans`, `PATCH /me` (bước 6) | 2, 6 |

## 3. Trạng thái màn hình cần có

Mỗi màn có dữ liệu từ API cần đủ 3 trạng thái, không cần đẹp:

| Trạng thái | Hiển thị |
|---|---|
| Đang tải | Vòng xoay |
| Rỗng | Một câu gợi ý, ví dụ "Chưa có bài đăng nào. Tạo bài đầu tiên nhé!" |
| Lỗi | Thông báo lỗi + nút "Thử lại" |

## 4. Giữ lại từ bản cũ

Design system (token màu, chữ, khoảng cách, giao diện tối "Cinematic Night") nằm ở `mobile/src/constants/theme.ts`. Thanh tab, header, sheet dùng thành phần native của expo-router; lớp nổi (nút tròn, pill trên ảnh) dùng Liquid Glass qua `GlassSurface`. Quy tắc bắt buộc khi sửa giao diện: `mobile/.claude/rules/liquid-glass-rule.md`.
