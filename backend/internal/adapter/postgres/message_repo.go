package postgres

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"together/internal/domain"
)

type MessageRepo struct{ db *pgxpool.Pool }

func NewMessageRepo(db *pgxpool.Pool) *MessageRepo { return &MessageRepo{db: db} }

// List dùng index messages_plan_created_idx (plan_id, created_at).
// Không có after: lấy limit tin mới nhất (sắp mới → cũ), rồi đảo lại cũ → mới.
func (r *MessageRepo) List(ctx context.Context, planID string, after *time.Time, limit int) ([]domain.MessageView, error) {
	var (
		rows pgx.Rows
		err  error
	)
	if after == nil {
		rows, err = r.db.Query(ctx, `
			SELECT * FROM (
				SELECT m.id, m.plan_id, m.sender_id, m.body, m.created_at, u.id, u.display_name, u.avatar_url
				FROM messages m JOIN users u ON u.id = m.sender_id
				WHERE m.plan_id = $1
				ORDER BY m.created_at DESC, m.id DESC
				LIMIT $2
			) latest
			ORDER BY 5, 1`, planID, limit)
	} else {
		rows, err = r.db.Query(ctx, `
			SELECT m.id, m.plan_id, m.sender_id, m.body, m.created_at, u.id, u.display_name, u.avatar_url
			FROM messages m JOIN users u ON u.id = m.sender_id
			WHERE m.plan_id = $1 AND m.created_at > $3
			ORDER BY m.created_at, m.id
			LIMIT $2`, planID, limit, *after)
	}
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, scanMessageView)
}

func (r *MessageRepo) Create(ctx context.Context, m *domain.Message) (*domain.MessageView, error) {
	rows, err := r.db.Query(ctx, `
		WITH m AS (
			INSERT INTO messages (plan_id, sender_id, body) VALUES ($1, $2, $3)
			RETURNING id, plan_id, sender_id, body, created_at
		)
		SELECT m.id, m.plan_id, m.sender_id, m.body, m.created_at, u.id, u.display_name, u.avatar_url
		FROM m JOIN users u ON u.id = m.sender_id`, m.PlanID, m.SenderID, m.Body)
	if err != nil {
		return nil, err
	}
	v, err := pgx.CollectExactlyOneRow(rows, scanMessageView)
	if err != nil {
		return nil, err
	}
	*m = v.Message
	return &v, nil
}

func scanMessageView(row pgx.CollectableRow) (domain.MessageView, error) {
	var v domain.MessageView
	err := row.Scan(&v.ID, &v.PlanID, &v.SenderID, &v.Body, &v.CreatedAt,
		&v.Sender.ID, &v.Sender.DisplayName, &v.Sender.AvatarURL)
	return v, err
}
