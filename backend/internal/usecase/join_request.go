package usecase

import (
	"context"
	"sort"
	"time"
	"unicode/utf8"

	"together/internal/domain"
)

const joinMessageMax = 300

// JoinService: xin tham gia, host xem / duyệt / từ chối yêu cầu (roadmap bước 4).
type JoinService struct {
	plans    PlanRepository
	requests JoinRequestRepository
	now      func() time.Time
}

func NewJoinService(plans PlanRepository, requests JoinRequestRepository, now func() time.Time) *JoinService {
	return &JoinService{plans: plans, requests: requests, now: now}
}

// Request gửi yêu cầu tham gia planID của userID, kèm lời nhắn tuỳ chọn.
func (s *JoinService) Request(ctx context.Context, planID, userID string, message *string) (*domain.JoinRequest, error) {
	if !uuidPattern.MatchString(planID) {
		return nil, domain.ErrNotFound
	}
	msg := trimOptional(message)
	if msg != nil && utf8.RuneCountInString(*msg) > joinMessageMax {
		return nil, domain.ValidationError("message must be at most 300 characters")
	}
	view, err := s.plans.GetView(ctx, planID)
	if err != nil {
		return nil, err
	}
	if err := domain.CanRequest(view.Plan, view.MemberCount, userID, s.now()); err != nil {
		return nil, err
	}
	// R-02 do partial unique index ở DB đảm bảo; repo đổi lỗi trùng thành ALREADY_REQUESTED.
	request := &domain.JoinRequest{PlanID: planID, UserID: userID, Message: msg}
	if err := s.requests.Create(ctx, request); err != nil {
		return nil, err
	}
	return request, nil
}

// ListPending: chỉ host xem được yêu cầu đang chờ của plan mình.
func (s *JoinService) ListPending(ctx context.Context, planID, viewerID string) ([]domain.JoinRequestView, error) {
	if !uuidPattern.MatchString(planID) {
		return nil, domain.ErrNotFound
	}
	view, err := s.plans.GetView(ctx, planID)
	if err != nil {
		return nil, err
	}
	if view.HostID != viewerID {
		return nil, domain.ErrForbidden
	}
	return s.requests.ListPending(ctx, planID)
}

// PendingGroup là một plan của host kèm các yêu cầu đang chờ trên plan đó (cũ nhất trước, không bao giờ rỗng).
type PendingGroup struct {
	Plan     domain.PlanView
	Requests []domain.JoinRequestView
}

// ListAllPending gom mọi yêu cầu đang chờ của các plan hostID tạo, theo từng plan (M-14).
// Bỏ plan đã huỷ / đã qua giờ vì không duyệt được nữa (R-07). Plan đã đủ người vẫn có, để host từ chối.
// Thứ tự plan như "Sắp tới" ở Buổi của tôi: giờ gần nhất trước, plan không có giờ xếp sau.
func (s *JoinService) ListAllPending(ctx context.Context, hostID string) ([]PendingGroup, error) {
	requests, err := s.requests.ListPendingByHost(ctx, hostID)
	if err != nil {
		return nil, err
	}
	if len(requests) == 0 {
		return []PendingGroup{}, nil
	}
	hosting, err := s.plans.ListHostedBy(ctx, hostID)
	if err != nil {
		return nil, err
	}
	byPlan := make(map[string][]domain.JoinRequestView)
	for _, r := range requests {
		byPlan[r.PlanID] = append(byPlan[r.PlanID], r)
	}
	groups := make([]PendingGroup, 0, len(byPlan))
	for _, plan := range filterByTime(hosting, domain.PlanTimeUpcoming, s.now()) {
		if waiting := byPlan[plan.ID]; len(waiting) > 0 {
			groups = append(groups, PendingGroup{Plan: plan, Requests: waiting})
		}
	}
	return groups, nil
}

// DecisionResult là yêu cầu sau khi xử lý + trạng thái plan lúc đó.
type DecisionResult struct {
	Request     domain.JoinRequest
	PlanStatus  domain.PlanStatus
	MemberCount int
}

