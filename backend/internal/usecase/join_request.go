package usecase

import (
	"context"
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

// MyPlans là dữ liệu màn "Buổi của tôi" (M-06).
type MyPlans struct {
	Hosting []domain.PlanView
	Joined  []domain.PlanView
	Pending []domain.PlanView
}

func (s *JoinService) MyPlans(ctx context.Context, userID string) (*MyPlans, error) {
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
	return &MyPlans{Hosting: hosting, Joined: joined, Pending: pending}, nil
}
