package usecase

import (
	"context"
	"errors"
	"reflect"
	"testing"
	"time"

	"together/internal/domain"
)

// Mốc giờ trùng newJoins: 2026-12-08 00:00 UTC.
var myNow = time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC)

func scheduledView(id string, startIn time.Duration, status domain.PlanStatus) domain.PlanView {
	start := myNow.Add(startIn)
	return domain.PlanView{Plan: domain.Plan{ID: id, Kind: domain.PlanKindScheduled, StartAt: &start,
		Status: status, CreatedAt: myNow.Add(-72 * time.Hour)}}
}

func openView(id string, createdAgo time.Duration, status domain.PlanStatus) domain.PlanView {
	return domain.PlanView{Plan: domain.Plan{ID: id, Kind: domain.PlanKindOpen, Status: status,
		CreatedAt: myNow.Add(-createdAgo)}}
}

func ids(views []domain.PlanView) []string {
	out := []string{}
	for _, v := range views {
		out = append(out, v.ID)
	}
	return out
}

// newMyPlans dựng dữ liệu theo thứ tự repo thật trả (mới nhất trước).
func newMyPlans() (*JoinService, *fakePlans) {
	svc, plans, _ := newJoins()
	plans.hosted = []domain.PlanView{
		scheduledView("h-tomorrow", 24*time.Hour, domain.PlanStatusOpen),
		openView("h-open", time.Hour, domain.PlanStatusOpen),
		scheduledView("h-in-2h", 2*time.Hour, domain.PlanStatusFull),
		scheduledView("h-cancelled", 48*time.Hour, domain.PlanStatusCancelled),
		scheduledView("h-yesterday", -24*time.Hour, domain.PlanStatusOpen),
		openView("h-open-old", 240*time.Hour, domain.PlanStatusOpen),
	}
	plans.byStatus = map[domain.JoinRequestStatus][]domain.PlanView{
		domain.JoinRequestApproved: {
			scheduledView("j-next-week", 7*24*time.Hour, domain.PlanStatusOpen),
			scheduledView("j-last-week", -7*24*time.Hour, domain.PlanStatusFull),
		},
		domain.JoinRequestPending: {
			openView("p-open-cancelled", time.Hour, domain.PlanStatusCancelled),
			scheduledView("p-in-1h", time.Hour, domain.PlanStatusOpen),
		},
	}
	return svc, plans
}

func TestMyPlans_NoFilterKeepsEverythingInRepoOrder(t *testing.T) {
	svc, plans := newMyPlans()
	for _, in := range []string{"", "  "} {
		my, err := svc.MyPlans(context.Background(), "host", MyPlansInput{Time: in})
		if err != nil {
			t.Fatal(err)
		}
		if !reflect.DeepEqual(ids(my.Hosting), ids(plans.hosted)) ||
			len(my.Joined) != 2 || len(my.Pending) != 2 {
			t.Errorf("%q: got %v / %v / %v", in, ids(my.Hosting), ids(my.Joined), ids(my.Pending))
		}
	}
}

func TestMyPlans_Upcoming(t *testing.T) {
	svc, _ := newMyPlans()
	my, err := svc.MyPlans(context.Background(), "host", MyPlansInput{Time: "upcoming"})
	if err != nil {
		t.Fatal(err)
	}
	// Có giờ: sớm nhất trước. Rủ chung (không giờ) xếp sau, mới tạo trước. Bỏ buổi huỷ và đã qua.
	want := map[string][]string{
		"hosting": {"h-in-2h", "h-tomorrow", "h-open", "h-open-old"},
		"joined":  {"j-next-week"},
		"pending": {"p-in-1h"},
	}
	got := map[string][]string{"hosting": ids(my.Hosting), "joined": ids(my.Joined), "pending": ids(my.Pending)}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("want %v\n got %v", want, got)
	}
}

func TestMyPlans_Past(t *testing.T) {
	svc, _ := newMyPlans()
	my, err := svc.MyPlans(context.Background(), "host", MyPlansInput{Time: "past"})
	if err != nil {
		t.Fatal(err)
	}
	// Đã qua = đã huỷ hoặc qua giờ; giữ thứ tự repo (mới nhất trước).
	want := map[string][]string{
		"hosting": {"h-cancelled", "h-yesterday"},
		"joined":  {"j-last-week"},
		"pending": {"p-open-cancelled"},
	}
	got := map[string][]string{"hosting": ids(my.Hosting), "joined": ids(my.Joined), "pending": ids(my.Pending)}
	if !reflect.DeepEqual(got, want) {
		t.Errorf("want %v\n got %v", want, got)
	}
}

func TestMyPlans_UpcomingAndPastSplitEverything(t *testing.T) {
	svc, plans := newMyPlans()
	up, _ := svc.MyPlans(context.Background(), "host", MyPlansInput{Time: "upcoming"})
	past, _ := svc.MyPlans(context.Background(), "host", MyPlansInput{Time: "past"})
	if len(up.Hosting)+len(past.Hosting) != len(plans.hosted) {
		t.Errorf("sắp tới + đã qua phải bằng tổng: %d + %d != %d", len(up.Hosting), len(past.Hosting), len(plans.hosted))
	}
	seen := map[string]bool{}
	for _, id := range append(ids(up.Hosting), ids(past.Hosting)...) {
		if seen[id] {
			t.Errorf("%s nằm ở cả hai nhóm", id)
		}
		seen[id] = true
	}
}

func TestMyPlans_EmptyGroupsAreNotNil(t *testing.T) {
	svc, _, _ := newJoins() // repo trả nil cho mọi nhóm
	for _, in := range []string{"", "upcoming", "past"} {
		my, err := svc.MyPlans(context.Background(), "nobody", MyPlansInput{Time: in})
		if err != nil {
			t.Fatal(err)
		}
		if my.Hosting == nil || my.Joined == nil || my.Pending == nil {
			t.Errorf("%q: nhóm rỗng phải là [] để JSON không ra null", in)
		}
	}
}

func TestMyPlans_InvalidTime(t *testing.T) {
	svc, _ := newMyPlans()
	for _, in := range []string{"future", "all", "1"} {
		if _, err := svc.MyPlans(context.Background(), "host", MyPlansInput{Time: in}); !errors.Is(err, domain.ValidationError("")) {
			t.Errorf("%q: want VALIDATION_ERROR, got %v", in, err)
		}
	}
}

func TestMyPlans_RepoError(t *testing.T) {
	svc, plans := newMyPlans()
	boom := errors.New("db down")
	plans.listErr = boom
	if _, err := svc.MyPlans(context.Background(), "host", MyPlansInput{Time: "upcoming"}); !errors.Is(err, boom) {
		t.Errorf("want db error, got %v", err)
	}
}

func TestMyPlans_SameStartTimeOrderedByID(t *testing.T) {
	svc, plans := newMyPlans()
	plans.hosted = []domain.PlanView{
		scheduledView("b", time.Hour, domain.PlanStatusOpen),
		scheduledView("a", time.Hour, domain.PlanStatusOpen),
	}
	my, _ := svc.MyPlans(context.Background(), "host", MyPlansInput{Time: "upcoming"})
	if got := ids(my.Hosting); !reflect.DeepEqual(got, []string{"a", "b"}) {
		t.Errorf("cùng giờ phải xếp theo id cho ổn định, got %v", got)
	}
}
