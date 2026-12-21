package usecase

import (
	"context"
	"errors"
	"fmt"
	"io"
	"strings"
	"testing"
	"time"

	"together/internal/domain"
)

type fakePlans struct {
	views    []domain.PlanView
	requests []domain.JoinRequest
	images   []domain.PlanImage
	lastList PlanFilter
	notices  []string // tin nhắn Change lưu vào chat
	// Dữ liệu "Buổi của tôi": hosted cho ListHostedBy, byStatus cho ListByRequestStatus, listErr để giả lỗi DB.
	hosted   []domain.PlanView
	byStatus map[domain.JoinRequestStatus][]domain.PlanView
	listErr  error
}

// Change giả lập transaction của repo thật: đếm APPROVED, gọi change, lưu nếu không lỗi.
func (f *fakePlans) Change(_ context.Context, id string, change func(domain.Plan, int) (PlanChange, error)) error {
	view, err := f.GetView(context.Background(), id)
	if err != nil {
		return err
	}
	members := 0
	for _, r := range f.requests {
		if r.PlanID == id && r.Status == domain.JoinRequestApproved {
			members++
		}
	}
	c, err := change(view.Plan, members)
	if err != nil {
		return err
	}
	view.Plan = c.Plan
	if c.ImageKeys != nil {
		kept := []domain.PlanImage{}
		for _, img := range f.images {
			if img.PlanID != id {
				kept = append(kept, img)
			}
		}
		view.ThumbnailKey = nil
		for i, key := range *c.ImageKeys {
			kept = append(kept, domain.PlanImage{ID: fmt.Sprint("img", len(kept)), PlanID: id, Position: i, FileKey: key})
			if i == 0 {
				k := key
				view.ThumbnailKey = &k
			}
		}
		f.images = kept
	}
	if c.Notice != nil {
		f.notices = append(f.notices, *c.Notice)
	}
	return nil
}

func (f *fakePlans) Create(_ context.Context, plan *domain.Plan, imageKeys []string) error {
	plan.ID = planID(len(f.views) + 1)
	plan.Status = domain.PlanStatusOpen
	view := domain.PlanView{Plan: *plan}
	for i, key := range imageKeys {
		f.images = append(f.images, domain.PlanImage{ID: fmt.Sprint("img", len(f.images)), PlanID: plan.ID, Position: i, FileKey: key})
		if i == 0 {
			view.ThumbnailKey = &key
		}
	}
	f.views = append(f.views, view)
	return nil
}

func (f *fakePlans) ListImages(_ context.Context, planID string) ([]domain.PlanImage, error) {
	out := []domain.PlanImage{}
	for _, img := range f.images {
		if img.PlanID == planID {
			out = append(out, img)
		}
	}
	return out, nil
}

// fakeStorage giữ file trong bộ nhớ.
type fakeStorage struct{ files map[string][]byte }

func newFakeStorage() *fakeStorage { return &fakeStorage{files: map[string][]byte{}} }

func (f *fakeStorage) Save(_ context.Context, key string, r io.Reader) error {
	data, err := io.ReadAll(r)
	f.files[key] = data
	return err
}

func (f *fakeStorage) Exists(_ context.Context, key string) (bool, error) {
	_, ok := f.files[key]
	return ok, nil
}

func (f *fakePlans) ListOpen(_ context.Context, filter PlanFilter) ([]domain.PlanView, error) {
	f.lastList = filter
	if filter.Limit < len(f.views) {
		return f.views[:filter.Limit], nil
	}
	return f.views, nil
}

func (f *fakePlans) GetView(_ context.Context, id string) (*domain.PlanView, error) {
	for i := range f.views {
		if f.views[i].ID == id {
			return &f.views[i], nil
		}
	}
	return nil, domain.ErrNotFound
}

func (f *fakePlans) ListMembers(context.Context, string) ([]domain.UserSummary, error) {
	return []domain.UserSummary{}, nil
}

func (f *fakePlans) FindActiveJoinRequest(_ context.Context, planID, userID string) (*domain.JoinRequest, error) {
	for i := range f.requests {
		r := f.requests[i]
		if r.PlanID == planID && r.UserID == userID {
			return &r, nil
		}
	}
	return nil, nil
}

func (f *fakePlans) CountPendingRequests(_ context.Context, planID string) (int, error) {
	n := 0
	for _, r := range f.requests {
		if r.PlanID == planID && r.Status == domain.JoinRequestPending {
			n++
		}
	}
	return n, nil
}

func (f *fakePlans) ListHostedBy(context.Context, string) ([]domain.PlanView, error) {
	return f.hosted, f.listErr
}

func (f *fakePlans) ListByRequestStatus(_ context.Context, _ string, status domain.JoinRequestStatus) ([]domain.PlanView, error) {
	return f.byStatus[status], f.listErr
}

func planID(n int) string { return fmt.Sprintf("b0000000-0000-4000-8000-%012d", n) }

func newPlans(n int) (*PlanService, *fakePlans) {
	repo := &fakePlans{}
	for i := 1; i <= n; i++ {
		repo.views = append(repo.views, domain.PlanView{Plan: domain.Plan{ID: planID(i), HostID: "host"}})
	}
	now := func() time.Time { return time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC) }
	return NewPlanService(repo, newFakeStorage(), now), repo
}

