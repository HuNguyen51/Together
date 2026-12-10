package usecase

import (
	"bytes"
	"context"
	"crypto/rand"
	"fmt"
	"io"
	"regexp"

	"together/internal/domain"
)

// ImageService nhận ảnh plan do người dùng upload (F-16, POST /api/plan-images).
type ImageService struct {
	storage FileStorage
	newID   func() string
}

func NewImageService(storage FileStorage) *ImageService {
	return &ImageService{storage: storage, newID: newUUID}
}

// Upload đọc ảnh từ r (tối đa domain.MaxImageBytes), kiểm tra đúng là JPEG/PNG/WebP bằng nội dung file,
// lưu vào plans/<userID>/<uuid>.<ext> rồi trả key. Key này gửi lại trong imageKeys khi tạo plan.
func (s *ImageService) Upload(ctx context.Context, userID string, r io.Reader) (string, error) {
	// Đọc dư 1 byte để biết file có vượt giới hạn hay không.
	data, err := io.ReadAll(io.LimitReader(r, domain.MaxImageBytes+1))
	if err != nil {
		return "", err
	}
	if len(data) > domain.MaxImageBytes {
		return "", domain.ErrFileTooLarge
	}
	if len(data) == 0 {
		return "", domain.ValidationError("file is empty")
	}
	ext := domain.DetectImageExt(data)
	if ext == "" {
		return "", domain.ValidationError("file must be a JPEG, PNG or WebP image")
	}

	key := fmt.Sprintf("plans/%s/%s.%s", userID, s.newID(), ext)
	if err := s.storage.Save(ctx, key, bytes.NewReader(data)); err != nil {
		return "", err
	}
	return key, nil
}

// imageKeyPattern: key do Upload sinh ra. Nhóm 1 là id người upload.
var imageKeyPattern = regexp.MustCompile(`^plans/([0-9a-fA-F-]{36})/[0-9a-f-]{36}\.(jpg|png|webp)$`)

// imageKeyOwnedBy: key đúng dạng Upload sinh ra và do chính userID upload.
func imageKeyOwnedBy(key, userID string) bool {
	m := imageKeyPattern.FindStringSubmatch(key)
	return m != nil && m[1] == userID
}

// newUUID sinh UUID v4 ngẫu nhiên.
func newUUID() string {
	var b [16]byte
	_, _ = rand.Read(b[:])
	b[6] = b[6]&0x0f | 0x40
	b[8] = b[8]&0x3f | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:16])
}
