package postgres

import (
	"context"
	"errors"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"together/internal/domain"
	"together/internal/usecase"
)

type PlanRepo struct{ db *pgxpool.Pool }

func NewPlanRepo(db *pgxpool.Pool) *PlanRepo { return &PlanRepo{db: db} }

// planViewSelect lấy plan + host + số thành viên APPROVED (docs/02 §5).
const planViewSelect = `
	SELECT p.id, p.host_id, p.kind, p.title, p.description, p.category, p.area, p.address,
	       p.start_at, p.capacity, p.status, p.created_at, p.updated_at,
	       u.id, u.display_name, u.avatar_url,
	       (SELECT COUNT(*) FROM join_requests jr
	         WHERE jr.plan_id = p.id AND jr.status = 'APPROVED') AS member_count,
	       (SELECT pi.file_key FROM plan_images pi
	         WHERE pi.plan_id = p.id AND pi.position = 0) AS thumbnail_key
	FROM plans p
	JOIN users u ON u.id = p.host_id`

// Create lưu plan và ảnh trong một transaction: lỗi ở bất kỳ ảnh nào thì plan cũng không được tạo.
func (r *PlanRepo) Create(ctx context.Context, p *domain.Plan, imageKeys []string) error {
	return pgx.BeginFunc(ctx, r.db, func(tx pgx.Tx) error {
		err := tx.QueryRow(ctx, `
			INSERT INTO plans (host_id, kind, title, description, category, area, address, start_at, capacity)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			RETURNING id, status, created_at, updated_at`,
			p.HostID, p.Kind, p.Title, p.Description, p.Category, p.Area, p.Address, p.StartAt, p.Capacity,
		).Scan(&p.ID, &p.Status, &p.CreatedAt, &p.UpdatedAt)
		if err != nil || len(imageKeys) == 0 {
			return err
		}
		// WITH ORDINALITY đánh số 1..n theo thứ tự mảng → position 0..n-1.
		_, err = tx.Exec(ctx, `
			INSERT INTO plan_images (plan_id, position, file_key)
			SELECT $1, k.n - 1, k.key FROM unnest($2::text[]) WITH ORDINALITY AS k(key, n)`,
			p.ID, imageKeys)
		return err
	})
}

func (r *PlanRepo) ListImages(ctx context.Context, planID string) ([]domain.PlanImage, error) {
	rows, err := r.db.Query(ctx, `
		SELECT id, plan_id, position, file_key FROM plan_images
		WHERE plan_id = $1 ORDER BY position`, planID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(row pgx.CollectableRow) (domain.PlanImage, error) {
		var img domain.PlanImage
		err := row.Scan(&img.ID, &img.PlanID, &img.Position, &img.FileKey)
		return img, err
	})
}

func (r *PlanRepo) ListOpen(ctx context.Context, f usecase.PlanFilter) ([]domain.PlanView, error) {
	var cursor *string
	if f.Cursor != "" {
		cursor = &f.Cursor
	}
	rows, err := r.db.Query(ctx, planViewSelect+`
		WHERE p.status IN ('OPEN', 'FULL')
		  AND NOT (p.kind = 'SCHEDULED' AND p.start_at < $1)          -- R-06: bỏ plan đã qua giờ
		  AND ($2 = '' OR p.kind = $2)
		  AND ($3 = '' OR p.area = $3)
		  AND ($4 = '' OR p.category = $4)
		  AND ($5 = '' OR p.title ILIKE '%' || $5 || '%')
		  AND ($6::uuid IS NULL OR (COALESCE(p.start_at, p.created_at), p.id) >
		       (SELECT COALESCE(c.start_at, c.created_at), c.id FROM plans c WHERE c.id = $6::uuid))
		ORDER BY COALESCE(p.start_at, p.created_at), p.id
		LIMIT $7`,
		f.Now, string(f.Kind), f.Area, string(f.Category), escapeLike(f.Query), cursor, f.Limit,
	)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, scanPlanView)
}

func (r *PlanRepo) GetView(ctx context.Context, id string) (*domain.PlanView, error) {
	rows, err := r.db.Query(ctx, planViewSelect+` WHERE p.id = $1`, id)
	if err != nil {
		return nil, err
	}
	view, err := pgx.CollectExactlyOneRow(rows, scanPlanView)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrNotFound
	}
	if err != nil {
		return nil, err
	}
	return &view, nil
}

func (r *PlanRepo) ListMembers(ctx context.Context, planID string) ([]domain.UserSummary, error) {
	rows, err := r.db.Query(ctx, `
		SELECT u.id, u.display_name, u.avatar_url
		FROM join_requests jr
		JOIN users u ON u.id = jr.user_id
		WHERE jr.plan_id = $1 AND jr.status = 'APPROVED'
		ORDER BY jr.updated_at, u.id`, planID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(row pgx.CollectableRow) (domain.UserSummary, error) {
		var s domain.UserSummary
		err := row.Scan(&s.ID, &s.DisplayName, &s.AvatarURL)
		return s, err
	})
}

