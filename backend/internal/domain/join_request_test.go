package domain

import (
	"errors"
	"testing"
	"time"
)

var now = time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC)

func state(capacity, members int, status PlanStatus, req JoinRequestStatus) JoinState {
	return JoinState{
		Plan:        Plan{HostID: "host", Kind: PlanKindOpen, Capacity: capacity, Status: status},
		Request:     JoinRequest{Status: req},
		MemberCount: members,
	}
}

func TestDecideApprove(t *testing.T) {
	ch, err := DecideApprove(state(3, 1, PlanStatusOpen, JoinRequestPending), "host", now)
	if err != nil || ch.RequestStatus != JoinRequestApproved || ch.PlanStatus != PlanStatusOpen {
		t.Fatalf("còn chỗ: got %+v %v", ch, err)
	}
	ch, err = DecideApprove(state(2, 1, PlanStatusOpen, JoinRequestPending), "host", now)
	if err != nil || ch.PlanStatus != PlanStatusFull {
		t.Fatalf("người cuối phải làm plan FULL: got %+v %v", ch, err)
	}

	past := now.Add(-time.Hour)
	pastState := state(3, 0, PlanStatusOpen, JoinRequestPending)
	pastState.Plan.Kind, pastState.Plan.StartAt = PlanKindScheduled, &past

	for name, tc := range map[string]struct {
		s      JoinState
		caller string
		want   error
	}{
		"không phải host": {state(3, 0, PlanStatusOpen, JoinRequestPending), "other", ErrForbidden},
		"đã duyệt rồi":    {state(3, 1, PlanStatusOpen, JoinRequestApproved), "host", ErrRequestNotPending},
		"plan đã huỷ":     {state(3, 0, PlanStatusCancelled, JoinRequestPending), "host", ErrPlanClosed},
		"plan đã qua giờ": {pastState, "host", ErrPlanClosed},
		"hết chỗ":         {state(2, 2, PlanStatusFull, JoinRequestPending), "host", ErrPlanFull},
	} {
		if _, err := DecideApprove(tc.s, tc.caller, now); !errors.Is(err, tc.want) {
			t.Errorf("%s: want %v, got %v", name, tc.want, err)
		}
	}
}

func TestDecideDecline(t *testing.T) {
	ch, err := DecideDecline(state(2, 2, PlanStatusFull, JoinRequestPending), "host")
	if err != nil || ch.RequestStatus != JoinRequestDeclined || ch.PlanStatus != PlanStatusFull {
		t.Fatalf("got %+v %v", ch, err)
	}
	if _, err := DecideDecline(state(2, 0, PlanStatusOpen, JoinRequestPending), "other"); !errors.Is(err, ErrForbidden) {
		t.Errorf("không phải host: got %v", err)
	}
	if _, err := DecideDecline(state(2, 0, PlanStatusOpen, JoinRequestDeclined), "host"); !errors.Is(err, ErrRequestNotPending) {
		t.Errorf("đã từ chối: got %v", err)
	}
}

func TestCanRequest(t *testing.T) {
	open := Plan{HostID: "host", Kind: PlanKindOpen, Capacity: 2, Status: PlanStatusOpen}
	if err := CanRequest(open, 1, "me", now); err != nil {
		t.Fatalf("got %v", err)
	}
	if err := CanRequest(open, 0, "host", now); !errors.Is(err, ErrCannotJoinOwnPlan) {
		t.Errorf("host tự xin: got %v", err)
	}
	if err := CanRequest(open, 2, "me", now); !errors.Is(err, ErrPlanFull) {
		t.Errorf("hết chỗ: got %v", err)
	}
	cancelled := open
	cancelled.Status = PlanStatusCancelled
	if err := CanRequest(cancelled, 0, "me", now); !errors.Is(err, ErrPlanClosed) {
		t.Errorf("đã huỷ: got %v", err)
	}
}
