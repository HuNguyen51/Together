package domain

import "time"

// PlanKind: SCHEDULED có giờ + địa chỉ; OPEN là lời rủ chung chung (docs/01 §2).
type PlanKind string

const (
	PlanKindScheduled PlanKind = "SCHEDULED"
	PlanKindOpen      PlanKind = "OPEN"
)

func (k PlanKind) Valid() bool { return k == PlanKindScheduled || k == PlanKindOpen }

type PlanStatus string

const (
	PlanStatusOpen      PlanStatus = "OPEN"
	PlanStatusFull      PlanStatus = "FULL"
	PlanStatusCancelled PlanStatus = "CANCELLED"
)

// Category là danh mục cố định (docs/02 §3). Khớp CHECK trong db/schema/02_plans.sql.
type Category string

var categories = map[Category]bool{
	"coffee": true, "food": true, "drink": true, "movie": true, "walk": true, "sport": true,
	"music": true, "game": true, "travel": true, "study": true, "other": true,
}

func (c Category) Valid() bool { return categories[c] }

// Plan là một buổi đi chơi (docs/02 bảng plans).
type Plan struct {
	ID          string
	HostID      string
	Kind        PlanKind
	Title       string
	Description *string
	Category    Category
	Area        string
	Address     *string
	StartAt     *time.Time
	Capacity    int // số người NGOÀI host
	Status      PlanStatus
	CreatedAt   time.Time
	UpdatedAt   time.Time
}

// IsPast: plan có lịch mà giờ bắt đầu đã qua. Tính khi đọc, không lưu (R-06).
func (p Plan) IsPast(now time.Time) bool {
	return p.Kind == PlanKindScheduled && p.StartAt != nil && p.StartAt.Before(now)
}

// PlanView là plan kèm host và số thành viên, dùng cho danh sách và chi tiết.
type PlanView struct {
	Plan
	Host         UserSummary
	MemberCount  int     // số join_requests APPROVED, không tính host
	ThumbnailKey *string // file_key của ảnh position 0; nil nếu plan không có ảnh
}

// PlanRole là vai trò của người đang xem đối với một plan; màn chi tiết dựa vào đây để chọn nút.
type PlanRole string

const (
	PlanRoleHost    PlanRole = "HOST"
	PlanRoleMember  PlanRole = "MEMBER"
	PlanRolePending PlanRole = "PENDING"
	PlanRoleNone    PlanRole = "NONE"
)

// PlanDetail là dữ liệu cho màn chi tiết plan.
type PlanDetail struct {
	PlanView
	Images          []PlanImage // theo position tăng dần; rỗng nếu không có ảnh
	Members         []UserSummary
	MyRole          PlanRole
	MyJoinRequestID *string
	PendingCount    int // số yêu cầu đang chờ; chỉ điền khi MyRole = HOST, còn lại 0
}