func (r *PlanRepo) FindActiveJoinRequest(ctx context.Context, planID, userID string) (*domain.JoinRequest, error) {
	var jr domain.JoinRequest
	err := r.db.QueryRow(ctx, `
		SELECT id, plan_id, user_id, message, status, created_at, updated_at
		FROM join_requests
		WHERE plan_id = $1 AND user_id = $2 AND status IN ('PENDING', 'APPROVED')`,
		planID, userID,
	).Scan(&jr.ID, &jr.PlanID, &jr.UserID, &jr.Message, &jr.Status, &jr.CreatedAt, &jr.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &jr, nil
}

func scanPlanView(row pgx.CollectableRow) (domain.PlanView, error) {
	var v domain.PlanView
	err := row.Scan(
		&v.ID, &v.HostID, &v.Kind, &v.Title, &v.Description, &v.Category, &v.Area, &v.Address,
		&v.StartAt, &v.Capacity, &v.Status, &v.CreatedAt, &v.UpdatedAt,
		&v.Host.ID, &v.Host.DisplayName, &v.Host.AvatarURL,
		&v.MemberCount, &v.ThumbnailKey,
	)
	return v, err
}

// escapeLike để từ khoá chứa % hoặc _ được tìm đúng nghĩa đen trong ILIKE.
func escapeLike(s string) string {
	return strings.NewReplacer(`\`, `\\`, `%`, `\%`, `_`, `\_`).Replace(s)
}

func (r *PlanRepo) CountPendingRequests(ctx context.Context, planID string) (int, error) {
	var n int
	err := r.db.QueryRow(ctx,
		`SELECT COUNT(*) FROM join_requests WHERE plan_id = $1 AND status = 'PENDING'`, planID).Scan(&n)
	return n, err
}

func (r *PlanRepo) ListHostedBy(ctx context.Context, userID string) ([]domain.PlanView, error) {
	rows, err := r.db.Query(ctx, planViewSelect+`
		WHERE p.host_id = $1
		ORDER BY COALESCE(p.start_at, p.created_at) DESC, p.id`, userID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, scanPlanView)
}

func (r *PlanRepo) ListByRequestStatus(ctx context.Context, userID string, status domain.JoinRequestStatus) ([]domain.PlanView, error) {
	rows, err := r.db.Query(ctx, planViewSelect+`
		JOIN join_requests me ON me.plan_id = p.id AND me.user_id = $1 AND me.status = $2
		ORDER BY COALESCE(p.start_at, p.created_at) DESC, p.id`, userID, string(status))
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, scanPlanView)
}

// Change làm sửa / huỷ plan trong một transaction (F-14):
//  1. Khoá dòng plan FOR UPDATE — cùng khoá mà JoinRequestRepo.Decide dùng, nên sửa capacity
//     và duyệt yêu cầu xếp hàng nhau, không ai thấy số thành viên cũ (R-03).
//  2. Đếm thành viên APPROVED, gọi change (quy tắc nằm ở usecase/domain).
//  3. Lưu plan; thay ảnh nếu có; lưu tin nhắn báo cho thành viên nếu có.
func (r *PlanRepo) Change(ctx context.Context, planID string,
	change func(plan domain.Plan, memberCount int) (usecase.PlanChange, error)) error {
	return pgx.BeginFunc(ctx, r.db, func(tx pgx.Tx) error {
		var p domain.Plan
		err := tx.QueryRow(ctx, `
			SELECT id, host_id, kind, title, description, category, area, address,
			       start_at, capacity, status, created_at, updated_at
			FROM plans WHERE id = $1 FOR UPDATE`, planID,
		).Scan(&p.ID, &p.HostID, &p.Kind, &p.Title, &p.Description, &p.Category, &p.Area, &p.Address,
			&p.StartAt, &p.Capacity, &p.Status, &p.CreatedAt, &p.UpdatedAt)
		if errors.Is(err, pgx.ErrNoRows) {
			return domain.ErrNotFound
		}
		if err != nil {
			return err
		}

		var memberCount int
		if err := tx.QueryRow(ctx,
			`SELECT COUNT(*) FROM join_requests WHERE plan_id = $1 AND status = 'APPROVED'`, planID,
		).Scan(&memberCount); err != nil {
			return err
		}

		c, err := change(p, memberCount)
		if err != nil {
			return err
		}

		n := c.Plan
		if _, err := tx.Exec(ctx, `
			UPDATE plans SET title = $2, description = $3, category = $4, area = $5, address = $6,
			                 start_at = $7, capacity = $8, status = $9, updated_at = now()
			WHERE id = $1`,
			planID, n.Title, n.Description, n.Category, n.Area, n.Address, n.StartAt, n.Capacity, n.Status,
		); err != nil {
			return err
		}

		if c.ImageKeys != nil {
			// Xoá rồi ghi lại để position luôn liền mạch 0..n-1 (docs/02 plan_images).
			// File cũ không bị xoá khỏi kho (dọn ảnh thừa để sau demo).
			if _, err := tx.Exec(ctx, `DELETE FROM plan_images WHERE plan_id = $1`, planID); err != nil {
				return err
			}
			if len(*c.ImageKeys) > 0 {
				if _, err := tx.Exec(ctx, `
					INSERT INTO plan_images (plan_id, position, file_key)
					SELECT $1, k.n - 1, k.key FROM unnest($2::text[]) WITH ORDINALITY AS k(key, n)`,
					planID, *c.ImageKeys); err != nil {
					return err
				}
			}
		}

		if c.Notice != nil {
			if _, err := tx.Exec(ctx,
				`INSERT INTO messages (plan_id, sender_id, body) VALUES ($1, $2, $3)`,
				planID, p.HostID, *c.Notice); err != nil {
				return err
			}
		}
		return nil
	})
}
