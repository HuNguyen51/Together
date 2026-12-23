package usecase

import (
	"context"
	"errors"
	"testing"

	"together/internal/domain"
)

// Repository và dịch vụ giả: test use case mà không cần PostgreSQL hay JWT thật.

type fakeUsers struct{ byName map[string]*domain.User }

func newFakeUsers() *fakeUsers { return &fakeUsers{byName: map[string]*domain.User{}} }

func (f *fakeUsers) Create(_ context.Context, u *domain.User) error {
	if _, ok := f.byName[u.Username]; ok {
		return domain.ErrUsernameTaken
	}
	u.ID = "id-" + u.Username
	f.byName[u.Username] = u
	return nil
}

func (f *fakeUsers) GetByUsername(_ context.Context, name string) (*domain.User, error) {
	if u, ok := f.byName[name]; ok {
		return u, nil
	}
	return nil, domain.ErrNotFound
}

func (f *fakeUsers) GetByID(_ context.Context, id string) (*domain.User, error) {
	for _, u := range f.byName {
		if u.ID == id {
			return u, nil
		}
	}
	return nil, domain.ErrNotFound
}

func (f *fakeUsers) UpdateProfile(ctx context.Context, id string, c ProfileChange) (*domain.User, error) {
	u, err := f.GetByID(ctx, id)
	if err != nil {
		return nil, err
	}
	orNil := func(s *string) *string {
		if *s == "" {
			return nil
		}
		return s
	}
	if c.DisplayName != nil {
		u.DisplayName = *c.DisplayName
	}
	if c.Bio != nil {
		u.Bio = orNil(c.Bio)
	}
	if c.Avatar != nil {
		u.AvatarURL = orNil(c.Avatar)
	}
	return u, nil
}

type fakeHasher struct{}

func (fakeHasher) Hash(p string) (string, error) { return "hash:" + p, nil }
func (fakeHasher) Compare(h, p string) bool      { return h == "hash:"+p }

type fakeTokens struct{}

func (fakeTokens) Issue(id string) (string, error) { return "token:" + id, nil }
func (fakeTokens) Parse(t string) (string, error) {
	if len(t) > 6 && t[:6] == "token:" {
		return t[6:], nil
	}
	return "", errors.New("bad token")
}

func newAuth() (*AuthService, *fakeUsers) {
	users := newFakeUsers()
	return NewAuthService(users, fakeHasher{}, fakeTokens{}), users
}

func TestRegister_NormalizesAndReturnsToken(t *testing.T) {
	auth, _ := newAuth()
	res, err := auth.Register(context.Background(), RegisterInput{Username: "  An_01 ", Password: "123456", DisplayName: " An "})
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if res.User.Username != "an_01" || res.User.DisplayName != "An" {
		t.Errorf("got username %q, displayName %q", res.User.Username, res.User.DisplayName)
	}
	if res.Token != "token:id-an_01" {
		t.Errorf("got token %q", res.Token)
	}
}

func TestRegister_Validation(t *testing.T) {
	auth, _ := newAuth()
	cases := map[string]RegisterInput{
		"username too short": {Username: "a", Password: "123456", DisplayName: "A"},
		"username bad chars": {Username: "an-nguyen", Password: "123456", DisplayName: "A"},
		"password too short": {Username: "an", Password: "123", DisplayName: "A"},
		"empty display name": {Username: "an", Password: "123456", DisplayName: "   "},
	}
	for name, in := range cases {
		t.Run(name, func(t *testing.T) {
			_, err := auth.Register(context.Background(), in)
			var de *domain.Error
			if !errors.As(err, &de) || de.Code != domain.CodeValidation {
				t.Fatalf("want VALIDATION_ERROR, got %v", err)
			}
		})
	}
}

func TestRegister_UsernameTaken(t *testing.T) {
	auth, _ := newAuth()
	in := RegisterInput{Username: "binh", Password: "123456", DisplayName: "Bình"}
	if _, err := auth.Register(context.Background(), in); err != nil {
		t.Fatal(err)
	}
	if _, err := auth.Register(context.Background(), in); !errors.Is(err, domain.ErrUsernameTaken) {
		t.Fatalf("want USERNAME_TAKEN, got %v", err)
	}
}

func TestLogin(t *testing.T) {
	auth, _ := newAuth()
	ctx := context.Background()
	if _, err := auth.Register(ctx, RegisterInput{Username: "chi", Password: "123456", DisplayName: "Chi"}); err != nil {
		t.Fatal(err)
	}

	if _, err := auth.Login(ctx, LoginInput{Username: "CHI", Password: "123456"}); err != nil {
		t.Errorf("login with correct password: %v", err)
	}
	if _, err := auth.Login(ctx, LoginInput{Username: "chi", Password: "wrong1"}); !errors.Is(err, domain.ErrUnauthorized) {
		t.Errorf("wrong password: want UNAUTHORIZED, got %v", err)
	}
	if _, err := auth.Login(ctx, LoginInput{Username: "nobody", Password: "123456"}); !errors.Is(err, domain.ErrUnauthorized) {
		t.Errorf("unknown user: want UNAUTHORIZED, got %v", err)
	}
}

func TestAuthenticateAndMe(t *testing.T) {
	auth, _ := newAuth()
	ctx := context.Background()
	res, _ := auth.Register(ctx, RegisterInput{Username: "demo", Password: "123456", DisplayName: "Demo"})

	userID, err := auth.Authenticate(res.Token)
	if err != nil {
		t.Fatal(err)
	}
	me, err := auth.Me(ctx, userID)
	if err != nil || me.Username != "demo" {
		t.Fatalf("Me: %v, %v", me, err)
	}
	if _, err := auth.Authenticate("garbage"); !errors.Is(err, domain.ErrUnauthorized) {
		t.Errorf("bad token: want UNAUTHORIZED, got %v", err)
	}
}
