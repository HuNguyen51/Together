package usecase

import (
	"context"
	"strings"
	"time"
	"unicode/utf8"

	"together/internal/domain"
)

// UpdatePlanInput là body của PATCH /api/plans/{id} (F-14). Trường nil = giữ nguyên.
// Với trường không bắt buộc (description, address), chuỗi rỗng = xoá giá trị.
// kind không sửa được: đổi loại là đổi hẳn bản chất bài đăng, nên huỷ rồi tạo bài mới.
type UpdatePlanInput struct {
	Title        *string
	Description  *string
	Category     *string
	Area         *string
	Address      *string
	StartAt      *time.Time
	ClearStartAt bool // startAt gửi chuỗi rỗng: bỏ giờ (chỉ hợp lệ với plan OPEN)
	Capacity     *int
	ImageKeys    *[]string // nil = giữ ảnh; [] = bỏ hết; còn lại = danh sách mới theo thứ tự (phần tử đầu là thumbnail)
}

// Update cho host sửa plan của mình rồi trả về chi tiết plan sau khi sửa.
// Quy tắc: chỉ host, plan chưa huỷ / chưa qua giờ (R-07), dữ liệu hợp lệ như lúc tạo,
// capacity không thấp hơn số thành viên đã duyệt, status OPEN/FULL tính lại theo capacity mới (R-04).
func (s *PlanService) Update(ctx context.Context, planID, hostID string, in UpdatePlanInput) (*domain.PlanDetail, error) {
	if !uuidPattern.MatchString(planID) {
		return nil, domain.ErrNotFound
	}

	// Ảnh: key đang thuộc plan thì giữ được; key mới phải do chính host upload và còn file.
	var keepable map[string]bool
	if in.ImageKeys != nil {
		current, err := s.plans.ListImages(ctx, planID)
		if err != nil {
			return nil, err
		}
		keepable = make(map[string]bool, len(current))
		for _, img := range current {
			keepable[img.FileKey] = true
		}
	}

	err := s.plans.Change(ctx, planID, func(old domain.Plan, memberCount int) (PlanChange, error) {
		now := s.now()
		if err := domain.CanManagePlan(old, hostID, now); err != nil {
			return PlanChange{}, err
		}
		if in.ImageKeys != nil {
			if err := s.checkEditImageKeys(ctx, hostID, *in.ImageKeys, keepable); err != nil {
				return PlanChange{}, err
			}
		}

		p := old
		if in.Title != nil {
			p.Title = strings.TrimSpace(*in.Title)
		}
		if in.Description != nil {
			p.Description = trimOptional(in.Description)
		}
		if in.Category != nil {
			p.Category = domain.Category(*in.Category)
		}
		if in.Area != nil {
			p.Area = strings.TrimSpace(*in.Area)
		}
		if in.Address != nil {
			p.Address = trimOptional(in.Address)
		}
		startChanged := false
		switch {
		case in.ClearStartAt:
			startChanged = p.StartAt != nil
			p.StartAt = nil
		case in.StartAt != nil:
			startChanged = p.StartAt == nil || !p.StartAt.Equal(*in.StartAt)
			p.StartAt = in.StartAt
		}
		if in.Capacity != nil {
			p.Capacity = *in.Capacity
		}

		if err := validatePlan(&p, now, startChanged); err != nil {
			return PlanChange{}, err
		}
		if err := domain.CheckCapacity(p.Capacity, memberCount); err != nil {
			return PlanChange{}, err
		}
		p.Status = p.StatusForMembers(memberCount)

		change := PlanChange{Plan: p, ImageKeys: in.ImageKeys}
		if memberCount > 0 {
			change.Notice = changeNotice(old, p)
		}
		return change, nil
	})
	if err != nil {
		return nil, err
	}
	return s.Get(ctx, planID, hostID)
}

const cancelReasonMax = 300

// Cancel cho host huỷ plan (OPEN/FULL → CANCELLED), kèm lý do tuỳ chọn, rồi trả chi tiết plan.
// Plan đã huỷ biến khỏi Khám phá, không nhận yêu cầu, không gửi được tin mới (R-07);
// thành viên vẫn thấy nó trong "Buổi của tôi" với nhãn Đã huỷ và vẫn đọc được chat.
// Nếu có thành viên, một tin nhắn báo huỷ (kèm lý do) được lưu vào chat trong cùng transaction.
func (s *PlanService) Cancel(ctx context.Context, planID, hostID string, reason *string) (*domain.PlanDetail, error) {
	if !uuidPattern.MatchString(planID) {
		return nil, domain.ErrNotFound
	}
	why := trimOptional(reason)
	if why != nil && utf8.RuneCountInString(*why) > cancelReasonMax {
		return nil, domain.ValidationError("reason must be at most 300 characters")
	}

	err := s.plans.Change(ctx, planID, func(old domain.Plan, memberCount int) (PlanChange, error) {
		if err := domain.CanManagePlan(old, hostID, s.now()); err != nil {
			return PlanChange{}, err
		}
		p := old
		p.Status = domain.PlanStatusCancelled
		change := PlanChange{Plan: p}
		if memberCount > 0 {
			text := "❌ Buổi này đã bị huỷ."
			if why != nil {
				text += "\nLý do: " + *why
			}
			change.Notice = &text
		}
		return change, nil
	})
	if err != nil {
		return nil, err
	}
	return s.Get(ctx, planID, hostID)
}

// checkEditImageKeys giống checkImageKeys nhưng cho phép giữ lại ảnh đang có của plan.
func (s *PlanService) checkEditImageKeys(ctx context.Context, hostID string, keys []string, keepable map[string]bool) error {
	fresh := make([]string, 0, len(keys))
	seen := make(map[string]bool, len(keys))
	for _, key := range keys {
		if seen[key] {
			return domain.ValidationError("imageKeys must not contain duplicates")
		}
		seen[key] = true
		if !keepable[key] {
			fresh = append(fresh, key)
		}
	}
	if len(keys) > domain.MaxPlanImages {
		return domain.ValidationError("a plan can have at most 10 images")
	}
	return s.checkImageKeys(ctx, hostID, fresh)
}

// changeNotice: khi giờ hoặc nơi gặp đổi, báo vào chat cho thành viên biết. Đổi chữ khác thì không báo.
func changeNotice(old, p domain.Plan) *string {
	timeChanged := !sameTime(old.StartAt, p.StartAt)
	placeChanged := !sameString(old.Address, p.Address) || old.Area != p.Area
	var what string
	switch {
	case timeChanged && placeChanged:
		what = "giờ và địa điểm"
	case timeChanged:
		what = "giờ"
	case placeChanged:
		what = "địa điểm"
	default:
		return nil
	}
	text := "📌 Buổi vừa đổi " + what + ". Mọi người xem lại chi tiết nhé."
	return &text
}

func sameTime(a, b *time.Time) bool {
	if a == nil || b == nil {
		return a == b
	}
	return a.Equal(*b)
}

func sameString(a, b *string) bool {
	if a == nil || b == nil {
		return a == b
	}
	return *a == *b
}
