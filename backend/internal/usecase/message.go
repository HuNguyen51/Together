package usecase

import (
	"context"
	"time"

	"together/internal/domain"
)

// MessageService: chat nhóm trong plan bằng polling (roadmap bước 5, R-05, R-07).
type MessageService struct {
	plans    PlanRepository
	messages MessageRepository
}

func NewMessageService(plans PlanRepository, messages MessageRepository) *MessageService {
	return &MessageService{plans: plans, messages: messages}
}

// List trả tin nhắn của plan, cũ → mới, tối đa domain.MessagePageMax.
// after = nil: lần mở màn, lấy các tin mới nhất. after khác nil: chỉ tin mới hơn after (polling).
func (s *MessageService) List(ctx context.Context, planID, userID string, after *time.Time) ([]domain.MessageView, error) {
	plan, request, err := s.load(ctx, planID, userID)
	if err != nil {
		return nil, err
	}
	if err := domain.CanReadMessages(plan, userID, request); err != nil {
		return nil, err
	}
	return s.messages.List(ctx, planID, after, domain.MessagePageMax)
}

// Send lưu một tin nhắn mới của userID vào plan.
func (s *MessageService) Send(ctx context.Context, planID, userID, body string) (*domain.MessageView, error) {
	plan, request, err := s.load(ctx, planID, userID)
	if err != nil {
		return nil, err
	}
	if err := domain.CanSendMessage(plan, userID, request); err != nil {
		return nil, err
	}
	text, err := domain.NormalizeMessageBody(body)
	if err != nil {
		return nil, err
	}
	return s.messages.Create(ctx, &domain.Message{PlanID: planID, SenderID: userID, Body: text})
}

// load đọc plan và yêu cầu còn hiệu lực của user trên plan đó (nếu là host thì không cần).
func (s *MessageService) load(ctx context.Context, planID, userID string) (domain.Plan, *domain.JoinRequest, error) {
	if !uuidPattern.MatchString(planID) {
		return domain.Plan{}, nil, domain.ErrNotFound
	}
	view, err := s.plans.GetView(ctx, planID)
	if err != nil {
		return domain.Plan{}, nil, err
	}
	if view.HostID == userID {
		return view.Plan, nil, nil
	}
	request, err := s.plans.FindActiveJoinRequest(ctx, planID, userID)
	if err != nil {
		return domain.Plan{}, nil, err
	}
	return view.Plan, request, nil
}
