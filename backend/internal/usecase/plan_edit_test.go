package usecase

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"together/internal/domain"
)

// newEditable tạo 1 plan SCHEDULED của hostID, 3 chỗ, có sẵn approved thành viên và 1 ảnh.
func newEditable(t *testing.T, approved int) (*PlanService, *fakePlans, *fakeStorage) {
	t.Helper()
	repo := &fakePlans{}
	storage := newFakeStorage()
	svc := NewPlanService(repo, storage, func() time.Time { return testNow })
	in := validScheduled(testNow)
	storage.files["plans/"+hostID+"/00000000-0000-4000-8000-000000000001.jpg"] = jpegBytes
	in.ImageKeys = []string{"plans/" + hostID + "/00000000-0000-4000-8000-000000000001.jpg"}
	if _, err := svc.Create(context.Background(), hostID, in); err != nil {
		t.Fatal(err)
	}
	for i := 0; i < approved; i++ {
		repo.requests = append(repo.requests, domain.JoinRequest{
			ID: "r" + string(rune('a'+i)), PlanID: planID(1), UserID: "member" + string(rune('a'+i)),
			Status: domain.JoinRequestApproved,
		})
	}
	return svc, repo, storage
}

func ptr[T any](v T) *T { return &v }

func wantCode(t *testing.T, err error, code domain.ErrorCode) {
	t.Helper()
	var de *domain.Error
	if !errors.As(err, &de) || de.Code != code {
		t.Fatalf("want %s, got %v", code, err)
	}
}

func TestUpdatePlan_OK(t *testing.T) {
	svc, repo, _ := newEditable(t, 0)
	later := testNow.Add(72 * time.Hour)

	detail, err := svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{
		Title: ptr("  Cà phê sáng CN "), Description: ptr("Có chỗ ngồi ngoài trời"),
		StartAt: &later, Capacity: ptr(5),
	})
	if err != nil {
		t.Fatal(err)
	}
	if detail.Title != "Cà phê sáng CN" || *detail.Description != "Có chỗ ngồi ngoài trời" ||
		!detail.StartAt.Equal(later) || detail.Capacity != 5 {
		t.Fatalf("plan not updated: %+v", detail.Plan)
	}
	if detail.Category != "coffee" || detail.Area != "Quận 1" || *detail.Address != "123 Lê Lợi, Q1" {
		t.Errorf("fields not sent must stay the same: %+v", detail.Plan)
	}
	if detail.MyRole != domain.PlanRoleHost || len(detail.Images) != 1 {
		t.Errorf("want host detail with the old image kept, got role %s, %d images", detail.MyRole, len(detail.Images))
	}
	if len(repo.notices) != 0 {
		t.Errorf("no members → no chat notice, got %v", repo.notices)
	}

	// Chuỗi rỗng xoá mô tả.
	detail, err = svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{Description: ptr("  ")})
	if err != nil || detail.Description != nil {
		t.Fatalf("empty description should clear it: %v, %v", err, detail.Description)
	}
}

func TestUpdatePlan_Rules(t *testing.T) {
	past := testNow.Add(-time.Hour)
	cases := map[string]struct {
		viewer string
		in     UpdatePlanInput
		want   domain.ErrorCode
	}{
		"not host":            {otherID, UpdatePlanInput{Title: ptr("x")}, domain.CodeForbidden},
		"empty title":         {hostID, UpdatePlanInput{Title: ptr(" ")}, domain.CodeValidation},
		"bad category":        {hostID, UpdatePlanInput{Category: ptr("karaoke")}, domain.CodeValidation},
		"clear address":       {hostID, UpdatePlanInput{Address: ptr("")}, domain.CodeValidation},
		"clear start":         {hostID, UpdatePlanInput{ClearStartAt: true}, domain.CodeValidation},
		"start in past":       {hostID, UpdatePlanInput{StartAt: &past}, domain.CodeValidation},
		"capacity 21":         {hostID, UpdatePlanInput{Capacity: ptr(21)}, domain.CodeValidation},
		"capacity < members":  {hostID, UpdatePlanInput{Capacity: ptr(1)}, domain.CodeCapacityBelowMembers},
		"foreign image":       {hostID, UpdatePlanInput{ImageKeys: &[]string{"plans/" + otherID + "/00000000-0000-4000-8000-000000000009.jpg"}}, domain.CodeValidation},
		"missing image file":  {hostID, UpdatePlanInput{ImageKeys: &[]string{"plans/" + hostID + "/00000000-0000-4000-8000-000000000009.jpg"}}, domain.CodeValidation},
		"duplicate image key": {hostID, UpdatePlanInput{ImageKeys: &[]string{"plans/" + hostID + "/00000000-0000-4000-8000-000000000001.jpg", "plans/" + hostID + "/00000000-0000-4000-8000-000000000001.jpg"}}, domain.CodeValidation},
	}
	for name, c := range cases {
		t.Run(name, func(t *testing.T) {
			svc, repo, _ := newEditable(t, 2)
			before := repo.views[0].Plan
			_, err := svc.Update(context.Background(), planID(1), c.viewer, c.in)
			wantCode(t, err, c.want)
			if repo.views[0].Plan != before {
				t.Errorf("plan must not change on error")
			}
		})
	}

	svc, _, _ := newEditable(t, 0)
	if _, err := svc.Update(context.Background(), "nope", hostID, UpdatePlanInput{}); !errors.Is(err, domain.ErrNotFound) {
		t.Errorf("bad id: want NOT_FOUND, got %v", err)
	}
}

