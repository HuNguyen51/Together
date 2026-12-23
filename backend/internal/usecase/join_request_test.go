package usecase

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"together/internal/domain"
)

// fakeRequests giả lập R-02: trùng (plan, user) còn hiệu lực → ALREADY_REQUESTED.
type fakeRequests struct {
	items  []domain.JoinRequest
	byHost map[string][]domain.JoinRequestView
}

func (f *fakeRequests) Create(_ context.Context, jr *domain.JoinRequest) error {
	for _, r := range f.items {
		if r.PlanID == jr.PlanID && r.UserID == jr.UserID &&
			(r.Status == domain.JoinRequestPending || r.Status == domain.JoinRequestApproved) {
			return domain.ErrAlreadyRequested
		}
	}
	jr.ID, jr.Status = "r-new", domain.JoinRequestPending
	f.items = append(f.items, *jr)
	return nil
}

func (f *fakeRequests) ListPending(context.Context, string) ([]domain.JoinRequestView, error) {
	return []domain.JoinRequestView{}, nil
}

func (f *fakeRequests) ListPendingByHost(_ context.Context, hostID string) ([]domain.JoinRequestView, error) {
	return f.byHost[hostID], nil
}

func (f *fakeRequests) Decide(context.Context, string, func(domain.JoinState) (domain.JoinChange, error)) (*domain.JoinState, error) {
	return nil, domain.ErrNotFound
}

func newJoins() (*JoinService, *fakePlans, *fakeRequests) {
	plans := &fakePlans{views: []domain.PlanView{
		{Plan: domain.Plan{ID: planID(1), HostID: "host", Kind: domain.PlanKindOpen, Capacity: 2, Status: domain.PlanStatusOpen}},
		{Plan: domain.Plan{ID: planID(2), HostID: "host", Kind: domain.PlanKindOpen, Capacity: 1, Status: domain.PlanStatusFull}, MemberCount: 1},
	}}
	reqs := &fakeRequests{}
	now := func() time.Time { return time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC) }
	return NewJoinService(plans, reqs, now), plans, reqs
}

func TestJoinRequest(t *testing.T) {
	svc, _, _ := newJoins()
	ctx := context.Background()
	msg := "  Cho mình đi với  "

	jr, err := svc.Request(ctx, planID(1), "binh", &msg)
	if err != nil || jr.Status != domain.JoinRequestPending || *jr.Message != "Cho mình đi với" {
		t.Fatalf("got %+v %v", jr, err)
	}
	long := strings.Repeat("a", 301)
	for name, tc := range map[string]struct {
		plan, user string
		msg        *string
		want       error
	}{
		"gửi lần 2":        {planID(1), "binh", nil, domain.ErrAlreadyRequested},
		"host tự xin":      {planID(1), "host", nil, domain.ErrCannotJoinOwnPlan},
		"plan đã đủ":       {planID(2), "chi", nil, domain.ErrPlanFull},
		"plan không có":    {planID(9), "chi", nil, domain.ErrNotFound},
		"id sai":           {"abc", "chi", nil, domain.ErrNotFound},
		"lời nhắn quá dài": {planID(1), "chi", &long, domain.ValidationError("")},
	} {
		if _, err := svc.Request(ctx, tc.plan, tc.user, tc.msg); !errors.Is(err, tc.want) {
			t.Errorf("%s: want %v, got %v", name, tc.want, err)
		}
	}
}

func TestListPending_OnlyHost(t *testing.T) {
	svc, _, _ := newJoins()
	if _, err := svc.ListPending(context.Background(), planID(1), "binh"); !errors.Is(err, domain.ErrForbidden) {
		t.Errorf("want FORBIDDEN, got %v", err)
	}
	if _, err := svc.ListPending(context.Background(), planID(1), "host"); err != nil {
		t.Errorf("host: %v", err)
	}
}

func TestListAllPending(t *testing.T) {
	svc, plans, reqs := newJoins()
	plans.hosted = []domain.PlanView{
		openView("open", time.Hour, domain.PlanStatusOpen),
		scheduledView("tomorrow", 24*time.Hour, domain.PlanStatusOpen),
		scheduledView("in-2h-full", 2*time.Hour, domain.PlanStatusFull),
		scheduledView("no-request", time.Hour, domain.PlanStatusOpen),
		scheduledView("cancelled", 48*time.Hour, domain.PlanStatusCancelled),
		scheduledView("yesterday", -24*time.Hour, domain.PlanStatusOpen),
	}
	view := func(id, plan string) domain.JoinRequestView {
		return domain.JoinRequestView{JoinRequest: domain.JoinRequest{ID: id, PlanID: plan, Status: domain.JoinRequestPending}}
	}
	reqs.byHost = map[string][]domain.JoinRequestView{"host": {
		view("r1", "tomorrow"), view("r2", "open"), view("r3", "cancelled"),
		view("r4", "in-2h-full"), view("r5", "yesterday"), view("r6", "tomorrow"),
	}}

	groups, err := svc.ListAllPending(context.Background(), "host")
	if err != nil {
		t.Fatal(err)
	}
	// Giờ gần nhất trước, không giờ xếp sau; bỏ buổi đã huỷ, đã qua, không có ai chờ.
	got := []string{}
	for _, g := range groups {
		line := g.Plan.ID + ":"
		for _, r := range g.Requests {
			line += " " + r.ID
		}
		got = append(got, line)
	}
	if want := "in-2h-full: r4|tomorrow: r1 r6|open: r2"; strings.Join(got, "|") != want {
		t.Errorf("want %q, got %q", want, strings.Join(got, "|"))
	}

	// Không ai chờ → slice rỗng khác nil.
	none, err := svc.ListAllPending(context.Background(), "binh")
	if err != nil || none == nil || len(none) != 0 {
		t.Errorf("want empty non-nil, got %v %v", none, err)
	}
}
