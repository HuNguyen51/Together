# 06 — Lộ trình làm để có demo nhanh

**Nguyên tắc:** làm theo **lát cắt dọc**. Mỗi bước gồm cả DB + API + màn hình, và kết thúc bằng một thứ **bấm được trên điện thoại**. Không làm hết backend rồi mới làm app.

Thời gian ước lượng cho 1 người làm bán thời gian, chỉ để cảm nhận độ lớn.

## Tổng quan

| Bước | Tên | Kết quả cuối bước | Ước lượng |
|---|---|---|---|
| 1 | Khung dự án | App mở được trên điện thoại, gọi được `/api/health` | 0.5–1 ngày |
| 2 | Tài khoản | Đăng ký, đăng nhập, mở lại app vẫn đăng nhập, đăng xuất | 1–2 ngày |
| 3 | Đăng & xem bài | Tạo bài (2 loại), thấy trong Khám phá, mở chi tiết | 2–3 ngày |
| 4 | Tham gia | Xin tham gia, host duyệt/từ chối, Buổi của tôi, tự `FULL` | 2–3 ngày |
| 5 | Chat | Host + thành viên nhắn tin trong plan (polling) | 1–2 ngày |
| ⭐ | **DEMO được** | Toàn bộ vòng ở [01 §1](01-scope.md#1-mục-tiêu-bản-demo) | **~1.5–2 tuần** |
| 6 | Hoàn thiện | Lọc/tìm, sửa/huỷ bài, rút yêu cầu/rời, sửa hồ sơ, danh sách chat | 2–3 ngày |

## Bước 1 — Khung dự án

**Backend**
- [x] Tạo `backend/` bằng Go (module `together`), Clean Architecture: `cmd/api`, `internal/{domain,usecase,adapter,config}` ([05 §3](05-architecture.md#3-cấu-trúc-repo)).
- [x] `docker-compose.yml` 3 service `db` → `db-init` → `api`; `.env.example` có `POSTGRES_*`, `DB_PORT`, `API_PORT`, `JWT_SECRET`, `PUBLIC_BASE_URL`.
- [x] Schema bằng file SQL trong `db/schema/` (khai báo đủ bảng ngay từ đầu, [02](02-data-model.md)), `db-init` chạy bằng `db/run.sh` mỗi lần `docker compose up`.
- [x] `GET /api/health` (ping DB).
- [x] Đổi lỗi chung trả đúng dạng `{ error: { code, message } }` (`adapter/http/errors.go`).

**Mobile**
- [x] Tạo app Expo với expo-router (route trong `src/app/`).
- [x] Theme tối trong `src/constants/theme.ts`, quy tắc Liquid Glass ở `mobile/.claude/rules/`.
- [x] `src/services/api.ts`: một axios instance gắn base URL + token, 401 thì đăng xuất.
- [x] Điện thoại gọi được API thật qua IP LAN (`EXPO_PUBLIC_API_URL`).

✅ **Xong khi:** điện thoại hiện "OK" từ API thật.

## Bước 2 — Tài khoản

- [x] API: `POST /auth/register`, `POST /auth/login`, `GET /me`, middleware JWT.
- [x] App: M-01, M-02; lưu token vào secure-store; `_layout` đọc token để chọn vào `(auth)` hay `(tabs)`.
- [x] App: 3 tab rỗng + M-09 hiện tên và nút Đăng xuất.
- [x] Seed: 3 user mẫu.

✅ **Xong khi:** đăng ký → vào tab → tắt app mở lại vẫn ở trong → đăng xuất về màn đăng nhập.

## Bước 3 — Đăng & xem bài (lõi của demo)

- [x] API: `POST /plans`, `GET /plans` (chưa cần lọc), `GET /plans/:id` (có `myRole`, `members`).
- [x] Kiểm tra: `SCHEDULED` bắt buộc `address` + `startAt` tương lai.
- [x] App: M-03 (danh sách + kéo tải lại + nút "+"), M-05 (form 2 loại), M-04 (chi tiết, chưa cần nút tham gia).
- [x] Seed: ~10 plan mẫu đủ 2 loại (có 19: 13 bài mẫu, gồm 1 bài đã qua giờ và 1 bài đã huỷ để thử bộ lọc, cộng 6 bài chuyển từ mock của mobile).

Kết quả gọi thử API ở `backend/docs/api-calls-buoc-3.md`. App đã bỏ dữ liệu giả, luôn gọi API thật. Còn cần thử trên điện thoại: A tạo bài, B thấy trong Khám phá.

✅ **Xong khi:** user A tạo bài trên máy, user B (máy khác hoặc đăng nhập lại) thấy bài đó trong Khám phá.

## Bước 4 — Tham gia

- [x] API: gửi yêu cầu, host xem yêu cầu, duyệt (**transaction + `FOR UPDATE`**, xem [03](03-api.md#duyệt--post-apijoin-requestsidapprove)), từ chối, `GET /me/plans`.
- [x] Partial unique index cho R-02 (đã có từ bước 1 trong `db/schema/03_join_requests.sql`).
- [x] App: nút chính ở M-04 theo `myRole`; M-07 cho host; M-06 Buổi của tôi.
- [x] Sau khi gửi/duyệt: làm mới dữ liệu liên quan (TanStack Query `invalidateQueries`).

Kết quả gọi thử API ở `backend/docs/api-calls-buoc-4.md` (32/32 đạt, gồm thử duyệt 2 yêu cầu cùng lúc trên bài 1 chỗ). Thêm `pendingCount` vào chi tiết plan và mã lỗi `REQUEST_NOT_PENDING` (đã ghi ở [03](03-api.md)). App mới kiểm bằng `tsc`, `lint`, `expo export`; còn cần thử trên 2 điện thoại theo kịch bản dưới.

✅ **Xong khi:** B xin vào → A thấy yêu cầu → A duyệt → B thấy mình là thành viên; duyệt đủ người thì bài hiện "Đã đủ".

## Bước 5 — Chat

- [x] API: `GET /plans/:id/messages?after=`, `POST /plans/:id/messages`; chỉ host + thành viên (R-05). Gửi vào plan đã huỷ → `PLAN_CLOSED` (R-07).
- [x] App: M-08, `refetchInterval: 3000` khi đang mở màn; tự cuộn xuống tin mới nhất.
- [x] Lối vào chat từ M-04 và M-06.

Kết quả gọi thử API ở `backend/docs/api-calls-buoc-5.md` (25/25 đạt). Hợp đồng ở [03 — Tin nhắn](03-api.md#tin-nhắn-bước-5).
App: M-08 là danh sách thường, tự cuộn xuống đáy khi mở màn / khi mình gửi / khi có tin mới lúc đang ở gần đáy (đang đọc tin cũ thì giữ chỗ). Không dùng `inverted` vì trên iOS 26 nó lật hiệu ứng mờ mép của header xuống đáy, làm mờ các tin mới; polling dừng khi rời màn (`useIsFocused`) và khi bị `403/404`.
M-04: host có "Vào chat" (nút phụ, cạnh "Xem yêu cầu"), thành viên có "Vào chat" là nút lime. M-06: dòng ở nhóm Tôi tạo / Tôi tham gia có nút chat tròn.
App mới kiểm bằng `tsc`, `eslint` (trừ nhóm luật `import/*` không chạy được trên máy kiểm), `expo export`; còn cần thử trên 2 máy theo kịch bản dưới.

✅ **Xong khi:** A và B nhắn qua lại trên 2 máy, tin hiện ra trong vài giây.

## Ảnh của plan (F-16)

- [x] Docs: bảng `plan_images` ([02](02-data-model.md)), hợp đồng API ([03 §4](03-api.md#4-ảnh-của-plan-f-16)), màn hình ([04](04-screens.md)).
- [x] API: `POST /api/plan-images` (multipart, ≤ 5 MB, JPEG/PNG/WebP), `imageKeys` khi tạo plan (≤ 10, key đầu là thumbnail), `thumbnailUrl` + `images` khi đọc, phục vụ ảnh ở `/uploads/...` (lưu trên volume `uploads`).
- [x] Seed: 15 ảnh mẫu (ảnh minh hoạ tự vẽ, có chữ "Ảnh mẫu") cho 7 plan; các plan khác không ảnh.
- [x] App: chọn tối đa 10 ảnh ở M-05 (thu nhỏ 1600px JPEG trước khi gửi, upload ngay khi chọn, đổi ảnh bìa, xoá, thử lại); M-03 card có thumbnail + gradient đen dần ở chân; M-04 băng ảnh vuốt trái/phải; M-06 dòng có thumbnail.

Kết quả gọi thử API ở `backend/docs/api-calls-anh-plan.md` (27/27 đạt). App đã qua `tsc`, `lint`, `expo export`; còn cần thử trên giả lập iOS và điện thoại thật: tạo bài có 2–3 ảnh, mở lại ở máy khác thấy thumbnail và vuốt được ảnh.

## ⭐ Mốc DEMO

Kịch bản demo 3 phút với 2 điện thoại:
1. Máy A đăng nhập `an`, tạo bài "Cà phê tối thứ 7, Quận 1, cần 2 người".
2. Máy B đăng nhập `binh`, thấy bài ở Khám phá, mở ra, xin tham gia.
3. Máy A vào Buổi của tôi → Yêu cầu → Duyệt.
4. Máy B thấy nút "Vào chat"; hai bên nhắn tin.
5. (Tuỳ chọn) Máy B tạo một bài "Tìm bạn đi chơi" để giới thiệu loại thứ hai.

## Bước 6 — Hoàn thiện (sau demo, làm theo thứ tự nào cũng được)

- [ ] Lọc theo khu vực / danh mục / loại, tìm theo từ khoá (F-12).
- [x] Sửa / huỷ bài (F-14). API `PATCH /plans/:id`, `POST /plans/:id/cancel` ([03](03-api.md#sửa-plan--patch-apiplansid-f-14)), kết quả gọi thật ở `backend/docs/api-calls-sua-huy.md` (75/75 đạt, gồm thử duyệt người cuối và giảm số chỗ cùng lúc). App: M-10 Sửa (form chung với M-05), M-11 sheet xác nhận huỷ, M-04 hiện trạng thái đã huỷ. App mới kiểm bằng `tsc`, `eslint`, `expo export`; còn cần thử trên 2 máy: A sửa giờ → B thấy tin báo trong chat; A huỷ → B thấy "Đã huỷ" ở Buổi của tôi và không gửi tin được.
- [ ] Rút yêu cầu, rời khỏi buổi (F-22).
- [x] Sửa hồ sơ: tên, giới thiệu, ảnh đại diện (F-04). API `PATCH /me` ([03](03-api.md#sửa-hồ-sơ--patch-apime--f-04)), kết quả gọi thật ở `backend/docs/api-calls-sua-ho-so.md`. App: M-13, mở từ Tài khoản. Đã thử tay trên giả lập iPhone 17 (iOS 26.5); chưa thử Android.
- [x] Yêu cầu chờ duyệt của mọi buổi ở một chỗ (F-24). API `GET /me/join-requests` ([03](03-api.md#mọi-yêu-cầu-đang-chờ-của-tôi--get-apimejoin-requests-)), kết quả gọi thật ở `backend/docs/api-calls-yeu-cau-cho-duyet.md` (14/14 đạt). App: dòng nhắc và số trên tab ở M-06, màn M-14. Đã thử tay trên giả lập iPhone 17 Pro (iOS 26.5); chưa thử Android. Chưa có thông báo đẩy.
- [ ] Danh sách chat (F-31).
- [ ] Trạng thái tải / rỗng / lỗi cho mọi màn ([04 §3](04-screens.md#3-trạng-thái-màn-hình-cần-có)).

## Sau bản demo

Khi muốn đưa cho người dùng thật, thứ tự nên thêm:

1. **An toàn tối thiểu:** báo cáo + chặn người dùng, liên kết số điện thoại (OTP).
2. **Ẩn địa chỉ** với người chưa được duyệt (chỉ thành viên đã duyệt mới thấy địa chỉ chữ đầy đủ).
3. **Push notification** khi có yêu cầu mới / được duyệt / tin nhắn mới.
4. Bản đồ và tìm theo khoảng cách (PostGIS).
5. Check-in, đánh giá, Trust Score.
6. Kiểm duyệt & back-office.
