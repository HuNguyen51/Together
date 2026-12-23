# 05 — Kiến trúc & cách chạy

## 1. Tổng thể

```mermaid
flowchart LR
    App[Mobile App<br/>Expo + React Native] -->|HTTP JSON| API[API<br/>Go]
    API -->|SQL qua pgx| DB[(PostgreSQL 17)]
    API -->|đọc/ghi file| Files[(Ảnh plan<br/>volume uploads)]
    App -.->|GET /uploads/... tải ảnh qua URL| API
```

Cả backend chạy bằng **Docker Compose** với 3 service: `db` (PostgreSQL) → `db-init` (chạy các file SQL rồi thoát) → `api` (Go, cổng 3000). Máy dev không cần cài Go.

Ảnh plan (F-16) lưu trên ổ đĩa của API (Docker volume `uploads`, mount vào `/data/uploads`) qua interface `usecase.FileStorage`; DB chỉ giữ đường dẫn tương đối. Khi cần lên production: viết adapter mới (S3/R2 + CDN) trong `internal/adapter/storage` và đổi một dòng trong `main.go`, hợp đồng API cho mobile không đổi (vẫn chỉ là URL). Chi tiết ở [03 §4](03-api.md#4-ảnh-của-plan-f-16).

Ba khối, không hơn. Không có Redis, Worker, Chat Gateway (WebSocket), Back-office, Object Storage riêng, PostGIS, hay dịch vụ ngoài (SMS, eKYC, bản đồ, push).

## 2. Công nghệ đang dùng

### Backend

| Phần | Đang dùng | Ghi chú |
|---|---|---|
| Ngôn ngữ | **Go 1.26** (`backend/go.mod`) | Build thành một file chạy, image cuối là `alpine` |
| HTTP | Thư viện chuẩn `net/http` (`http.ServeMux` có method + path pattern, ví dụ `GET /api/plans/{id}`) | Không dùng framework |
| Truy cập DB | **pgx v5** (`pgxpool`) + SQL viết tay | Không ORM |
| Schema DB | File SQL trong `db/schema/` + dữ liệu mẫu trong `db/seed/`, chạy bằng `db/run.sh` | Không có công cụ migration; mọi file chạy lại được nhiều lần |
| Kiểm tra đầu vào | Viết tay trong `domain` / `usecase`, trả `domain.ValidationError` → `400 VALIDATION_ERROR` | Không dùng thư viện validate |
| Băm mật khẩu | bcrypt (`golang.org/x/crypto/bcrypt`) | |
| Token | JWT (`github.com/golang-jwt/jwt/v5`) | Một token sống 30 ngày, không refresh |
| Log | `log/slog` | |
| Database | **PostgreSQL 17** (`postgres:17-alpine`) | Extension `pgcrypto` để seed mật khẩu băm sẵn |

### Mobile

| Phần | Đang dùng | Ghi chú |
|---|---|---|
| Nền tảng | **Expo SDK 58** + React Native 0.88, React 19, TypeScript | Chạy được bằng Expo Go |
| Điều hướng | **expo-router** (route theo file trong `src/app/`), thanh tab `NativeTabs` | iOS 26 tự có Liquid Glass, Android dùng Material |
| Gọi API | **axios** (một instance trong `src/services/api.ts`, tự gắn token, 401 → đăng xuất) + **TanStack Query** | `refetchInterval` cho chat polling, `invalidateQueries` sau khi gửi / duyệt |
| Lưu token | **expo-secure-store** (`src/utils/tokenStorage.ts`) | Keychain / Keystore |
| Giao diện | `StyleSheet` + token trong `src/constants/theme.ts` (giao diện tối "Cinematic Night"), **ưu tiên Liquid Glass** qua `expo-glass-effect` | Quy tắc bắt buộc ở `mobile/.claude/rules/liquid-glass-rule.md` |
| Ảnh | `expo-image`, `expo-image-picker`, `expo-image-manipulator` (thu nhỏ trước khi upload), `expo-linear-gradient` | |

> Cài thư viện Expo luôn bằng `npx expo install <tên>` để đúng phiên bản với SDK. API của Expo đổi theo từng SDK, đọc docs đúng phiên bản (xem `mobile/AGENTS.md`).

## 3. Cấu trúc repo

Hai thư mục code riêng, **không monorepo**:

```
Together/
├── docs/        # bộ tài liệu này
├── backend/     # API Go + SQL + docker-compose
└── mobile/      # app Expo
```

### Backend — Clean Architecture gọn

Mỗi vòng là một package, phụ thuộc chỉ đi vào trong.

```
backend/
├── docker-compose.yml          # db → db-init → api
├── Dockerfile                  # build 2 tầng: golang:1.26-alpine → alpine
├── .env.example                # POSTGRES_*, DB_PORT, API_PORT, JWT_SECRET, PUBLIC_BASE_URL
├── cmd/api/main.go             # Vòng 4: đọc config, mở DB, nối mọi lớp, chạy server, tắt êm
├── internal/
│   ├── domain/                 # Vòng 1: struct + quy tắc nghiệp vụ + lỗi có mã; chỉ import thư viện chuẩn
│   │   └── user.go, plan.go, join_request.go, message.go, image.go, errors.go
│   ├── usecase/                # Vòng 2: việc app làm + interface nó cần (ports.go)
│   │   └── auth.go, plan.go, join_request.go, message.go, image.go, ports.go
│   ├── adapter/                # Vòng 3
│   │   ├── http/               # router.go, *_handler.go, middleware.go (JWT, log), dto.go (JSON), errors.go (lỗi → HTTP)
│   │   ├── postgres/           # *_repo.go: hiện thực repository bằng pgx
│   │   ├── security/           # bcrypt.go, jwt.go
│   │   └── storage/            # disk.go: lưu ảnh trên ổ đĩa (hiện thực usecase.FileStorage)
│   └── config/config.go        # đọc biến môi trường
├── db/
│   ├── schema/                 # 00_extensions … 05_plan_images.sql: bảng, ràng buộc, index
│   ├── seed/                   # 00_users … 04_plan_images.sql + images/ (ảnh mẫu)
│   └── run.sh                  # chạy schema/ rồi seed/ theo thứ tự tên file, chép ảnh mẫu
└── docs/                       # kết quả gọi thử API từng bước (api-calls-*.md)
```

Quy tắc:
- `domain` không import gì của dự án. `usecase` chỉ import `domain`. Adapter import `usecase` + `domain`. Chỉ `main.go` biết mọi thứ.
- Interface do bên dùng khai báo (`usecase/ports.go`), adapter hiện thực.
- Struct JSON chỉ nằm ở `adapter/http/dto.go`; domain không có tag JSON.
- File SQL phải chạy lại được nhiều lần (`IF NOT EXISTS`, seed có ID cố định + `ON CONFLICT DO NOTHING`).
- Test đặt cạnh code (`*_test.go`), usecase test bằng repository giả, không cần DB.

Thêm tính năng mới: thêm `usecase/<tên>.go` (+ interface trong `ports.go`), `adapter/postgres/<tên>_repo.go`, `adapter/http/<tên>_handler.go`, rồi nối trong `main.go` và `router.go`.

### Mobile

```
mobile/
├── app.json                    # tên app, scheme "together", plugin expo-router / secure-store / image-picker
├── .env.example                # EXPO_PUBLIC_API_URL
├── .claude/rules/liquid-glass-rule.md   # quy tắc giao diện, đọc trước khi sửa UI
└── src/
    ├── app/                    # expo-router: mỗi file = 1 màn hình
    │   ├── _layout.tsx         # QueryClientProvider, AuthProvider, Stack.Protected theo trạng thái đăng nhập
    │   ├── (auth)/login.tsx            # M-01
    │   ├── (auth)/register.tsx         # M-02
    │   ├── (tabs)/_layout.tsx          # NativeTabs: 3 tab (route create để ẩn)
    │   ├── (tabs)/index.tsx            # M-03 Khám phá
    │   ├── (tabs)/my-plans.tsx         # M-06
    │   ├── (tabs)/profile.tsx          # M-09
    │   ├── (tabs)/create.tsx           # route giữ chỗ (tab ẩn), tới đây thì về Khám phá
    │   ├── account.tsx                 # M-12
    │   ├── edit-profile.tsx            # M-13
    │   ├── plans/new.tsx               # M-05
    │   ├── plans/[id]/index.tsx        # M-04
    │   ├── plans/[id]/join.tsx         # sheet nhập lời nhắn khi xin tham gia
    │   ├── plans/[id]/requests.tsx     # M-07
    │   └── plans/[id]/chat.tsx         # M-08
    ├── services/               # api.ts (axios + token) + 1 file/nhóm endpoint (authService, planService, …)
    ├── hooks/                  # hook TanStack Query (usePlans, usePlan, useMessages, …) + queryKeys.ts
    ├── components/             # PlanCard, PlanRow, GlassSurface, PrimaryButton, TextField, StateViews, …
    ├── context/AuthContext.tsx # trạng thái đăng nhập
    ├── constants/              # config.ts (API_URL), theme.ts (màu, chữ, khoảng cách), strings.ts (chữ tiếng Việt)
    ├── types/                  # kiểu dữ liệu API
    └── utils/                  # tokenStorage, formatPlan, prepareImage, errorMessage, …
```

## 4. Quy ước

| Quy ước | Áp dụng |
|---|---|
| Tên trong code bằng tiếng Anh, chữ hiển thị tiếng Việt | ✅ |
| Chuỗi hiển thị để chung một chỗ: `mobile/src/constants/strings.ts` | ✅ (muốn đa ngôn ngữ thì thay file này bằng thư viện i18n) |
| `StyleSheet`, giao diện tối, token màu trong `theme.ts` | ✅ |
| Ưu tiên thành phần native + Liquid Glass, có fallback cho iOS cũ / Android | ✅ (xem `liquid-glass-rule.md`) |
| Cài thư viện Expo bằng `npx expo install` | ✅ |
| Backend Clean Architecture 4 vòng | ✅ (gọn, không tách thêm package "entity/model/mapper") |
| Idempotency, rate limit, trace id | ❌ để sau |

## 5. Cách chạy local

### Backend
```bash
cd backend
cp .env.example .env              # không bắt buộc, thiếu .env thì dùng giá trị mặc định
docker compose up -d --build      # db → db-init (tạo bảng + seed) → api
curl http://localhost:3000/api/health   # {"status":"ok"}
```

| Việc | Lệnh |
|---|---|
| Xem log API | `docker compose logs -f api` |
| Build lại sau khi sửa code | `docker compose up -d --build api` |
| Chạy lại các file SQL | `docker compose run --rm db-init` |
| Xoá sạch DB, làm lại từ đầu | `docker compose down -v && docker compose up -d --build` |
| Vào psql | `docker compose exec db psql -U together` |
| Chạy test | `docker run --rm -v "$PWD":/src -w /src golang:1.26-alpine go test ./...` |
| Dừng | `docker compose down` |

Tài khoản mẫu: `an`, `binh`, `chi`, `demo` (và 6 chủ buổi khác trong seed), cùng mật khẩu `123456`.

### Mobile
```bash
cd mobile
cp .env.example .env              # EXPO_PUBLIC_API_URL=http://<IP-LAN-máy-tính>:3000/api
npm install
npx expo start                    # quét QR bằng Expo Go
```

Kiểm tra code: `npx tsc --noEmit`, `npx expo lint`.

Trên điện thoại thật, `localhost` là chính điện thoại, nên phải dùng **IP LAN của máy tính** (xem bằng `ipconfig getifaddr en0`, ví dụ `192.168.1.10`). Máy tính và điện thoại phải chung Wi-Fi. Lưu ý URL có đuôi `/api`.
