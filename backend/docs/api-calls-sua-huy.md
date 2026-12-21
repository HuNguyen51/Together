# Kết quả gọi API thật — Host sửa / huỷ buổi (F-14)

Chạy ngày 20/12/2026 trên backend Go build từ code này, nối vào PostgreSQL 16 đã chạy đủ `db/schema/*.sql` + `db/seed/*.sql`
(giống `db-init` của docker compose), gọi bằng một script Python nhỏ (`urllib`), riêng lần 75 gọi 2 request song song.
Token lấy bằng `POST /api/auth/login` với `an`, `binh`, `chi`, `demo` (mật khẩu `123456`).
Id plan mẫu được rút gọn: `…12` = `b0000000-0000-4000-8000-000000000012` (bài đã qua giờ trong seed).

Test đơn vị: `go test ./...` → `ok together/internal/domain` (`CanManagePlan`, `StatusForMembers`, `CheckCapacity`)
và `ok together/internal/usecase` (`PlanService.Update`, `PlanService.Cancel`: quyền, dữ liệu, ảnh, tin báo vào chat).

## Endpoint mới

| Method | Path | Ai gọi | Trả về |
|---|---|---|---|
| PATCH | `/api/plans/{id}` | chỉ host | 200 chi tiết plan (cùng dạng `GET /api/plans/{id}`) sau khi sửa |
| POST | `/api/plans/{id}/cancel` | chỉ host | 200 chi tiết plan, `status = CANCELLED`. Body `{ reason? }` không bắt buộc, ≤ 300 ký tự |

`GET /api/plans/{id}` có thêm `images[].key` để app gửi lại khi muốn giữ ảnh cũ lúc sửa.
Mã lỗi mới: `409 CAPACITY_BELOW_MEMBERS` khi giảm số chỗ xuống dưới số thành viên đã duyệt.

Sửa và huỷ chạy trong một transaction có `SELECT … FROM plans … FOR UPDATE` (cùng khoá với duyệt yêu cầu),
nên "duyệt người cuối" và "giảm số chỗ" bấm cùng lúc thì đúng một bên thành công (lần 75; chạy 4 lần thấy cả hai thứ tự).

## Tóm tắt

