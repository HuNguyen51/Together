package usecase

import (
	"context"
	"errors"
	"strings"
	"unicode/utf8"

	"together/internal/domain"
)

const bioMax = 300

// ProfileService: người dùng sửa hồ sơ của chính mình (F-04).
type ProfileService struct {
	users   UserRepository
	storage FileStorage
}

func NewProfileService(users UserRepository, storage FileStorage) *ProfileService {
	return &ProfileService{users: users, storage: storage}
}

// UpdateProfileInput là body của PATCH /api/me. Trường nil = giữ nguyên.
// Bio và AvatarKey: chuỗi rỗng = xoá. username không sửa được vì là tên đăng nhập.
type UpdateProfileInput struct {
	DisplayName *string
	Bio         *string
	AvatarKey   *string // key nhận từ POST /api/plan-images, phải do chính người này upload
}

// Update kiểm tra mọi trường trước rồi lưu một lần: có trường sai thì không trường nào được lưu.
func (s *ProfileService) Update(ctx context.Context, userID string, in UpdateProfileInput) (*domain.User, error) {
	var change ProfileChange

	if in.DisplayName != nil {
		name := strings.TrimSpace(*in.DisplayName)
		if n := utf8.RuneCountInString(name); n < 1 || n > displayNameMax {
			return nil, domain.ValidationError("displayName must be 1-50 characters")
		}
		change.DisplayName = &name
	}
	if in.Bio != nil {
		bio := strings.TrimSpace(*in.Bio)
		if utf8.RuneCountInString(bio) > bioMax {
			return nil, domain.ValidationError("bio must be at most 300 characters")
		}
		change.Bio = &bio
	}
	if in.AvatarKey != nil {
		if key := *in.AvatarKey; key != "" {
			if !imageKeyOwnedBy(key, userID) {
				return nil, domain.ValidationError("unknown image key: " + key)
			}
			ok, err := s.storage.Exists(ctx, key)
			if err != nil {
				return nil, err
			}
			if !ok {
				return nil, domain.ValidationError("unknown image key: " + key)
			}
		}
		change.Avatar = in.AvatarKey
	}

	user, err := s.users.UpdateProfile(ctx, userID, change)
	if errors.Is(err, domain.ErrNotFound) {
		return nil, domain.ErrUnauthorized // token còn hạn nhưng user đã bị xoá, giống Me
	}
	return user, err
}
