# 08 — Hướng dẫn dùng app

Tài liệu này mô tả **cách người dùng thao tác** trên app, viết theo đúng hành vi code đang chạy. Dùng làm nguồn để viết hướng dẫn trong app, trang trợ giúp hoặc kịch bản demo. Mỗi khi đổi thao tác trên màn nào, cập nhật mục tương ứng ở đây.

## 0. Khám phá (M-03)

Feed vuốt dọc, mỗi trang là một buổi. Có hai bố cục tuỳ buổi có ảnh bìa hay không:

| | Buổi có ảnh | Buổi không có ảnh |
|---|---|---|
| Nền | Ảnh phủ kín trang, tối dần ở chân | Gradient màu theo danh mục, viền tối nhẹ 4 góc |
| Khối thông tin (căn trái) | Nằm ở đáy trang | Pill loại · danh mục, tiêu đề, giờ, địa điểm nằm **giữa màn**; tên chủ buổi + mô tả ngắn nằm ở **góc dưới trái** |
| Cột nút bên phải (chủ buổi · số người · chia sẻ) | Góc dưới phải | Góc dưới phải (giống hệt) |

Dưới tên chủ buổi (ở cả hai bố cục) là mô tả của buổi, rút gọn còn tối đa 120 ký tự / 2 dòng; đọc đủ trong trang chi tiết.

Chạm vào vùng trống của trang để mở chi tiết (không có nút "Xem chi tiết" riêng); nút chia sẻ (biểu tượng hộp có mũi tên lên) để gửi buổi cho bạn bè.

## 1. Buổi của tôi (M-06)

### Yêu cầu chờ duyệt

- Khi có người xin vào buổi bạn tạo, đầu trang hiện dòng **"3 yêu cầu chờ duyệt"** và biểu tượng tab có số. Không có ai chờ thì cả hai đều ẩn.
- Chạm dòng đó để mở **Yêu cầu tham gia** của mọi buổi. Mỗi thẻ là một buổi, bên dưới là những người xin vào buổi đó kèm lời nhắn.
- **Duyệt** xử lý ngay; **Từ chối** hỏi lại trước. Xong thì người đó biến khỏi danh sách.
- Buổi đã đủ người thì không duyệt thêm được, vẫn từ chối được. Buổi đã huỷ hoặc đã qua giờ không hiện ở đây.
- Chạm tên buổi trên thẻ để mở trang chi tiết.
- Khi app đang mở, số này tự cập nhật mỗi phút. Chưa có thông báo khi app đóng.

Nhóm **Chờ duyệt** ở thanh phân đoạn là chuyện khác: các buổi **bạn** xin vào và đang đợi chủ buổi.

### Đọc một thẻ buổi

| Vị trí | Hiển thị | Ý nghĩa |
|---|---|---|
| Bên trái | Ảnh bìa (thumbnail). Buổi chưa có ảnh thì là ô màu theo danh mục, có chữ cái đầu của danh mục | Nhận ra buổi bằng hình |
| Dòng 1 | Tiêu đề (tối đa 2 dòng) | |
| Dòng 2 | Khu vực, ví dụ "Quận 3" | |
| Dòng 3 (đầu) | 👤 số người, ví dụ "2/4" | Đã có 2 người trên tổng 4 chỗ. Buổi còn mở và còn chỗ (vẫn tham gia được) thì số và icon **xanh lá**; đủ người, đã qua hoặc đã huỷ thì **trắng** như chữ thường. App không hiện nhãn "Đã đủ" |
| Dòng 3 (sau) | 🕘 giờ + ngày, ví dụ "20:00 21/12" (không có năm). Buổi không có giờ cố định hiện "Linh động" | Khi nào gặp |
| Cả thẻ | Ảnh phủ lớp tối, chữ mờ đi. Buổi đã huỷ thì tiêu đề còn bị **gạch ngang** | Buổi đã kết thúc: mờ + gạch ngang = **đã huỷ**, chỉ mờ = **đã qua giờ**. Không có nhãn chữ |

Thẻ không có khung nền bao quanh, các thẻ tách nhau bằng khoảng trống. Dòng 3 xếp như một bảng hai cột: cột số người rộng cố định, nên icon đồng hồ của các thẻ thẳng hàng từ trên xuống.

### Thao tác trên thẻ

- **Chạm bất cứ đâu** trên thẻ để mở trang chi tiết buổi.
- **Vuốt thẻ sang trái** để hiện nút **Vào chat** (nhóm Tôi tạo, Tham gia). Buổi đang chờ duyệt chưa có chat nên không vuốt được.
- Mỗi lúc chỉ một thẻ mở nút. Chạm vào thẻ, cuộn danh sách hoặc vuốt thẻ khác thì nút đóng lại.

Buổi đã huỷ vẫn vào chat được, nhưng chỉ đọc lại tin cũ.

### Lọc và tìm

- **Thanh phân đoạn** (một hàng, kiểu nút gạt của iOS): Tôi tạo · Tham gia · Chờ duyệt. Luôn chọn đúng một nhóm; số bên cạnh là số buổi trong nhóm.
- **Nút thời gian** (biểu tượng lịch, ngay dưới thanh): bấm mở menu Mọi lúc · Sắp tới · Đã qua; mục đang chọn có dấu tích. Nút hiện tên mục đang chọn.
- Kéo danh sách xuống để tải lại.
- Ô tìm từ khoá hiện mới đặt chỗ, chưa lọc.