// Approve duyệt yêu cầu trong một transaction có khoá dòng plan (R-03, R-04).
func (s *JoinService) Approve(ctx context.Context, requestID, hostID string) (*DecisionResult, error) {
	return s.decide(ctx, requestID, func(st domain.JoinState) (domain.JoinChange, error) {
		return domain.DecideApprove(st, hostID, s.now())
	})
}

// Decline từ chối yêu cầu đang chờ.
func (s *JoinService) Decline(ctx context.Context, requestID, hostID string) (*DecisionResult, error) {
	return s.decide(ctx, requestID, func(st domain.JoinState) (domain.JoinChange, error) {
		return domain.DecideDecline(st, hostID)
	})
}

func (s *JoinService) decide(ctx context.Context, requestID string,
	fn func(domain.JoinState) (domain.JoinChange, error)) (*DecisionResult, error) {
	if !uuidPattern.MatchString(requestID) {
		return nil, domain.ErrNotFound
	}
	st, err := s.requests.Decide(ctx, requestID, fn)
	if err != nil {
		return nil, err
	}
	return &DecisionResult{Request: st.Request, PlanStatus: st.Plan.Status, MemberCount: st.MemberCount}, nil
}

// MyPlans là dữ liệu màn "Buổi của tôi" (M-06): ba nhóm tôi tạo / tôi tham gia / đang chờ duyệt.
type MyPlans struct {
	Hosting []domain.PlanView
	Joined  []domain.PlanView
	Pending []domain.PlanView
}

// MyPlansInput: Time là giá trị thô của ?time= ("", "upcoming", "past").
type MyPlansInput struct {
	Time string
}

// MyPlans trả ba nhóm plan của userID, lọc theo thời gian nếu có.
// Lọc ở đây (không ở SQL) để quy tắc "đã qua" chỉ nằm một chỗ: domain.Plan.IsOver.
// Thứ tự: "sắp tới" gần nhất trước; còn lại giữ thứ tự repo (mới nhất trước).
func (s *JoinService) MyPlans(ctx context.Context, userID string, in MyPlansInput) (*MyPlans, error) {
	filter, err := domain.ParsePlanTimeFilter(in.Time)
	if err != nil {
		return nil, err
	}
	hosting, err := s.plans.ListHostedBy(ctx, userID)
	if err != nil {
		return nil, err
	}
	joined, err := s.plans.ListByRequestStatus(ctx, userID, domain.JoinRequestApproved)
	if err != nil {
		return nil, err
	}
	pending, err := s.plans.ListByRequestStatus(ctx, userID, domain.JoinRequestPending)
	if err != nil {
		return nil, err
	}
	now := s.now()
	return &MyPlans{
		Hosting: filterByTime(hosting, filter, now),
		Joined:  filterByTime(joined, filter, now),
		Pending: filterByTime(pending, filter, now),
	}, nil
}

// filterByTime luôn trả slice khác nil để JSON ra [] chứ không phải null.
func filterByTime(views []domain.PlanView, f domain.PlanTimeFilter, now time.Time) []domain.PlanView {
	out := make([]domain.PlanView, 0, len(views))
	for _, v := range views {
		if f.Match(v.Plan, now) {
			out = append(out, v)
		}
	}
	if f == domain.PlanTimeUpcoming {
		sort.SliceStable(out, func(i, j int) bool { return upcomingBefore(out[i].Plan, out[j].Plan) })
	}
	return out
}

// upcomingBefore: buổi có giờ đứng trước, giờ sớm hơn trước; buổi OPEN (không giờ) xếp sau, mới tạo trước.
func upcomingBefore(a, b domain.Plan) bool {
	aTime, bTime := a.StartAt != nil, b.StartAt != nil
	switch {
	case aTime && bTime:
		if !a.StartAt.Equal(*b.StartAt) {
			return a.StartAt.Before(*b.StartAt)
		}
	case aTime != bTime:
		return aTime
	default:
		if !a.CreatedAt.Equal(b.CreatedAt) {
			return a.CreatedAt.After(b.CreatedAt)
		}
	}
	return a.ID < b.ID
}
