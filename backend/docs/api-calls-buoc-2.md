# Kết quả gọi API thật — Bước 2 (Tài khoản)

Chạy ngày 08/12/2026 trên backend Go đang chạy bằng `docker compose up -d --build` (cổng 3000), gọi bằng `curl`.
Token trong kết quả được cắt ngắn. Tài khoản `hung_test` là tài khoản thử, xoá bằng:
`docker compose exec db psql -U together -c "DELETE FROM users WHERE username='hung_test';"`

## Tóm tắt

| # | Request | Mong đợi | Thực tế |
|---|---|---|---|
| 1 | `GET /api/health` | 200 | ✅ 200 |
| 2 | `POST /api/auth/register` (mới) | 201 + token | ✅ 201 |
| 3 | `POST /api/auth/register` (trùng) | 409 `USERNAME_TAKEN` | ✅ 409 |
| 4 | `POST /api/auth/register` (mật khẩu 3 ký tự) | 400 `VALIDATION_ERROR` | ✅ 400 |
| 5 | `POST /api/auth/login` (an / 123456) | 200 + token | ✅ 200 |
| 6 | `POST /api/auth/login` (sai mật khẩu) | 401 `UNAUTHORIZED` | ✅ 401 |
| 7 | `GET /api/me` (token vừa đăng ký) | 200 | ✅ 200 |
| 8 | `GET /api/me` (token của an) | 200 | ✅ 200 |
| 9 | `GET /api/me` (không token) | 401 | ✅ 401 |
| 10 | `GET /api/me` (token sai) | 401 | ✅ 401 |
| 11 | `GET /api/khong-co` | 404 `NOT_FOUND` | ✅ 404 |

Test đơn vị: `go test ./...` → `ok together/internal/usecase`.

## Chi tiết từng lần gọi

### 1. Health

```http
GET /api/health
```

Kết quả: **HTTP 200**

```json
{
  "status": "ok"
}
```

### 2. Đăng ký tài khoản mới

```http
POST /api/auth/register
Content-Type: application/json

{"username":"hung_test","password":"123456","displayName":"Hưng Test"}
```

Kết quả: **HTTP 201**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs…",
  "user": {
    "id": "d6905a81-9bf1-47a7-8cd9-2673794800e0",
    "username": "hung_test",
    "displayName": "Hưng Test",
    "bio": null,
    "avatarUrl": null
  }
}
```

### 3. Đăng ký trùng username

```http
POST /api/auth/register
Content-Type: application/json

{"username":"hung_test","password":"123456","displayName":"Hưng Test"}
```

Kết quả: **HTTP 409**

```json
{
  "error": {
    "code": "USERNAME_TAKEN",
    "message": "Username is already taken"
  }
}
```

### 4. Đăng ký sai dữ liệu (mật khẩu quá ngắn)

```http
POST /api/auth/register
Content-Type: application/json

{"username":"x1","password":"123","displayName":"X"}
```

Kết quả: **HTTP 400**

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "password must be 6-72 characters"
  }
}
```

### 5. Đăng nhập tài khoản mẫu an

```http
POST /api/auth/login
Content-Type: application/json

{"username":"an","password":"123456"}
```

Kết quả: **HTTP 200**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIs…",
  "user": {
    "id": "a0000000-0000-4000-8000-000000000001",
    "username": "an",
    "displayName": "An Nguyễn",
    "bio": "Mê cà phê và đi bộ buổi tối.",
    "avatarUrl": null
  }
}
```

### 6. Đăng nhập sai mật khẩu

```http
POST /api/auth/login
Content-Type: application/json

{"username":"an","password":"sai-mat-khau"}
```

Kết quả: **HTTP 401**

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Invalid username or password"
  }
}
```

### 7. GET /me bằng token của tài khoản vừa đăng ký

```http
GET /api/me
Authorization: Bearer <token>
```

Kết quả: **HTTP 200**

```json
{
  "id": "d6905a81-9bf1-47a7-8cd9-2673794800e0",
  "username": "hung_test",
  "displayName": "Hưng Test",
  "bio": null,
  "avatarUrl": null
}
```

### 8. GET /me bằng token của an

```http
GET /api/me
Authorization: Bearer <token>
```

Kết quả: **HTTP 200**

```json
{
  "id": "a0000000-0000-4000-8000-000000000001",
  "username": "an",
  "displayName": "An Nguyễn",
  "bio": "Mê cà phê và đi bộ buổi tối.",
  "avatarUrl": null
}
```

### 9. GET /me không có token

```http
GET /api/me
```

Kết quả: **HTTP 401**

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Unauthorized"
  }
}
```

### 10. GET /me với token sai

```http
GET /api/me
Authorization: Bearer <token>
```

Kết quả: **HTTP 401**

```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "Unauthorized"
  }
}
```

### 11. Đường không tồn tại

```http
GET /api/khong-co
```

Kết quả: **HTTP 404**

```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Not found"
  }
}
```

