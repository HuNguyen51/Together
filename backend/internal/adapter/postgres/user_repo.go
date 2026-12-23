// Package postgres hiện thực các repository mà usecase khai báo, bằng pgx và SQL viết tay.
package postgres

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"together/internal/domain"
	"together/internal/usecase"
)

const uniqueViolation = "23505"

type UserRepo struct{ db *pgxpool.Pool }

func NewUserRepo(db *pgxpool.Pool) *UserRepo { return &UserRepo{db: db} }

const userColumns = `id, username, password_hash, display_name, bio, avatar_url, created_at`

func (r *UserRepo) Create(ctx context.Context, u *domain.User) error {
	err := r.db.QueryRow(ctx, `
		INSERT INTO users (username, password_hash, display_name, bio, avatar_url)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, created_at`,
		u.Username, u.PasswordHash, u.DisplayName, u.Bio, u.AvatarURL,
	).Scan(&u.ID, &u.CreatedAt)

	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == uniqueViolation {
		return domain.ErrUsernameTaken
	}
	return err
}

func (r *UserRepo) GetByUsername(ctx context.Context, username string) (*domain.User, error) {
	return r.getOne(ctx, `SELECT `+userColumns+` FROM users WHERE username = $1`, username)
}

func (r *UserRepo) GetByID(ctx context.Context, id string) (*domain.User, error) {
	return r.getOne(ctx, `SELECT `+userColumns+` FROM users WHERE id = $1`, id)
}

// UpdateProfile sửa trong một câu lệnh: tham số NULL = giữ nguyên, chuỗi rỗng = xoá giá trị.
func (r *UserRepo) UpdateProfile(ctx context.Context, id string, c usecase.ProfileChange) (*domain.User, error) {
	return r.getOne(ctx, `
		UPDATE users SET
			display_name = COALESCE($2::text, display_name),
			bio          = CASE WHEN $3::text IS NULL THEN bio        ELSE NULLIF($3::text, '') END,
			avatar_url   = CASE WHEN $4::text IS NULL THEN avatar_url ELSE NULLIF($4::text, '') END
		WHERE id = $1
		RETURNING `+userColumns, id, c.DisplayName, c.Bio, c.Avatar)
}

func (r *UserRepo) getOne(ctx context.Context, sql string, args ...any) (*domain.User, error) {
	var u domain.User
	err := r.db.QueryRow(ctx, sql, args...).Scan(
		&u.ID, &u.Username, &u.PasswordHash, &u.DisplayName, &u.Bio, &u.AvatarURL, &u.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &u, nil
}
