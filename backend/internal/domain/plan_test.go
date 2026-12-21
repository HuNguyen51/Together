package domain

import (
	"errors"
	"testing"
	"time"
)

func TestCanManagePlan(t *testing.T) {
	now := time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC)
	future, past := now.Add(time.Hour), now.Add(-time.Hour)

	cases := []struct {
		name string
		plan Plan
		user string
		want error
	}{
		{"host, open", Plan{HostID: "h", Status: PlanStatusOpen, Kind: PlanKindScheduled, StartAt: &future}, "h", nil},
		{"host, full", Plan{HostID: "h", Status: PlanStatusFull, Kind: PlanKindOpen}, "h", nil},
		{"not host", Plan{HostID: "h", Status: PlanStatusOpen, Kind: PlanKindOpen}, "x", ErrForbidden},
		{"cancelled", Plan{HostID: "h", Status: PlanStatusCancelled, Kind: PlanKindOpen}, "h", ErrPlanClosed},
		{"past", Plan{HostID: "h", Status: PlanStatusOpen, Kind: PlanKindScheduled, StartAt: &past}, "h", ErrPlanClosed},
	}
	for _, c := range cases {
		if err := CanManagePlan(c.plan, c.user, now); !errors.Is(err, c.want) && !(err == nil && c.want == nil) {
			t.Errorf("%s: want %v, got %v", c.name, c.want, err)
		}
	}
}

func TestStatusForMembers(t *testing.T) {
	cases := []struct {
		status   PlanStatus
		capacity int
		members  int
		want     PlanStatus
	}{
		{PlanStatusOpen, 3, 2, PlanStatusOpen},
		{PlanStatusOpen, 2, 2, PlanStatusFull},
		{PlanStatusFull, 4, 2, PlanStatusOpen}, // host tăng chỗ → mở lại
		{PlanStatusCancelled, 4, 0, PlanStatusCancelled},
	}
	for _, c := range cases {
		p := Plan{Status: c.status, Capacity: c.capacity}
		if got := p.StatusForMembers(c.members); got != c.want {
			t.Errorf("%+v: want %s, got %s", c, c.want, got)
		}
	}
	if err := CheckCapacity(1, 2); !errors.Is(err, ErrCapacityBelowMembers) {
		t.Errorf("want CAPACITY_BELOW_MEMBERS, got %v", err)
	}
	if err := CheckCapacity(2, 2); err != nil {
		t.Errorf("capacity == members should be fine, got %v", err)
	}
}

func TestParsePlanTimeFilter(t *testing.T) {
	for in, want := range map[string]PlanTimeFilter{
		"": PlanTimeAll, "upcoming": PlanTimeUpcoming, "past": PlanTimePast,
		" Upcoming ": PlanTimeUpcoming, "PAST": PlanTimePast,
	} {
		if got, err := ParsePlanTimeFilter(in); err != nil || got != want {
			t.Errorf("%q: want %q, got %q %v", in, want, got, err)
		}
	}
	for _, in := range []string{"future", "all", "past,upcoming", "1"} {
		if _, err := ParsePlanTimeFilter(in); !errors.Is(err, ValidationError("")) {
			t.Errorf("%q: want VALIDATION_ERROR, got %v", in, err)
		}
	}
}

func TestPlanTimeFilterMatch(t *testing.T) {
	now := time.Date(2026, 12, 8, 10, 0, 0, 0, time.UTC)
	future, past, exact := now.Add(time.Hour), now.Add(-time.Minute), now

	cases := []struct {
		name     string
		plan     Plan
		upcoming bool // Match(upcoming); Match(past) phải ngược lại
	}{
		{"có lịch, chưa tới giờ", Plan{Kind: PlanKindScheduled, StartAt: &future, Status: PlanStatusOpen}, true},
		{"có lịch, đã đủ người, chưa tới giờ", Plan{Kind: PlanKindScheduled, StartAt: &future, Status: PlanStatusFull}, true},
		{"có lịch, đúng giờ bắt đầu", Plan{Kind: PlanKindScheduled, StartAt: &exact, Status: PlanStatusOpen}, true},
		{"có lịch, đã qua giờ", Plan{Kind: PlanKindScheduled, StartAt: &past, Status: PlanStatusOpen}, false},
		{"có lịch, đã huỷ dù chưa tới giờ", Plan{Kind: PlanKindScheduled, StartAt: &future, Status: PlanStatusCancelled}, false},
		{"rủ chung, đang mở", Plan{Kind: PlanKindOpen, Status: PlanStatusOpen}, true},
		{"rủ chung, đã huỷ", Plan{Kind: PlanKindOpen, Status: PlanStatusCancelled}, false},
	}
	for _, c := range cases {
		if got := PlanTimeUpcoming.Match(c.plan, now); got != c.upcoming {
			t.Errorf("%s: upcoming want %v, got %v", c.name, c.upcoming, got)
		}
		if got := PlanTimePast.Match(c.plan, now); got == c.upcoming {
			t.Errorf("%s: past want %v, got %v", c.name, !c.upcoming, got)
		}
		if !PlanTimeAll.Match(c.plan, now) {
			t.Errorf("%s: không lọc thì phải giữ", c.name)
		}
	}
}