| # | Việc | Request | Ai gọi | Mong đợi | Thực tế |
|---|---|---|---|---|---|
| 1 | an tạo bài thử 2 chỗ | `POST /plans` | an | 201 | ✅ 201 |
| 2 | binh xin tham gia | `POST /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/join-requests` | binh | 201 | ✅ 201 |
| 3 | an duyệt binh (1/2) | `POST /join-requests/5ea9ab11-cffd-4327-b919-5cd691cabab7/approve` | an | 200 | ✅ 200 |
| 4 | an sửa tiêu đề + mô tả | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 5 | an gửi description rỗng → xoá mô tả | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 6 | an gửi kind = OPEN → bị bỏ qua, kind giữ nguyên | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 7 | binh (thành viên) sửa bài của an | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | binh | 403 `FORBIDDEN` | ✅ 403 |
| 8 | demo (người lạ) sửa bài của an | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | demo | 403 `FORBIDDEN` | ✅ 403 |
| 9 | tiêu đề chỉ có khoảng trắng | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 10 | danh mục lạ | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 11 | capacity = 0 | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 12 | bài có lịch: xoá địa chỉ | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 13 | bài có lịch: xoá giờ | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 14 | đổi giờ về quá khứ | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 15 | startAt sai định dạng | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 16 | JSON hỏng | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 17 | plan không tồn tại | `PATCH /plans/b0000000-0000-4000-8000-999999999999` | an | 404 `NOT_FOUND` | ✅ 404 |
| 18 | id sai định dạng | `PATCH /plans/abc` | an | 404 `NOT_FOUND` | ✅ 404 |
| 19 | không token | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | không token | 401 `UNAUTHORIZED` | ✅ 401 |
| 20 | giảm còn 1 chỗ = số thành viên → FULL | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 21 | chi xin vào khi đã FULL | `POST /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/join-requests` | chi | 409 `PLAN_FULL` | ✅ 409 |
| 22 | tăng lên 3 chỗ → OPEN lại | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 23 | chi xin vào lại được | `POST /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/join-requests` | chi | 201 | ✅ 201 |
| 24 | an duyệt chi (2/3) | `POST /join-requests/e4d3720c-be0b-49dc-b78f-9a46bbd7fe4b/approve` | an | 200 | ✅ 200 |
| 25 | giảm còn 1 chỗ khi đã có 2 thành viên | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 409 `CAPACITY_BELOW_MEMBERS` | ✅ 409 |
| 26 | đổi giờ + địa điểm | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 27 | binh đọc chat: có tin báo đổi giờ và địa điểm | `GET /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/messages` | binh | 200 | ✅ 200 |
| 28 | chỉ đổi tiêu đề: không báo thêm | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 29 | chat vẫn chỉ có 1 tin báo | `GET /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/messages` | binh | 200 | ✅ 200 |
| 30 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 31 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 32 | binh upload ảnh | `POST /plan-images` | binh | 201 | ✅ 201 |
| 33 | thêm 2 ảnh | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 34 | đổi thứ tự: ảnh 2 lên làm bìa | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 35 | không gửi imageKeys: ảnh giữ nguyên | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 36 | dùng ảnh binh upload | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 37 | trùng key | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 38 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 39 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 40 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 41 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 42 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 43 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 44 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 45 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 46 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 47 | an upload ảnh | `POST /plan-images` | an | 201 | ✅ 201 |
| 48 | 11 ảnh | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 49 | xoá ảnh 1, giữ ảnh 2 | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 50 | bỏ hết ảnh | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 200 | ✅ 200 |
| 51 | sửa bài đã qua giờ (…12) | `PATCH /plans/b0000000-0000-4000-8000-000000000012` | an | 409 `PLAN_CLOSED` | ✅ 409 |
| 52 | huỷ bài đã qua giờ (…12) | `POST /plans/b0000000-0000-4000-8000-000000000012/cancel` | an | 409 `PLAN_CLOSED` | ✅ 409 |
| 53 | binh huỷ bài của an | `POST /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/cancel` | binh | 403 `FORBIDDEN` | ✅ 403 |
| 54 | lý do dài 301 ký tự | `POST /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/cancel` | an | 400 `VALIDATION_ERROR` | ✅ 400 |
| 55 | demo xin vào (đang chờ) trước khi huỷ | `POST /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/join-requests` | demo | 201 | ✅ 201 |
| 56 | an huỷ kèm lý do | `POST /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/cancel` | an | 200 | ✅ 200 |
| 57 | binh đọc chat: có tin báo huỷ kèm lý do | `GET /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/messages` | binh | 200 | ✅ 200 |
| 58 | binh gửi tin sau khi huỷ | `POST /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/messages` | binh | 409 `PLAN_CLOSED` | ✅ 409 |
| 59 | binh xem chi tiết: CANCELLED, vẫn là MEMBER | `GET /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | binh | 200 | ✅ 200 |
| 60 | Khám phá không còn bài đã huỷ | `GET /plans?limit=50&area=Qu%E1%BA%ADn%201` | demo | 200 | ✅ 200 |
| 61 | Buổi của tôi (binh): bài nằm trong joined với CANCELLED | `GET /me/plans` | binh | 200 | ✅ 200 |
| 62 | Buổi của tôi (demo): yêu cầu đang chờ vẫn hiện, bài CANCELLED | `GET /me/plans` | demo | 200 | ✅ 200 |
| 63 | an duyệt demo sau khi huỷ | `POST /join-requests/4a9a231f-23cd-471a-bc6c-345368e8d1c3/approve` | an | 409 `PLAN_CLOSED` | ✅ 409 |
| 64 | huỷ lần hai | `POST /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/cancel` | an | 409 `PLAN_CLOSED` | ✅ 409 |
| 65 | sửa sau khi huỷ | `PATCH /plans/07fabf97-3960-4aaf-beec-baeffbf399ab` | an | 409 `PLAN_CLOSED` | ✅ 409 |
| 66 | demo xin vào bài đã huỷ | `POST /plans/07fabf97-3960-4aaf-beec-baeffbf399ab/join-requests` | chi | 409 `PLAN_CLOSED` | ✅ 409 |
| 67 | an tạo bài Tìm bạn không thành viên | `POST /plans` | an | 201 | ✅ 201 |
| 68 | bài Tìm bạn: thêm giờ + địa chỉ | `PATCH /plans/c54569fc-864d-4e44-ab9e-b5f2243c7e9c` | an | 200 | ✅ 200 |
| 69 | bài Tìm bạn: bỏ giờ + địa chỉ | `PATCH /plans/c54569fc-864d-4e44-ab9e-b5f2243c7e9c` | an | 200 | ✅ 200 |
| 70 | huỷ không gửi body | `POST /plans/c54569fc-864d-4e44-ab9e-b5f2243c7e9c/cancel` | an | 200 | ✅ 200 |
| 71 | an tạo bài thử chạy đua 2 chỗ | `POST /plans` | an | 201 | ✅ 201 |
| 72 | binh xin vào | `POST /plans/1cf49985-7cd1-49e0-b9cf-46cb34398583/join-requests` | binh | 201 | ✅ 201 |
| 73 | an duyệt binh (1/2) | `POST /join-requests/578cb990-58dc-46c6-9155-3d6924dd8308/approve` | an | 200 | ✅ 200 |
| 74 | chi xin vào | `POST /plans/1cf49985-7cd1-49e0-b9cf-46cb34398583/join-requests` | chi | 201 | ✅ 201 |
| 75 | Song song: an duyệt chi + giảm còn 1 chỗ | 2 request cùng lúc | an | đúng 1 cái thành công, memberCount ≤ capacity | ✅ duyệt 200, sửa 409 → 2/2 FULL |

Kết quả: **75/75 đạt**.

## Ví dụ request / response

```http
PATCH /api/plans/{id}
Authorization: Bearer <token của an>
Content-Type: application/json

{ "startAt": "2026-12-24T12:30:00Z", "address": "9 Pasteur, Q1" }
```
```json
// 200 — rút gọn
{ "id": "…", "kind": "SCHEDULED", "title": "Thử sửa/huỷ: cà phê sáng", "status": "OPEN",
  "address": "9 Pasteur, Q1", "startAt": "2026-12-24T12:30:00Z", "capacity": 3, "memberCount": 2,
  "images": [], "thumbnailUrl": null, "myRole": "HOST", "pendingCount": 0, "…": "…" }
```
Thành viên mở chat sẽ thấy một tin của host: `📌 Buổi vừa đổi giờ và địa điểm. Mọi người xem lại chi tiết nhé.`

```http
POST /api/plans/{id}/cancel
Authorization: Bearer <token của an>
Content-Type: application/json

{ "reason": "Trời mưa to quá" }
```
→ `200`, `status: "CANCELLED"`; chat có tin `❌ Buổi này đã bị huỷ.\nLý do: Trời mưa to quá`, sau đó không ai gửi tin được nữa (`409 PLAN_CLOSED`).

```json
// 409 — giảm còn 1 chỗ khi đã có 2 người được duyệt
{ "error": { "code": "CAPACITY_BELOW_MEMBERS", "message": "Capacity cannot be lower than the number of approved members" } }
```
