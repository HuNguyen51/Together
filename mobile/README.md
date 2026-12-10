# Together — Mobile (Expo / React Native)

App điện thoại của Together, viết bằng Expo SDK 58 + React Native, giao diện ưu tiên Liquid Glass trên iOS.
App gọi API thật từ [`../backend`](../backend/README.md), nên cần chạy backend trước.

## Cần cài

- Node.js bản LTS và npm
- Một trong các cách chạy app:
  - **Expo Go** trên điện thoại thật (App Store / Google Play), nhanh nhất
  - **iOS Simulator** (cần Xcode, chỉ trên macOS)
  - **Android Emulator** (cần Android Studio)
- Backend đang chạy: `cd ../backend && docker compose up -d --build`

## Chạy lần đầu

```bash
cd mobile
npm install
cp .env.example .env
```

Mở `.env` và đặt địa chỉ API:

| Chạy trên | `EXPO_PUBLIC_API_URL` |
|---|---|
| Điện thoại thật (Expo Go) | `http://<IP-LAN-của-máy-tính>:3000/api` |
| iOS Simulator | `http://localhost:3000/api` |
| Android Emulator | `http://10.0.2.2:3000/api` |

Trên điện thoại thật, `localhost` là chính điện thoại, nên phải dùng IP LAN của máy tính (macOS: `ipconfig getifaddr en0`) và hai máy phải chung Wi-Fi. Không có `.env` thì app dùng `http://localhost:3000/api`.

Rồi chạy:

```bash
npx expo start
```

Quét mã QR bằng Camera (iOS) hoặc Expo Go (Android), hoặc bấm `i` để mở iOS Simulator, `a` để mở Android Emulator.
Mỗi lần sửa `.env` phải tắt và chạy lại `npx expo start` (thêm `-c` để xoá cache nếu giá trị cũ vẫn còn).

## Tài khoản mẫu

Dữ liệu mẫu của backend có sẵn các tài khoản `an`, `binh`, `chi`, `demo`, `minhanh`, `giabao`, ... cùng mật khẩu `123456`.
Thử luồng chính bằng hai tài khoản: một người đăng buổi, người kia xin tham gia, người đăng duyệt, rồi cả hai vào chat.

## Lệnh hay dùng

| Việc | Lệnh |
|---|---|
| Chạy dev server | `npx expo start` |
| Chạy và xoá cache Metro | `npx expo start -c` |
| Kiểm tra lint | `npx expo lint` |
| Kiểm tra kiểu TypeScript | `npx tsc --noEmit` |
| Thêm thư viện (đúng phiên bản theo SDK) | `npx expo install <tên-gói>` |
| Kiểm tra cấu hình, phiên bản | `npx expo-doctor` |

Thêm thư viện có code native ngoài bộ có sẵn của Expo Go thì phải dùng development build: `npx expo run:ios` hoặc `npx expo run:android`.

## Cấu trúc thư mục

```
src/
  app/              Màn hình (expo-router, mỗi file là một route)
    (auth)/         Đăng nhập, đăng ký
    (tabs)/         Khám phá, Tạo buổi, Buổi của tôi, Hồ sơ
    plans/          Tạo buổi, chi tiết buổi, xin tham gia, duyệt yêu cầu, chat
  components/       Thành phần giao diện dùng chung (GlassSurface, PlanCard, ...)
  hooks/            Hook gọi API bằng TanStack Query (usePlans, useMessages, ...)
  services/         Gọi HTTP (axios) và lưu token (expo-secure-store)
  context/          Trạng thái đăng nhập
  constants/        Cấu hình (config.ts), màu sắc (theme.ts), mọi chuỗi chữ (strings.ts)
  types/  utils/    Kiểu dữ liệu và hàm tiện ích
```

Quy tắc giao diện (Liquid Glass) nằm trong [`.claude/rules`](.claude/rules). Đặc tả màn hình và API ở [`../docs`](../docs/README.md).

## Lỗi hay gặp

| Hiện tượng | Cách xử lý |
|---|---|
| App báo không kết nối được server | Kiểm tra backend đang chạy (`curl http://localhost:3000/api/health`), IP trong `.env` đúng, điện thoại và máy tính chung Wi-Fi |
| Sửa `.env` mà không thấy đổi | Chạy lại `npx expo start -c` |
| Ảnh buổi đi chơi không hiện | Gọi API bằng đúng host mà điện thoại truy cập được (IP LAN), backend tự ghép URL ảnh theo host đó |
