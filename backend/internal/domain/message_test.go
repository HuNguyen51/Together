package domain

import (
	"errors"
	"strings"
	"testing"
)

func TestCanReadAndSendMessage(t *testing.T) {
	open := Plan{HostID: "host", Status: PlanStatusOpen}
	cancelled := Plan{HostID: "host", Status: PlanStatusCancelled}
	approved := &JoinRequest{Status: JoinRequestApproved}
	pending := &JoinRequest{Status: JoinRequestPending}

	for name, tc := range map[string]struct {
		plan       Plan
		user       string
		req        *JoinRequest
		read, send error
	}{
		"host":                  {open, "host", nil, nil, nil},
		"thành viên":            {open, "binh", approved, nil, nil},
		"đang chờ duyệt":        {open, "binh", pending, ErrForbidden, ErrForbidden},
		"người ngoài":           {open, "chi", nil, ErrForbidden, ErrForbidden},
		"plan huỷ: host":        {cancelled, "host", nil, nil, ErrPlanClosed},
		"plan huỷ: thành viên":  {cancelled, "binh", approved, nil, ErrPlanClosed},
		"plan huỷ: người ngoài": {cancelled, "chi", nil, ErrForbidden, ErrForbidden},
	} {
		if err := CanReadMessages(tc.plan, tc.user, tc.req); !errors.Is(err, tc.read) && err != tc.read {
			t.Errorf("%s đọc: want %v, got %v", name, tc.read, err)
		}
		if err := CanSendMessage(tc.plan, tc.user, tc.req); !errors.Is(err, tc.send) && err != tc.send {
			t.Errorf("%s gửi: want %v, got %v", name, tc.send, err)
		}
	}
}

func TestNormalizeMessageBody(t *testing.T) {
	if b, err := NormalizeMessageBody("  Hi cả nhà \n"); err != nil || b != "Hi cả nhà" {
		t.Errorf("got %q %v", b, err)
	}
	if _, err := NormalizeMessageBody(strings.Repeat("ạ", 2000)); err != nil {
		t.Errorf("2000 ký tự phải hợp lệ: %v", err)
	}
	for _, bad := range []string{"", "   \n", strings.Repeat("a", 2001)} {
		if _, err := NormalizeMessageBody(bad); !errors.Is(err, ValidationError("")) {
			t.Errorf("%d ký tự: want VALIDATION_ERROR, got %v", len(bad), err)
		}
	}
}
