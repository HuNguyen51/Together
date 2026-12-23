# 04 — Màn hình

11 màn hình, 3 tab. Tài liệu này chỉ nói màn hình **có gì** và **đi đâu**, không quy định bố cục hay màu sắc.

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
    Detail --> Edit[M-10 Sửa bài đăng]
    Detail --> Cancel[M-11 Huỷ buổi]
    T2 --> Chat
    T2 --> AllRequests[M-14 Yêu cầu của mọi buổi]
    AllRequests --> Detail
    T3 --> Account[M-12 Tài khoản & cài đặt]
```

Ba tab là đủ: **Khám phá** (tìm), **Buổi của tôi** (đã tạo / đã tham gia, cũng là lối vào chat), **Hồ sơ**. Không cần tab Tin nhắn riêng cho demo; danh sách chat nằm trong "Buổi của tôi".

## 2. Danh sách màn hình

Cột **Bước** = bước trong [06 — Lộ trình](06-roadmap.md).

| Mã | Màn hình | Nội dung chính | Hành động | API | Bước |
|---|---|---|---|---|---|
| M-01 | Đăng nhập | Ô username, mật khẩu | Đăng nhập; sang Đăng ký | `POST /auth/login` | 2 |
| M-02 | Đăng ký | Username, mật khẩu, tên hiển thị | Đăng ký; quay lại Đăng nhập | `POST /auth/register` | 2 |
| M-03 | Khám phá | Danh sách thẻ bài đăng. Mỗi thẻ: nền là **thumbnail** nếu có (phủ gradient trong suốt → đen ở chân thẻ để chữ dễ đọc); không có ảnh thì nền gradient màu theo danh mục + viền tối nhẹ, pill loại · danh mục, tiêu đề, giờ, địa điểm dời lên giữa màn; tên chủ buổi (chỉ chữ, không avatar) kèm mô tả ngắn bên dưới (tối đa 120 ký tự / 2 dòng) ở góc dưới trái; cột nút bên phải (avatar viền trắng; nút số người (số nằm trong nút) và nút chia sẻ nhỏ hơn, kính trong; chạm trang để mở chi tiết) giữ ở góc dưới. Trên thẻ: nhãn loại (Có lịch / Tìm bạn), tiêu đề, danh mục, khu vực, giờ (nếu có), "còn X chỗ", tên host. Ô tìm kiếm + bộ lọc khu vực/danh mục ở trên (bước 6). Kéo để tải lại. Không có tiêu đề lớn: đầu màn là một hàng mảnh gồm chip danh mục cuộn ngang và nút "+" tạo bài (kính trong, tròn 40) cố định ở cuối hàng bên phải | Mở chi tiết; tạo bài | `GET /plans` | 3 |
| M-04 | Chi tiết bài đăng | Trình bày như thiệp mời, mọi thứ căn giữa, **nền hoà theo ảnh đang xem**, vuốt sang ảnh khác thì nền chuyển màu theo (không có ảnh: màu danh mục). Từ trên xuống: **băng ảnh vuốt trái/phải** (chấm chỉ trang) có chân tan vào nền; tiêu đề, giờ, nơi hẹn; một dòng trạng thái hoặc nút chính; thẻ lời rủ (chủ buổi + mô tả, dài thì thu gọn); thẻ thành viên (số người, số chỗ còn, avatar + tên, ghế trống). **Dòng dưới tiêu đề thay đổi theo `myRole`**: `NONE` → nút "Xin tham gia" (mở ô nhập lời nhắn); `PENDING` → nhãn vàng "Đang chờ duyệt"; `MEMBER` → nhãn xanh "Đã tham gia"; `HOST` → nút "Xem yêu cầu (n)"; buổi đã huỷ / đã qua → nhãn xám. **Menu ba chấm** ở góc phải header gom các việc khác: Vào chat (host, thành viên; buổi đã huỷ là "Xem lại chat"), Chia sẻ (buổi còn mở), Sửa buổi và Huỷ buổi này màu đỏ (host, còn bước xác nhận ở M-11). Không có việc nào thì ẩn menu | Xin tham gia; vào chat; xem yêu cầu; sửa; huỷ | `GET /plans/:id`, `POST /plans/:id/join-requests` | 3, 4 |
| M-05 | Tạo bài đăng | Sheet trình bày như đang soạn tấm thiệp M-04: ảnh bìa lớn, tên buổi gõ thẳng trên ảnh, nền hoà theo ảnh bìa (chưa có ảnh thì theo màu danh mục). Rồi: loại bài (Có lịch / Tìm bạn), một thẻ gồm thời gian + địa chỉ (chỉ khi Có lịch), khu vực, số người cần; danh mục một hàng cuộn ngang; mô tả. **Ảnh (không bắt buộc, tối đa 10)**: chọn từ thư viện, xem trước, xoá, ảnh đầu là ảnh bìa. Nút Huỷ và Đăng ở đầu sheet; Đăng chỉ bật khi đủ thông tin, cuối trang ghi "Còn thiếu: …". Đóng sheet khi đã nhập thì hỏi "Bỏ buổi đang tạo?" | Đăng → mở M-04 của bài vừa tạo | `POST /plans` | 3 |
| M-06 | Buổi của tôi | Dòng "N yêu cầu chờ duyệt" trên cùng, chỉ hiện khi có người chờ mình duyệt; biểu tượng tab có số tương ứng. Ô tìm theo từ khoá (tạm chưa hoạt động). Thanh phân đoạn native 3 nhóm Tôi tạo · Tham gia · Chờ duyệt (chọn một, có số lượng) + nút menu thời gian Mọi lúc · Sắp tới · Đã qua. Danh sách thẻ không khung: ảnh bên trái; bên phải tiêu đề, khu vực, hàng 👤 số người (vd. 2/4) · 🕘 giờ + ngày, buổi kết thúc thì ảnh tối + chữ mờ (đã huỷ thêm gạch ngang tiêu đề), không có nhãn | Chạm dòng yêu cầu → M-14. Đổi bộ lọc. Chạm bất cứ đâu trên thẻ → M-04. Vuốt trái thẻ → nút "Vào chat" → M-08 (chỉ Tôi tạo, Tham gia). Chi tiết: [08 — Hướng dẫn](08-user-guide.md) | `GET /me/plans?time=upcoming\|past`, `GET /me/join-requests` | 4, 6 |
| M-07 | Yêu cầu tham gia | (Chỉ host) Danh sách người xin vào: tên, lời nhắn | Duyệt / Từ chối | `GET /plans/:id/join-requests`, `approve`, `decline` | 4 |
| M-08 | Chat | Tin nhắn của plan, ô nhập. Tự tải tin mới mỗi 3–5 giây khi đang mở màn | Gửi tin | `GET/POST /plans/:id/messages` | 5 |
| M-10 | Sửa bài đăng | (Chỉ host, buổi chưa huỷ / chưa qua giờ) Sheet dùng chung form tấm thiệp với M-05 (nút Huỷ và Lưu ở đầu sheet), điền sẵn dữ liệu cũ, ảnh cũ giữ nguyên thứ tự. Loại bài hiện thành nhãn có khoá, cuối trang ghi rõ: muốn đổi thì huỷ rồi tạo buổi mới. Danh mục hiện tại đứng đầu hàng. Số chỗ không giảm dưới số thành viên, có dòng "Đã có N người tham gia". Buổi không sửa được hoặc lỗi tải thì sheet có nút Đóng. Có thành viên thì nhắc "đổi giờ / địa điểm sẽ báo vào nhóm chat". Nút lưu tắt khi chưa đổi gì; đóng sheet khi còn thay đổi chưa lưu thì hỏi "Bỏ các thay đổi?". Bấm Lưu thì hỏi "Lưu thay đổi?" (Xem lại / Lưu) trước khi gửi; có thành viên và đổi giờ/địa điểm thì câu hỏi nói rõ sẽ báo vào nhóm chat | Lưu (chỉ gửi trường đã đổi) → về M-04 | `PATCH /plans/:id`, `POST /plan-images` | 6 |
| M-11 | Huỷ buổi | (Chỉ host) Sheet xác nhận: tên buổi, ai sẽ được báo (số thành viên, số yêu cầu đang chờ), "buổi sẽ ẩn khỏi Khám phá và không mở lại được", ô lý do không bắt buộc (≤ 300 ký tự). Nút đỏ "Huỷ buổi" + nút "Giữ lại buổi"; vuốt xuống = giữ lại | Huỷ → về M-04 (hiện Đã huỷ) | `POST /plans/:id/cancel` | 6 |
| M-09 | Hồ sơ | Tên lớn + avatar viền trắng, giới thiệu, 3 thẻ số liệu (đã tạo · đã đi · đang chờ), hàng chọn phông nền (preset + tự tạo, lưu trên máy, đổi tông màu trang), bảng ảnh (tạm trống) | Đổi phông nền; bấm avatar → Tài khoản | `GET /me`, `GET /me/plans` | 2, 6 |
| M-12 | Tài khoản & cài đặt | Avatar, tên, nút sửa hồ sơ; khối Cài đặt thu gọn được; Đăng xuất. Dùng chung phông nền với M-09 | Bấm avatar hoặc nút bút chì → M-13; Đăng xuất | `GET /me` | 6 |
| M-13 | Sửa hồ sơ | Sheet trên cùng phông nền với M-12, nút Huỷ và Lưu ở đầu sheet. Avatar lớn (bấm để chọn ảnh từ thư viện, cắt vuông; có nút Xoá ảnh), tên hiển thị (≤ 50), giới thiệu (≤ 300, có đếm ký tự), dòng ghi rõ @username không đổi được. Lưu tắt khi chưa đổi gì, tên trống, hoặc ảnh đang tải / lỗi. Đóng sheet khi còn thay đổi chưa lưu thì hỏi "Bỏ các thay đổi?" | Lưu (chỉ gửi trường đã đổi) → về M-12 | `PATCH /me`, `POST /plan-images` | 6 |
| M-14 | Yêu cầu tham gia (mọi buổi) | (Các buổi mình tạo) Mỗi thẻ là một buổi: ảnh nhỏ, "XIN VÀO BUỔI", tên buổi, giờ, khu vực, số người đã duyệt; bên dưới là từng người xin: avatar, tên, lời nhắn, nút Duyệt / Từ chối. Buổi đã đủ người thì khoá Duyệt | Duyệt; Từ chối (hỏi lại); chạm buổi → M-04 | `GET /me/join-requests`, `approve`, `decline` | 6 |

## 3. Trạng thái màn hình cần có

Mỗi màn có dữ liệu từ API cần đủ 3 trạng thái, không cần đẹp:

| Trạng thái | Hiển thị |
|---|---|
| Đang tải | Vòng xoay |
| Rỗng | Một câu gợi ý, ví dụ "Chưa có bài đăng nào. Tạo bài đầu tiên nhé!" |
| Lỗi | Thông báo lỗi + nút "Thử lại" |

## 4. Giữ lại từ bản cũ

Design system (token màu, chữ, khoảng cách, giao diện tối "Cinematic Night") nằm ở `mobile/src/constants/theme.ts`. Thanh tab, header, sheet dùng thành phần native của expo-router; lớp nổi (nút tròn, pill trên ảnh) dùng Liquid Glass qua `GlassSurface`. Quy tắc bắt buộc khi sửa giao diện: `mobile/.claude/rules/liquid-glass-rule.md`.
