package http

import (
	"errors"
	"io"
	"io/fs"
	"net/http"
	"os"
	"strings"
	"time"

	"together/internal/domain"
	"together/internal/usecase"
)

// Files là cấu hình phần ảnh của lớp HTTP.
type Files struct {
	Root          string // thư mục chứa ảnh (cùng thư mục với storage.Disk)
	PublicBaseURL string // rỗng = lấy theo host của request
}

// Upload qua Wi-Fi có thể lâu hơn ReadTimeout chung (10s) của server, nên route upload và route
// trả ảnh được nới riêng thời hạn đọc/ghi.
const fileTimeout = 60 * time.Second

// imageURLs đổi file_key thành URL đầy đủ mà mobile load thẳng được.
type imageURLs func(key string) string

// urlsFor: base URL = PUBLIC_BASE_URL nếu có, ngược lại là đúng scheme + host mà app vừa gọi.
// Điện thoại gọi http://192.168.1.107:3000 thì nhận link 192.168.1.107; giả lập gọi localhost thì nhận localhost.
func (f Files) urlsFor(r *http.Request) imageURLs {
	base := f.PublicBaseURL
	if base == "" {
		scheme := "http"
		if r.TLS != nil || r.Header.Get("X-Forwarded-Proto") == "https" {
			scheme = "https"
		}
		base = scheme + "://" + r.Host
	}
	return func(key string) string { return base + "/uploads/" + key }
}

type imageHandler struct {
	images *usecase.ImageService
	files  Files
}

// POST /api/plan-images 🔒 multipart/form-data, field "file" → 201 { key, url }
func (h *imageHandler) upload(w http.ResponseWriter, r *http.Request) {
	_ = http.NewResponseController(w).SetReadDeadline(time.Now().Add(fileTimeout))
	// Chừa 1 MB cho phần đầu multipart; usecase tự kiểm tra đúng 5 MB của file.
	r.Body = http.MaxBytesReader(w, r.Body, domain.MaxImageBytes+1<<20)

	mr, err := r.MultipartReader()
	if err != nil {
		writeError(w, r, domain.ValidationError("body must be multipart/form-data with a \"file\" field"))
		return
	}
	for {
		part, err := mr.NextPart()
		if errors.Is(err, io.EOF) {
			writeError(w, r, domain.ValidationError("missing \"file\" field"))
			return
		}
		if err != nil {
			writeError(w, r, uploadError(err))
			return
		}
		if part.FormName() != "file" {
			continue
		}
		key, err := h.images.Upload(r.Context(), userIDFrom(r.Context()), part)
		if err != nil {
			writeError(w, r, uploadError(err))
			return
		}
		writeJSON(w, http.StatusCreated, uploadImageResponse{Key: key, URL: h.files.urlsFor(r)(key)})
		return
	}
}

// uploadError: body vượt MaxBytesReader → FILE_TOO_LARGE; multipart hỏng → VALIDATION_ERROR.
func uploadError(err error) error {
	var tooLarge *http.MaxBytesError
	var de *domain.Error
	switch {
	case errors.As(err, &tooLarge):
		return domain.ErrFileTooLarge
	case errors.As(err, &de):
		return err
	case strings.Contains(err.Error(), "multipart"):
		return domain.ValidationError("invalid multipart body")
	}
	return err
}

// GET /uploads/{key...} (không cần token): trả file ảnh.
// Key chứa uuid nên một URL không bao giờ đổi nội dung → cho cache 1 năm. Không liệt kê thư mục.
func serveUploads(root string) http.HandlerFunc {
	fsys := os.DirFS(root)
	return func(w http.ResponseWriter, r *http.Request) {
		key := strings.TrimPrefix(r.URL.Path, "/uploads/")
		if !fs.ValidPath(key) || key == "." || strings.HasPrefix(key, ".") || strings.Contains(key, "/.") {
			writeError(w, r, domain.ErrNotFound)
			return
		}
		info, err := fs.Stat(fsys, key)
		if err != nil || !info.Mode().IsRegular() {
			writeError(w, r, domain.ErrNotFound)
			return
		}
		_ = http.NewResponseController(w).SetWriteDeadline(time.Now().Add(fileTimeout))
		w.Header().Set("Cache-Control", "public, max-age=31536000, immutable")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		http.ServeFileFS(w, r, fsys, key)
	}
}
