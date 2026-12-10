// Package config đọc cấu hình từ biến môi trường.
package config

import (
	"errors"
	"os"
	"strings"
	"time"
)

type Config struct {
	Port        string
	DatabaseURL string
	JWTSecret   string
	TokenTTL    time.Duration
	// UploadDir: thư mục lưu ảnh plan. Trong Docker là volume /data/uploads.
	UploadDir string
	// PublicBaseURL (không bắt buộc), ví dụ "http://192.168.1.107:3000". Rỗng = URL ảnh lấy theo
	// host mà app đã dùng để gọi API, nên điện thoại (IP LAN) và giả lập (localhost) đều load được.
	PublicBaseURL string
}

func Load() (Config, error) {
	cfg := Config{
		Port:        getenv("PORT", "3000"),
		DatabaseURL: os.Getenv("DATABASE_URL"),
		JWTSecret:   os.Getenv("JWT_SECRET"),
		TokenTTL:    30 * 24 * time.Hour, // docs/03: token sống 30 ngày

		UploadDir:     getenv("UPLOAD_DIR", "./uploads"),
		PublicBaseURL: strings.TrimRight(os.Getenv("PUBLIC_BASE_URL"), "/"),
	}
	if cfg.DatabaseURL == "" {
		return cfg, errors.New("DATABASE_URL is required")
	}
	if cfg.JWTSecret == "" {
		return cfg, errors.New("JWT_SECRET is required")
	}
	return cfg, nil
}

func getenv(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}