func TestListPlans_Pagination(t *testing.T) {
	svc, repo := newPlans(3)

	page, err := svc.List(context.Background(), ListPlansInput{Limit: 2})
	if err != nil {
		t.Fatal(err)
	}
	if len(page.Items) != 2 || page.NextCursor == nil || *page.NextCursor != planID(2) {
		t.Fatalf("got %d items, cursor %v", len(page.Items), page.NextCursor)
	}
	if repo.lastList.Limit != 3 {
		t.Errorf("repository should be asked for limit+1, got %d", repo.lastList.Limit)
	}

	page, _ = svc.List(context.Background(), ListPlansInput{})
	if len(page.Items) != 3 || page.NextCursor != nil {
		t.Fatalf("last page: got %d items, cursor %v", len(page.Items), page.NextCursor)
	}
}

func TestListPlans_Validation(t *testing.T) {
	svc, _ := newPlans(0)
	for name, in := range map[string]ListPlansInput{
		"bad kind":     {Kind: "PARTY"},
		"bad category": {Category: "karaoke"},
		"bad cursor":   {Cursor: "abc"},
		"limit > 50":   {Limit: 51},
	} {
		t.Run(name, func(t *testing.T) {
			_, err := svc.List(context.Background(), in)
			var de *domain.Error
			if !errors.As(err, &de) || de.Code != domain.CodeValidation {
				t.Fatalf("want VALIDATION_ERROR, got %v", err)
			}
		})
	}
}

func TestGetPlan_MyRole(t *testing.T) {
	svc, repo := newPlans(1)
	repo.requests = []domain.JoinRequest{
		{ID: "r1", PlanID: planID(1), UserID: "member", Status: domain.JoinRequestApproved},
		{ID: "r2", PlanID: planID(1), UserID: "waiting", Status: domain.JoinRequestPending},
	}
	for viewer, want := range map[string]domain.PlanRole{
		"host":     domain.PlanRoleHost,
		"member":   domain.PlanRoleMember,
		"waiting":  domain.PlanRolePending,
		"stranger": domain.PlanRoleNone,
	} {
		detail, err := svc.Get(context.Background(), planID(1), viewer)
		if err != nil {
			t.Fatal(err)
		}
		if detail.MyRole != want {
			t.Errorf("%s: want %s, got %s", viewer, want, detail.MyRole)
		}
		if wantPending := map[bool]int{true: 1, false: 0}[viewer == "host"]; detail.PendingCount != wantPending {
			t.Errorf("%s: pendingCount want %d, got %d", viewer, wantPending, detail.PendingCount)
		}
	}

	if _, err := svc.Get(context.Background(), "not-a-uuid", "host"); !errors.Is(err, domain.ErrNotFound) {
		t.Errorf("bad id: want NOT_FOUND, got %v", err)
	}
}

func validScheduled(now time.Time) CreatePlanInput {
	addr := "123 Lê Lợi, Q1"
	start := now.Add(48 * time.Hour)
	return CreatePlanInput{
		Kind: "SCHEDULED", Title: "  Cà phê tối thứ 7 ", Category: "coffee",
		Area: "Quận 1", Address: &addr, StartAt: &start, Capacity: 3,
	}
}

func TestCreatePlan_OK(t *testing.T) {
	svc, repo := newPlans(0)
	now := svc.now()

	view, err := svc.Create(context.Background(), "host", validScheduled(now))
	if err != nil {
		t.Fatal(err)
	}
	if view.HostID != "host" || view.Title != "Cà phê tối thứ 7" || view.Status != domain.PlanStatusOpen {
		t.Fatalf("unexpected plan: %+v", view.Plan)
	}

	blank := "   "
	open := CreatePlanInput{Kind: "OPEN", Title: "Ai rảnh đi chơi?", Category: "other", Area: "Quận 3", Capacity: 2, Description: &blank}
	view, err = svc.Create(context.Background(), "host", open)
	if err != nil {
		t.Fatal(err)
	}
	if view.Description != nil || view.Address != nil || view.StartAt != nil {
		t.Errorf("OPEN plan without optional fields should keep them nil: %+v", view.Plan)
	}
	if len(repo.views) != 2 {
		t.Errorf("want 2 plans saved, got %d", len(repo.views))
	}
}

func TestCreatePlan_Validation(t *testing.T) {
	svc, _ := newPlans(0)
	now := svc.now()
	past := now.Add(-time.Hour)
	empty := ""

	cases := map[string]func(in *CreatePlanInput){
		"bad kind":           func(in *CreatePlanInput) { in.Kind = "PARTY" },
		"empty title":        func(in *CreatePlanInput) { in.Title = "   " },
		"long title":         func(in *CreatePlanInput) { in.Title = strings.Repeat("a", 101) },
		"bad category":       func(in *CreatePlanInput) { in.Category = "karaoke" },
		"empty area":         func(in *CreatePlanInput) { in.Area = "" },
		"capacity 0":         func(in *CreatePlanInput) { in.Capacity = 0 },
		"capacity 21":        func(in *CreatePlanInput) { in.Capacity = 21 },
		"scheduled no addr":  func(in *CreatePlanInput) { in.Address = &empty },
		"scheduled no start": func(in *CreatePlanInput) { in.StartAt = nil },
		"start in past":      func(in *CreatePlanInput) { in.StartAt = &past },
	}
	for name, mutate := range cases {
		t.Run(name, func(t *testing.T) {
			in := validScheduled(now)
			mutate(&in)
			_, err := svc.Create(context.Background(), "host", in)
			var de *domain.Error
			if !errors.As(err, &de) || de.Code != domain.CodeValidation {
				t.Fatalf("want VALIDATION_ERROR, got %v", err)
			}
		})
	}
}
