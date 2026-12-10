package usecase

import (
	"context"
	"errors"
	"testing"
	"time"

	"together/internal/domain"
)

type fakeMessages struct {
	items     []domain.Message
	lastAfter *time.Time
	lastLimit int
}

func (f *fakeMessages) List(_ context.Context, planID string, after *time.Time, limit int) ([]domain.MessageView, error) {
	f.lastAfter, f.lastLimit = after, limit
	out := []domain.MessageView{}
	for _, m := range f.items {
		if m.PlanID == planID && (after == nil || m.CreatedAt.After(*after)) {
			out = append(out, domain.MessageView{Message: m})
		}
	}
	return out, nil
}

func (f *fakeMessages) Create(_ context.Context, m *domain.Message) (*domain.MessageView, error) {
	m.ID, m.CreatedAt = "m-new", time.Date(2026, 12, 9, 0, 0, 0, 0, time.UTC)
	f.items = append(f.items, *m)
	return &domain.MessageView{Message: *m, Sender: domain.UserSummary{ID: m.SenderID}}, nil
}

func newMessages() (*MessageService, *fakeMessages) {
	plans := &fakePlans{
		views: []domain.PlanView{
			{Plan: domain.Plan{ID: planID(1), HostID: "host", Status: domain.PlanStatusOpen}},
			{Plan: domain.Plan{ID: planID(2), HostID: "host", Status: domain.PlanStatusCancelled}},
		},
		requests: []domain.JoinRequest{
			{PlanID: planID(1), UserID: "binh", Status: domain.JoinRequestApproved},
			{PlanID: planID(1), UserID: "chi", Status: domain.JoinRequestPending},
			{PlanID: planID(2), UserID: "binh", Status: domain.JoinRequestApproved},
		},
	}
	msgs := &fakeMessages{}
	return NewMessageService(plans, msgs), msgs
}

func TestSendMessage(t *testing.T) {
	svc, msgs := newMessages()
	ctx := context.Background()

	m, err := svc.Send(ctx, planID(1), "binh", "  Ok, mình tới tầm 19h45. ")
	if err != nil || m.Body != "Ok, mình tới tầm 19h45." || m.SenderID != "binh" || len(msgs.items) != 1 {
		t.Fatalf("got %+v %v", m, err)
	}
	if _, err := svc.Send(ctx, planID(1), "host", "Chào"); err != nil {
		t.Errorf("host gửi: %v", err)
	}
	for name, tc := range map[string]struct {
		plan, user, body string
		want             error
	}{
		"đang chờ duyệt": {planID(1), "chi", "hi", domain.ErrForbidden},
		"người ngoài":    {planID(1), "demo", "hi", domain.ErrForbidden},
		"plan đã huỷ":    {planID(2), "binh", "hi", domain.ErrPlanClosed},
		"tin rỗng":       {planID(1), "binh", "   ", domain.ValidationError("")},
		"plan không có":  {planID(9), "binh", "hi", domain.ErrNotFound},
		"id sai":         {"abc", "binh", "hi", domain.ErrNotFound},
	} {
		if _, err := svc.Send(ctx, tc.plan, tc.user, tc.body); !errors.Is(err, tc.want) {
			t.Errorf("%s: want %v, got %v", name, tc.want, err)
		}
	}
	if len(msgs.items) != 2 {
		t.Errorf("chỉ 2 tin hợp lệ được lưu, có %d", len(msgs.items))
	}
}

func TestListMessages(t *testing.T) {
	svc, msgs := newMessages()
	ctx := context.Background()
	after := time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC)

	if _, err := svc.List(ctx, planID(1), "binh", &after); err != nil {
		t.Fatalf("thành viên đọc: %v", err)
	}
	if msgs.lastAfter == nil || !msgs.lastAfter.Equal(after) || msgs.lastLimit != domain.MessagePageMax {
		t.Errorf("after/limit không truyền xuống repo: %v %d", msgs.lastAfter, msgs.lastLimit)
	}
	if _, err := svc.List(ctx, planID(2), "binh", nil); err != nil {
		t.Errorf("plan đã huỷ vẫn đọc được: %v", err)
	}
	if _, err := svc.List(ctx, planID(1), "chi", nil); !errors.Is(err, domain.ErrForbidden) {
		t.Errorf("đang chờ duyệt: want FORBIDDEN, got %v", err)
	}
}
