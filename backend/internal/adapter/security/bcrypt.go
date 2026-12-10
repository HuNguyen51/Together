// Package security hiện thực PasswordHasher và TokenService của usecase.
package security

import "golang.org/x/crypto/bcrypt"

// BcryptHasher băm mật khẩu bằng bcrypt (docs/02: mức bảo mật tối thiểu duy nhất giữ lại).
type BcryptHasher struct{ cost int }

func NewBcryptHasher() *BcryptHasher { return &BcryptHasher{cost: bcrypt.DefaultCost} }

func (h *BcryptHasher) Hash(password string) (string, error) {
	b, err := bcrypt.GenerateFromPassword([]byte(password), h.cost)
	return string(b), err
}

func (h *BcryptHasher) Compare(hash, password string) bool {
	return bcrypt.CompareHashAndPassword([]byte(hash), []byte(password)) == nil
}
