package usecase

import (
	"context"
	"errors"
	"regexp"
	"strings"
	"unicode/utf8"

	"together/internal/domain"
)

var usernamePattern = regexp.MustCompile(`^[a-z0-9_]{2,30}$`)

const (
	passwordMinLen = 6
	passwordMaxLen = 72 // bcrypt chỉ dùng 72 byte đầu
	displayNameMax = 50
)

// AuthService: đăng ký, đăng nhập, xem thông tin của tôi, kiểm tra token.
type AuthService struct {
	users  UserRepository
	hasher PasswordHasher
	tokens TokenService
}

func NewAuthService(users UserRepository, hasher PasswordHasher, tokens TokenService) *AuthService {
	return &AuthService{users: users, hasher: hasher, tokens: tokens}
}

type RegisterInput struct {
	Username    string
	Password    string
	DisplayName string
}

type LoginInput struct {
	Username string
	Password string
}

// AuthResult: đăng ký và đăng nhập trả cùng một dạng (docs/03).
type AuthResult struct {
	Token string
	User  *domain.User
}

func (s *AuthService) Register(ctx context.Context, in RegisterInput) (*AuthResult, error) {
	username := normalizeUsername(in.Username)
	displayName := strings.TrimSpace(in.DisplayName)

	if !usernamePattern.MatchString(username) {
		return nil, domain.ValidationError("username must be 2-30 characters: a-z, 0-9, _")
	}
	if len(in.Password) < passwordMinLen || len(in.Password) > passwordMaxLen {
		return nil, domain.ValidationError("password must be 6-72 characters")
	}
	if n := utf8.RuneCountInString(displayName); n < 1 || n > displayNameMax {
		return nil, domain.ValidationError("displayName must be 1-50 characters")
	}

	hash, err := s.hasher.Hash(in.Password)
	if err != nil {
		return nil, err
	}
	user := &domain.User{Username: username, PasswordHash: hash, DisplayName: displayName}
	if err := s.users.Create(ctx, user); err != nil {
		return nil, err // gồm domain.ErrUsernameTaken
	}
	return s.issue(user)
}

func (s *AuthService) Login(ctx context.Context, in LoginInput) (*AuthResult, error) {
	user, err := s.users.GetByUsername(ctx, normalizeUsername(in.Username))
	if errors.Is(err, domain.ErrNotFound) {
		return nil, domain.ErrInvalidCredentials
	}
	if err != nil {
		return nil, err
	}
	if !s.hasher.Compare(user.PasswordHash, in.Password) {
		return nil, domain.ErrInvalidCredentials
	}
	return s.issue(user)
}

// Me trả user đang đăng nhập. Token hợp lệ nhưng user đã bị xoá → UNAUTHORIZED.
func (s *AuthService) Me(ctx context.Context, userID string) (*domain.User, error) {
	user, err := s.users.GetByID(ctx, userID)
	if errors.Is(err, domain.ErrNotFound) {
		return nil, domain.ErrUnauthorized
	}
	return user, err
}

// Authenticate đổi token thành userID; middleware HTTP gọi hàm này.
func (s *AuthService) Authenticate(token string) (string, error) {
	userID, err := s.tokens.Parse(token)
	if err != nil {
		return "", domain.ErrUnauthorized
	}
	return userID, nil
}

func (s *AuthService) issue(user *domain.User) (*AuthResult, error) {
	token, err := s.tokens.Issue(user.ID)
	if err != nil {
		return nil, err
	}
	return &AuthResult{Token: token, User: user}, nil
}

func normalizeUsername(s string) string {
	return strings.ToLower(strings.TrimSpace(s))
}
