package postgres

import (
	"context"
	"errors"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"together/internal/domain"
)

type JoinRequestRepo struct{ db *pgxpool.Pool }

func NewJoinRequestRepo(db *pgxpool.Pool) *JoinRequestRepo { return &JoinRequestRepo{db: db} }

func (r *JoinRequestRepo) Create(ctx context.Context, jr *domain.JoinRequest) error {
	err := r.db.QueryRow(ctx, `
		INSERT INTO join_requests (plan_id, user_id, message)
		VALUES ($1, $2, $3)
		RETURNING id, status, created_at, updated_at`,
		jr.PlanID, jr.UserID, jr.Message,
	).Scan(&jr.ID, &jr.Status, &jr.CreatedAt, &jr.UpdatedAt)

	// join_requests_one_active_idx (R-02): đã có yêu cầu PENDING/APPROVED trên plan này.
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == uniqueViolation {
		return domain.ErrAlreadyRequested
	}
	return err
}

// joinRequestViewSelect lấy yêu cầu kèm người gửi; đọc bằng scanJoinRequestView.
const joinRequestViewSelect = `
	SELECT jr.id, jr.plan_id, jr.user_id, jr.message, jr.status, jr.created_at, jr.updated_at,
	       u.id, u.display_name, u.avatar_url
	FROM join_requests jr
	JOIN users u ON u.id = jr.user_id`

func scanJoinRequestView(row pgx.CollectableRow) (domain.JoinRequestView, error) {
	var v domain.JoinRequestView
	err := row.Scan(&v.ID, &v.PlanID, &v.UserID, &v.Message, &v.Status, &v.CreatedAt, &v.UpdatedAt,
		&v.User.ID, &v.User.DisplayName, &v.User.AvatarURL)
	return v, err
}

func (r *JoinRequestRepo) ListPending(ctx context.Context, planID string) ([]domain.JoinRequestView, error) {
	rows, err := r.db.Query(ctx, joinRequestViewSelect+`
		WHERE jr.plan_id = $1 AND jr.status = 'PENDING'
		ORDER BY jr.created_at, jr.id`, planID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, scanJoinRequestView)
}

func (r *JoinRequestRepo) ListPendingByHost(ctx context.Context, hostID string) ([]domain.JoinRequestView, error) {
	rows, err := r.db.Query(ctx, joinRequestViewSelect+`
		JOIN plans p ON p.id = jr.plan_id
		WHERE p.host_id = $1 AND jr.status = 'PENDING'
		ORDER BY jr.created_at, jr.id`, hostID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, scanJoinRequestView)
}

// Decide làm đúng các bước ở docs/03 "Duyệt": transaction, khoá plan FOR UPDATE, đếm thành viên,
// cập nhật yêu cầu và plan. Hai host bấm duyệt cùng lúc sẽ xếp hàng ở bước khoá plan,
// nên người sau luôn thấy số thành viên đã cộng của người trước (R-03).
func (r *JoinRequestRepo) Decide(ctx context.Context, requestID string,
	decide func(domain.JoinState) (domain.JoinChange, error)) (*domain.JoinState, error) {
	tx, err := r.db.Begin(ctx)
	if err != nil {
		return nil, err
	}
	defer tx.Rollback(ctx) // không làm gì nếu đã Commit

	var planID string
	err = tx.QueryRow(ctx, `SELECT plan_id FROM join_requests WHERE id = $1`, requestID).Scan(&planID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrNotFound
	}
	if err != nil {
		return nil, err
	}

	var st domain.JoinState
	p := &st.Plan
	// 1. Khoá dòng plan.
	err = tx.QueryRow(ctx, `
		SELECT id, host_id, kind, title, description, category, area, address,
		       start_at, capacity, status, created_at, updated_at
		FROM plans WHERE id = $1 FOR UPDATE`, planID,
	).Scan(&p.ID, &p.HostID, &p.Kind, &p.Title, &p.Description, &p.Category, &p.Area, &p.Address,
		&p.StartAt, &p.Capacity, &p.Status, &p.CreatedAt, &p.UpdatedAt)
	if err != nil {
		return nil, err
	}
	// Đọc lại yêu cầu sau khi đã giữ khoá, để thấy trạng thái mới nhất.
	q := &st.Request
	err = tx.QueryRow(ctx, `
		SELECT id, plan_id, user_id, message, status, created_at, updated_at
		FROM join_requests WHERE id = $1 FOR UPDATE`, requestID,
	).Scan(&q.ID, &q.PlanID, &q.UserID, &q.Message, &q.Status, &q.CreatedAt, &q.UpdatedAt)
	if err != nil {
		return nil, err
	}
	// 3. Đếm thành viên.
	err = tx.QueryRow(ctx,
		`SELECT COUNT(*) FROM join_requests WHERE plan_id = $1 AND status = 'APPROVED'`, planID,
	).Scan(&st.MemberCount)
	if err != nil {
		return nil, err
	}

	// 2 + 3. Quy tắc nghiệp vụ nằm ở domain; ở đây chỉ lưu kết quả.
	change, err := decide(st)
	if err != nil {
		return nil, err
	}

	// 4. Cập nhật yêu cầu và (nếu đổi) trạng thái plan.
	err = tx.QueryRow(ctx, `
		UPDATE join_requests SET status = $2, updated_at = now() WHERE id = $1
		RETURNING status, updated_at`, requestID, string(change.RequestStatus),
	).Scan(&q.Status, &q.UpdatedAt)
	if err != nil {
		return nil, err
	}
	if change.RequestStatus == domain.JoinRequestApproved {
		st.MemberCount++
	}
	if change.PlanStatus != p.Status {
		if _, err := tx.Exec(ctx, `UPDATE plans SET status = $2, updated_at = now() WHERE id = $1`,
			planID, string(change.PlanStatus)); err != nil {
			return nil, err
		}
		p.Status = change.PlanStatus
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, err
	}
	return &st, nil
}