func TestUpdatePlan_ClosedPlans(t *testing.T) {
	svc, repo, _ := newEditable(t, 0)
	repo.views[0].Status = domain.PlanStatusCancelled
	_, err := svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{Title: ptr("x")})
	wantCode(t, err, domain.CodePlanClosed)

	svc, repo, _ = newEditable(t, 0)
	past := testNow.Add(-time.Hour)
	repo.views[0].StartAt = &past
	_, err = svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{Title: ptr("x")})
	wantCode(t, err, domain.CodePlanClosed)
}

func TestUpdatePlan_CapacityRecomputesStatus(t *testing.T) {
	svc, repo, _ := newEditable(t, 2)

	detail, err := svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{Capacity: ptr(2)})
	if err != nil || detail.Status != domain.PlanStatusFull {
		t.Fatalf("capacity == members → FULL, got %v %v", detail, err)
	}
	detail, err = svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{Capacity: ptr(4)})
	if err != nil || detail.Status != domain.PlanStatusOpen {
		t.Fatalf("more seats → OPEN again, got %v %v", detail, err)
	}
	if len(repo.notices) != 0 {
		t.Errorf("capacity change alone should not post a chat notice: %v", repo.notices)
	}
}

func TestUpdatePlan_NoticeForMembers(t *testing.T) {
	svc, repo, _ := newEditable(t, 1)
	later := testNow.Add(72 * time.Hour)

	if _, err := svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{StartAt: &later}); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{Address: ptr("9 Pasteur"), Area: ptr("Quận 3")}); err != nil {
		t.Fatal(err)
	}
	// Gửi lại đúng giờ cũ: không phải thay đổi, không báo.
	if _, err := svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{StartAt: &later, Title: ptr("Tên mới")}); err != nil {
		t.Fatal(err)
	}
	if len(repo.notices) != 2 || !strings.Contains(repo.notices[0], "đổi giờ") || !strings.Contains(repo.notices[1], "đổi địa điểm") {
		t.Fatalf("unexpected notices: %q", repo.notices)
	}
}

func TestUpdatePlan_Images(t *testing.T) {
	svc, repo, storage := newEditable(t, 0)
	oldKey := "plans/" + hostID + "/00000000-0000-4000-8000-000000000001.jpg"
	newKey := "plans/" + hostID + "/00000000-0000-4000-8000-000000000002.jpg"
	storage.files[newKey] = jpegBytes

	// Ảnh mới lên đầu làm thumbnail, giữ ảnh cũ ở sau.
	detail, err := svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{ImageKeys: &[]string{newKey, oldKey}})
	if err != nil {
		t.Fatal(err)
	}
	if len(detail.Images) != 2 || detail.Images[0].FileKey != newKey || *repo.views[0].ThumbnailKey != newKey {
		t.Fatalf("want [new, old] with new as thumbnail, got %+v", detail.Images)
	}

	// [] bỏ hết ảnh.
	detail, err = svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{ImageKeys: &[]string{}})
	if err != nil || len(detail.Images) != 0 || repo.views[0].ThumbnailKey != nil {
		t.Fatalf("empty imageKeys should remove all images: %v %+v", err, detail)
	}

	// Không gửi imageKeys: giữ nguyên.
	if _, err := svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{ImageKeys: &[]string{oldKey}}); err != nil {
		t.Fatal(err)
	}
	detail, _ = svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{Title: ptr("Tên mới")})
	if len(detail.Images) != 1 {
		t.Errorf("images must stay when imageKeys is not sent, got %d", len(detail.Images))
	}
}

func TestCancelPlan(t *testing.T) {
	svc, repo, _ := newEditable(t, 2)

	detail, err := svc.Cancel(context.Background(), planID(1), hostID, ptr("  Trời mưa to  "))
	if err != nil {
		t.Fatal(err)
	}
	if detail.Status != domain.PlanStatusCancelled {
		t.Fatalf("want CANCELLED, got %s", detail.Status)
	}
	if len(repo.notices) != 1 || !strings.Contains(repo.notices[0], "đã bị huỷ") || !strings.Contains(repo.notices[0], "Lý do: Trời mưa to") {
		t.Fatalf("members should get a cancel notice with the reason: %q", repo.notices)
	}

	// Huỷ lần hai, sửa sau khi huỷ: PLAN_CLOSED.
	_, err = svc.Cancel(context.Background(), planID(1), hostID, nil)
	wantCode(t, err, domain.CodePlanClosed)
	_, err = svc.Update(context.Background(), planID(1), hostID, UpdatePlanInput{Title: ptr("x")})
	wantCode(t, err, domain.CodePlanClosed)
}

func TestCancelPlan_Rules(t *testing.T) {
	svc, repo, _ := newEditable(t, 0)

	_, err := svc.Cancel(context.Background(), planID(1), otherID, nil)
	wantCode(t, err, domain.CodeForbidden)
	_, err = svc.Cancel(context.Background(), planID(1), hostID, ptr(strings.Repeat("a", 301)))
	wantCode(t, err, domain.CodeValidation)
	if repo.views[0].Status != domain.PlanStatusOpen {
		t.Fatalf("failed cancel must not change the plan")
	}

	// Không có thành viên: huỷ được, không cần báo vào chat.
	if _, err := svc.Cancel(context.Background(), planID(1), hostID, nil); err != nil {
		t.Fatal(err)
	}
	if len(repo.notices) != 0 {
		t.Errorf("no members → no notice, got %q", repo.notices)
	}

	svc, repo, _ = newEditable(t, 0)
	past := testNow.Add(-time.Hour)
	repo.views[0].StartAt = &past
	_, err = svc.Cancel(context.Background(), planID(1), hostID, nil)
	wantCode(t, err, domain.CodePlanClosed)
}
