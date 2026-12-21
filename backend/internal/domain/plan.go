package domain

import (
	"strings"
	"time"
)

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

// CanManagePlan (R-07): chỉ host được sửa / huỷ, và chỉ khi plan chưa huỷ, chưa qua giờ.
// Plan đã qua giờ coi như đã diễn ra: sửa hay huỷ lúc đó đều không còn ý nghĩa.
func CanManagePlan(p Plan, userID string, now time.Time) error {
	if p.HostID != userID {
		return ErrForbidden
	}
	if p.Status == PlanStatusCancelled || p.IsPast(now) {
		return ErrPlanClosed
	}
	return nil
}

// StatusForMembers tính lại OPEN/FULL sau khi host đổi capacity (R-04). Plan đã huỷ giữ nguyên.
func (p Plan) StatusForMembers(memberCount int) PlanStatus {
	if p.Status == PlanStatusCancelled {
		return p.Status
	}
	if memberCount >= p.Capacity {
		return PlanStatusFull
	}
	return PlanStatusOpen
}

// CheckCapacity: không cho giảm số chỗ xuống dưới số người đã được duyệt.
func CheckCapacity(capacity, memberCount int) error {
	if capacity < memberCount {
		return ErrCapacityBelowMembers
	}
	return nil
}

// PlanTimeFilter lọc màn "Buổi của tôi" theo thời gian. Chuỗi rỗng = không lọc.
type PlanTimeFilter string

const (
	PlanTimeAll      PlanTimeFilter = ""
	PlanTimeUpcoming PlanTimeFilter = "upcoming"
	PlanTimePast     PlanTimeFilter = "past"
)

// ParsePlanTimeFilter đọc giá trị query ?time=. Chấp nhận "", "upcoming", "past" (không phân biệt hoa thường).
func ParsePlanTimeFilter(s string) (PlanTimeFilter, error) {
	switch f := PlanTimeFilter(strings.ToLower(strings.TrimSpace(s))); f {
	case PlanTimeAll, PlanTimeUpcoming, PlanTimePast:
		return f, nil
	}
	return PlanTimeAll, ValidationError("time must be upcoming or past")
}

// IsOver: buổi không còn diễn ra nữa — đã huỷ, hoặc có lịch mà giờ bắt đầu đã qua (R-06).
// Plan OPEN (không có giờ) chỉ "qua" khi bị huỷ.
func (p Plan) IsOver(now time.Time) bool {
	return p.Status == PlanStatusCancelled || p.IsPast(now)
}

// Match: "sắp tới" = chưa kết thúc (IsOver = false); "đã qua" = đã kết thúc; rỗng = mọi plan.
func (f PlanTimeFilter) Match(p Plan, now time.Time) bool {
	switch f {
	case PlanTimeUpcoming:
		return !p.IsOver(now)
	case PlanTimePast:
		return p.IsOver(now)
	}
	return true
}
