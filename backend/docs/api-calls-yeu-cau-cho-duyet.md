# Kết quả gọi API thật — Mọi yêu cầu đang chờ (M-14)

Chạy ngày 23/12/2026 bằng một script Python nhỏ (`urllib`) trên một stack Docker riêng build từ code này
(`API_PORT=3100 DB_PORT=5433 docker compose -p together-test up -d --build`), dữ liệu seed gốc.
Hợp đồng: [docs/03 — Mọi yêu cầu đang chờ của tôi](../../docs/03-api.md#mọi-yêu-cầu-đang-chờ-của-tôi--get-apimejoin-requests-).

## Tóm tắt (14/14 đạt)

"Đạt" gồm cả mã HTTP lẫn nội dung response đúng như cột Việc mô tả. Các dòng không ghi đường dẫn đều là `GET /me/join-requests`.

| # | Việc | Ai gọi | Mong đợi | Thực tế |
|---|---|---|---|---|
| 1 | Không có token | — | 401 UNAUTHORIZED | ✅ 401 UNAUTHORIZED |
| 2 | Dữ liệu mẫu: `total` bằng tổng số yêu cầu của mọi nhóm | an | 200 | ✅ 200 |
| 3 | Mỗi yêu cầu có tên người xin, mỗi nhóm có buổi của chính mình | an | 200 | ✅ 200 |
| 4 | Người khác chỉ thấy yêu cầu vào buổi của họ | binh | 200 | ✅ 200 |
| 5 | Chưa ai xin vào → `{ total: 0, items: [] }` | demo | 200 | ✅ 200 |
| 6 | Hai buổi, 4 yêu cầu: buổi có giờ đứng trước, trong nhóm cũ nhất trước | demo | 200 | ✅ 200 |
| 7 | Người lạ duyệt yêu cầu | binh | 403 FORBIDDEN | ✅ 403 FORBIDDEN |
| 8 | Duyệt → buổi 1 chỗ thành `FULL` | demo | 200 | ✅ 200 |
| 9 | Buổi đã đủ vẫn còn trong danh sách, yêu cầu vừa duyệt biến mất | demo | 200 | ✅ 200 |
| 10 | Duyệt thêm vào buổi đã đủ | demo | 409 PLAN_FULL | ✅ 409 PLAN_FULL |
| 11 | Từ chối người còn lại | demo | 200 | ✅ 200 |
| 12 | Hết người chờ → buổi đó biến khỏi danh sách | demo | 200 | ✅ 200 |
| 13 | Huỷ buổi còn người chờ | demo | 200 | ✅ 200 |
| 14 | Buổi đã huỷ không còn trong danh sách | demo | 200 | ✅ 200 |

## Response mẫu (`an`)

```json
{
  "total": 1,
  "items": [
    {
      "plan": {
        "id": "b0000000-0000-4000-8000-000000000001",
        "kind": "SCHEDULED",
        "title": "Cà phê tối thứ 7",
        "description": "Ngồi cà phê nói chuyện linh tinh, ai mới tới thành phố cũng được.",
        "category": "coffee",
        "area": "Quận 1",
        "address": "123 Lê Lợi, Q1",
        "startAt": "2026-12-25T13:00:00Z",
        "capacity": 3,
        "memberCount": 1,
        "status": "OPEN",
        "thumbnailUrl": "http://localhost:3100/uploads/seed/coffee-1.jpg",
        "host": {
          "id": "a0000000-0000-4000-8000-000000000001",
          "displayName": "An Nguyễn",
          "avatarUrl": null
        }
      },
      "requests": [
        {
          "id": "c0000000-0000-4000-8000-000000000002",
          "status": "PENDING",
          "message": "Mình mới chuyển tới Q1, đi chung được không?",
          "createdAt": "2026-12-23T04:21:56Z",
          "user": {
            "id": "a0000000-0000-4000-8000-000000000003",
            "displayName": "Chi Lê",
            "avatarUrl": null
          }
        }
      ]
    }
  ]
}
```
