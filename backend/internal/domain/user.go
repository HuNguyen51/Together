package domain

import "time"

// User là một tài khoản (docs/02 bảng users).
type User struct {
	ID           string
	Username     string
	PasswordHash string
	DisplayName  string
	Bio          *string
	AvatarURL    *string
	CreatedAt    time.Time
}

// UserSummary là thông tin rút gọn của một người, đi kèm plan (host, thành viên).
type UserSummary struct {
	ID          string
	DisplayName string
	AvatarURL   *string
}
