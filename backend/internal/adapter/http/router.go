package http

import (
	"context"
	"net/http"
	"time"

	"together/internal/domain"
	"together/internal/usecase"
)

// Authenticator là phần của AuthService mà middleware cần.
type Authenticator interface {
	Authenticate(token string) (string, error)
}

// Pinger kiểm tra DB còn sống (pgxpool.Pool thoả interface này).
type Pinger interface {
	Ping(ctx context.Context) error
}

// NewRouter gắn mọi route dưới /api (docs/03 §2).
func NewRouter(auth *usecase.AuthService, profiles *usecase.ProfileService, plans *usecase.PlanService, joins *usecase.JoinService,
	images *usecase.ImageService, messages *usecase.MessageService, files Files, db Pinger) http.Handler {
	ah := &authHandler{auth: auth, profiles: profiles, files: files}
	ph := &planHandler{plans: plans, files: files}
	jh := &joinHandler{joins: joins, files: files}
	ih := &imageHandler{images: images, files: files}
	mh := &messageHandler{messages: messages, files: files}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/health", health(db))

	mux.HandleFunc("POST /api/auth/register", ah.register)
	mux.HandleFunc("POST /api/auth/login", ah.login)
	mux.HandleFunc("GET /api/me", requireAuth(auth, ah.me))
	// Sửa hồ sơ (F-04): ảnh đại diện upload qua POST /api/plan-images rồi gửi avatarKey.
	mux.HandleFunc("PATCH /api/me", requireAuth(auth, ah.updateMe))

	mux.HandleFunc("GET /api/plans", requireAuth(auth, ph.list))
	mux.HandleFunc("POST /api/plans", requireAuth(auth, ph.create))
	mux.HandleFunc("GET /api/plans/{id}", requireAuth(auth, ph.get))
	// Host sửa / huỷ plan (F-14, R-07).
	mux.HandleFunc("PATCH /api/plans/{id}", requireAuth(auth, ph.update))
	mux.HandleFunc("POST /api/plans/{id}/cancel", requireAuth(auth, ph.cancel))

	// Ảnh plan (F-16): upload lấy key, rồi gửi imageKeys khi tạo plan. Ảnh xem qua /uploads/ không cần token.
	mux.HandleFunc("POST /api/plan-images", requireAuth(auth, ih.upload))
	mux.HandleFunc("GET /uploads/", serveUploads(files.Root))

	mux.HandleFunc("GET /api/me/plans", requireAuth(auth, jh.myPlans))
	// Yêu cầu đang chờ trên mọi plan tôi tạo, gom theo plan (M-14).
	mux.HandleFunc("GET /api/me/join-requests", requireAuth(auth, jh.listAllPending))
	mux.HandleFunc("POST /api/plans/{id}/join-requests", requireAuth(auth, jh.create))
	mux.HandleFunc("GET /api/plans/{id}/join-requests", requireAuth(auth, jh.listPending))
	mux.HandleFunc("POST /api/join-requests/{id}/approve", requireAuth(auth, jh.approve))
	mux.HandleFunc("POST /api/join-requests/{id}/decline", requireAuth(auth, jh.decline))

	// Chat trong plan (bước 5): polling bằng ?after=<createdAt của tin cuối>. Chỉ host + thành viên (R-05).
	mux.HandleFunc("GET /api/plans/{id}/messages", requireAuth(auth, mh.list))
	mux.HandleFunc("POST /api/plans/{id}/messages", requireAuth(auth, mh.send))

	// Mọi đường khác: 404 đúng dạng lỗi chung.
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		writeError(w, r, domain.ErrNotFound)
	})

	return logRequests(mux)
}

func health(db Pinger) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
		defer cancel()
		if err := db.Ping(ctx); err != nil {
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "db_unavailable"})
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
	}
}
