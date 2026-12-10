package domain

import "time"

type JoinRequestStatus string

const (
	JoinRequestPending   JoinRequestStatus = "PENDING"
	JoinRequestApproved  JoinRequestStatus = "APPROVED"
	JoinRequestDeclined  JoinRequestStatus = "DECLINED"
	JoinRequestWithdrawn JoinRequestStatus = "WITHDRAWN"
	JoinRequestLeft      JoinRequestStatus = "LEFT"
)

// JoinRequest là yêu cầu tham gia một plan (docs/02 bảng join_requests).
type JoinRequest struct {
	ID        string
	PlanID    string
	UserID    string
	Message   *string
	Status    JoinRequestStatus
	CreatedAt time.Time
	UpdatedAt time.Time
}

// Role đổi trạng thái yêu cầu còn hiệu lực thành vai trò của người gửi trong plan.
func (r JoinRequest) Role() PlanRole {
	switch r.Status {
	case JoinRequestApproved:
		return PlanRoleMember
	case JoinRequestPending:
		return PlanRolePending
	default:
		return PlanRoleNone
	}
}

// JoinRequestView là yêu cầu kèm người gửi, dùng cho màn M-07 của host.
type JoinRequestView struct {
	JoinRequest
	User UserSummary
}

// JoinState là ảnh chụp plan + yêu cầu lúc đã khoá dòng plan (FOR UPDATE), dùng để quyết định duyệt/từ chối.
type JoinState struct {
	Plan        Plan
	Request     JoinRequest
	MemberCount int // số APPROVED hiện tại, không tính host
}

// JoinChange là kết quả quyết định: trạng thái mới của yêu cầu và của plan.
type JoinChange struct {
	RequestStatus JoinRequestStatus
	PlanStatus    PlanStatus
}

// CanRequest kiểm tra R-01, R-06, R-07 và chỗ trống trước khi gửi yêu cầu.
func CanRequest(p Plan, memberCount int, userID string, now time.Time) error {
	if p.HostID == userID {
		return ErrCannotJoinOwnPlan
	}
	if p.Status == PlanStatusCancelled || p.IsPast(now) {
		return ErrPlanClosed
	}
	if p.Status == PlanStatusFull || memberCount >= p.Capacity {
		return ErrPlanFull
	}
	return nil
}

// DecideApprove: chỉ host, yêu cầu đang PENDING, plan chưa huỷ/qua giờ, còn chỗ (R-03).
// Người cuối cùng được duyệt làm plan thành FULL (R-04).
func DecideApprove(s JoinState, hostID string, now time.Time) (JoinChange, error) {
	if s.Plan.HostID != hostID {
		return JoinChange{}, ErrForbidden
	}
	if s.Request.Status != JoinRequestPending {
		return JoinChange{}, ErrRequestNotPending
	}
	if s.Plan.Status == PlanStatusCancelled || s.Plan.IsPast(now) {
		return JoinChange{}, ErrPlanClosed
	}
	if s.MemberCount >= s.Plan.Capacity {
		return JoinChange{}, ErrPlanFull
	}
	change := JoinChange{RequestStatus: JoinRequestApproved, PlanStatus: s.Plan.Status}
	if s.MemberCount+1 >= s.Plan.Capacity {
		change.PlanStatus = PlanStatusFull
	}
	return change, nil
}

// DecideDecline: chỉ host, yêu cầu đang PENDING. Plan giữ nguyên trạng thái.
func DecideDecline(s JoinState, hostID string) (JoinChange, error) {
	if s.Plan.HostID != hostID {
		return JoinChange{}, ErrForbidden
	}
	if s.Request.Status != JoinRequestPending {
		return JoinChange{}, ErrRequestNotPending
	}
	return JoinChange{RequestStatus: JoinRequestDeclined, PlanStatus: s.Plan.Status}, nil
}