## 1b. Chi tiết buổi (M-04)

- Ảnh bìa tràn viền ở đầu trang (ảnh có thể bị cắt bớt cho vừa khung), chân ảnh tan dần vào nền. Buổi có nhiều ảnh: vuốt trái/phải, chấm bên dưới tiêu đề cho biết đang ở ảnh nào.
- **Chạm vào ảnh** để mở trình xem toàn màn hình: ảnh hiện **trọn tỉ lệ gốc** trên nền đen, vuốt trái/phải giữa các ảnh, góc phải có bộ đếm (vd. 2/5), nút ✕ góc trái để đóng.
- **Nền cả trang hoà theo ảnh đang xem**; vuốt sang ảnh khác thì nền chuyển dần sang màu của ảnh đó. Buổi không có ảnh dùng màu của danh mục.
- **Dòng dưới tiêu đề** là trạng thái của bạn: vàng = đang chờ duyệt, xanh dương = đã tham gia, xám = buổi đã đóng. Khách thấy nút Xin tham gia, chủ buổi thấy nút Xem yêu cầu.
- **Thẻ lời rủ**: chủ buổi và mô tả. Mô tả dài thì chạm **Xem thêm**.
- **Thẻ thành viên**: số người, số chỗ còn, tên từng người; vòng nét đứt là chỗ còn trống.
- **Nút ba chấm** ở góc trên bên phải mở menu: Vào chat, Chia sẻ; chủ buổi có thêm Sửa buổi và Huỷ buổi này. Menu chỉ hiện việc bạn làm được.
- Trang này không dùng phông nền của người dùng; chỉ nút chính mang màu nhấn của phông.

## 2. Hồ sơ (M-09)

- Trang hiện tên, @username, ảnh đại diện, 3 thẻ số liệu (Đã tạo · Đã đi · Đang chờ), hàng **Phông nền** và bảng **Ảnh** (chưa có ảnh).
- **Bấm vào ảnh đại diện** để mở màn **Tài khoản & cài đặt** (mục 3).

### Đổi phông nền

- Hàng **Phông nền** có các ô tròn: Mặc định, Hải quỳ, Đại dương, Rêu, Hoàng hôn, các phông tự tạo, và nút **+**.
- Chạm một ô để đổi. Ô đang chọn có viền trắng; tên phông hiện dưới chữ "Phông nền".
- Phông nền đổi cả tông màu: nền gradient, màu thẻ, viền, icon và chữ phụ.
- Lựa chọn **chỉ lưu trên máy này**, không gửi lên server; cài lại app sẽ về Mặc định.
- Hiện phông nền áp dụng cho: **Hồ sơ**, **Tài khoản & cài đặt**, **Buổi của tôi**, **Chat**. Các màn khác vẫn giữ nền tối mặc định.
- **Nút chính** của cả app (Xem chi tiết, Đăng nhập, Tham gia, Lưu, nút gửi tin hình máy bay giấy ở Chat...) đổi màu theo màu nhấn của phông nền: Mặc định là lime, Hải quỳ hồng, Đại dương xanh, Rêu be, Hoàng hôn cam.

### Tạo phông nền riêng

1. Bấm **+** (hoặc bấm chữ "Phông nền").
2. Chọn **Màu trên** và **Màu dưới**; khung xem trước đổi theo.
3. Bấm **Dùng phông nền này**. Phông mới được thêm vào hàng và chọn luôn, tên là "Của tôi 1", "Của tôi 2"...
4. Lưu được tối đa **3 phông tự tạo**. Muốn xoá, **giữ lâu** vào phông đó rồi chọn Xoá. Xoá phông đang dùng thì app về Mặc định.

## 3. Tài khoản & cài đặt

Mở bằng cách bấm ảnh đại diện ở trang Hồ sơ. Nút quay lại ở góc trên bên trái.

| Mục | Hành động |
|---|---|
| Ảnh đại diện (nút +) | Mở **Sửa hồ sơ** |
| Nút bút chì cạnh tên | Mở **Sửa hồ sơ** |
| **Cài đặt** | Bấm để thu gọn / mở. Gồm Tài khoản, Chủ đề, Hiển thị, Thông báo, Quyền riêng tư |
| Cài đặt → Chủ đề | Quay về trang Hồ sơ để chọn phông nền |
| Các mục cài đặt khác | **Sắp có** |
| **Đăng xuất** (chữ đỏ) | Hỏi lại "Đăng xuất khỏi Together?", đồng ý thì về màn đăng nhập |

### Sửa hồ sơ

- Chạm ảnh để chọn ảnh từ thư viện rồi cắt vuông; **Xoá ảnh** để quay về chữ cái đầu của tên.
- Sửa **Tên hiển thị** (tối đa 50 ký tự) và **Giới thiệu** (tối đa 300 ký tự, để trống cũng được). @username là tên đăng nhập, không đổi được.
- Bấm **Lưu** ở góc trên bên phải. Đóng khi chưa lưu thì app hỏi lại.
