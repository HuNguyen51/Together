package usecase

import (
	"context"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"

	"together/internal/domain"
)

const (
	defaultPageSize = 20
	maxPageSize     = 50
)

var uuidPattern = regexp.MustCompile(`^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$`)

// PlanService: xem danh sách và chi tiết buổi đi chơi.
type PlanService struct {
	plans   PlanRepository
	storage FileStorage
	now     func() time.Time
}

func NewPlanService(plans PlanRepository, storage FileStorage, now func() time.Time) *PlanService {
	return &PlanService{plans: plans, storage: storage, now: now}
}

// ListPlansInput là query của GET /api/plans. Chuỗi rỗng = không lọc; Limit 0 = mặc định.
type ListPlansInput struct {
	Kind     string
	Area     string
	Category string
	Query    string
	Cursor   string
	Limit    int
}

type PlanPage struct {
	Items      []domain.PlanView
	NextCursor *string
}

func (s *PlanService) List(ctx context.Context, in ListPlansInput) (*PlanPage, error) {
	filter := PlanFilter{
		Kind:     domain.PlanKind(in.Kind),
		Area:     strings.TrimSpace(in.Area),
		Category: domain.Category(in.Category),
		Query:    strings.TrimSpace(in.Query),
		Cursor:   in.Cursor,
		Limit:    in.Limit,
		Now:      s.now(),
	}
	if filter.Kind != "" && !filter.Kind.Valid() {
		return nil, domain.ValidationError("kind must be SCHEDULED or OPEN")
	}
	if filter.Category != "" && !filter.Category.Valid() {
		return nil, domain.ValidationError("unknown category")
	}
	if filter.Cursor != "" && !uuidPattern.MatchString(filter.Cursor) {
		return nil, domain.ValidationError("cursor must be a plan id")
	}
	if filter.Limit == 0 {
		filter.Limit = defaultPageSize
	}
	if filter.Limit < 1 || filter.Limit > maxPageSize {
		return nil, domain.ValidationError("limit must be 1-50")
	}

	// Lấy dư một phần tử để biết còn trang sau hay không.
	want := filter.Limit
	filter.Limit = want + 1
	items, err := s.plans.ListOpen(ctx, filter)
	if err != nil {
		return nil, err
	}

	page := &PlanPage{Items: items}
	if len(items) > want {
		page.Items = items[:want]
		last := page.Items[want-1].ID
		page.NextCursor = &last
	}
	return page, nil
}

// Get trả chi tiết plan cùng vai trò của người đang xem (viewerID).
func (s *PlanService) Get(ctx context.Context, planID, viewerID string) (*domain.PlanDetail, error) {
	if !uuidPattern.MatchString(planID) {
		return nil, domain.ErrNotFound
	}
	view, err := s.plans.GetView(ctx, planID)
	if err != nil {
		return nil, err
	}
	members, err := s.plans.ListMembers(ctx, planID)
	if err != nil {
		return nil, err
	}
	images, err := s.plans.ListImages(ctx, planID)
	if err != nil {
		return nil, err
	}

	detail := &domain.PlanDetail{PlanView: *view, Images: images, Members: members, MyRole: domain.PlanRoleNone}
	if view.HostID == viewerID {
		detail.MyRole = domain.PlanRoleHost
		if detail.PendingCount, err = s.plans.CountPendingRequests(ctx, planID); err != nil {
			return nil, err
		}
		return detail, nil
	}
	request, err := s.plans.FindActiveJoinRequest(ctx, planID, viewerID)
	if err != nil {
		return nil, err
	}
	if request != nil {
		detail.MyRole = request.Role()
		detail.MyJoinRequestID = &request.ID
	}
	return detail, nil
}

const (
	titleMax       = 100
	descriptionMax = 1000
	areaMax        = 100
	addressMax     = 200
	capacityMin    = 1
	capacityMax    = 20
)

// CreatePlanInput là body của POST /api/plans. Chuỗi rỗng/nil = không có.
type CreatePlanInput struct {
	Kind        string
	Title       string
	Description *string
	Category    string
	Area        string
	Address     *string
	StartAt     *time.Time
	Capacity    int
	ImageKeys   []string // key từ POST /api/plan-images, theo thứ tự hiển thị; key đầu là thumbnail
}

// Create tạo plan mới do hostID làm host, rồi trả về đúng dạng phần tử danh sách.
// Quy tắc (docs/02, roadmap bước 3): SCHEDULED bắt buộc address + startAt ở tương lai.
func (s *PlanService) Create(ctx context.Context, hostID string, in CreatePlanInput) (*domain.PlanView, error) {
	plan := &domain.Plan{
		HostID:      hostID,
		Kind:        domain.PlanKind(in.Kind),
		Title:       strings.TrimSpace(in.Title),
		Description: trimOptional(in.Description),
		Category:    domain.Category(in.Category),
		Area:        strings.TrimSpace(in.Area),
		Address:     trimOptional(in.Address),
		StartAt:     in.StartAt,
		Capacity:    in.Capacity,
	}

	if err := validatePlan(plan, s.now(), true); err != nil {
		return nil, err
	}

	if err := s.checkImageKeys(ctx, hostID, in.ImageKeys); err != nil {
		return nil, err
	}

	if err := s.plans.Create(ctx, plan, in.ImageKeys); err != nil {
		return nil, err
	}
	return s.plans.GetView(ctx, plan.ID)
}

// validatePlan kiểm tra các trường của plan, dùng chung cho tạo và sửa (docs/02 bảng plans).
// SCHEDULED bắt buộc address + startAt. checkStart: startAt (nếu có) phải ở tương lai —
// khi sửa mà không đổi giờ thì bỏ qua, để plan OPEN có giờ cũ đã qua vẫn sửa được chỗ khác.
func validatePlan(plan *domain.Plan, now time.Time, checkStart bool) error {
	if !plan.Kind.Valid() {
		return domain.ValidationError("kind must be SCHEDULED or OPEN")
	}
	if n := utf8.RuneCountInString(plan.Title); n < 1 || n > titleMax {
		return domain.ValidationError("title must be 1-100 characters")
	}
	if plan.Description != nil && utf8.RuneCountInString(*plan.Description) > descriptionMax {
		return domain.ValidationError("description must be at most 1000 characters")
	}
	if !plan.Category.Valid() {
		return domain.ValidationError("unknown category")
	}
	if n := utf8.RuneCountInString(plan.Area); n < 1 || n > areaMax {
		return domain.ValidationError("area must be 1-100 characters")
	}
	if plan.Address != nil && utf8.RuneCountInString(*plan.Address) > addressMax {
		return domain.ValidationError("address must be at most 200 characters")
	}
	if plan.Capacity < capacityMin || plan.Capacity > capacityMax {
		return domain.ValidationError("capacity must be 1-20")
	}
	if plan.Kind == domain.PlanKindScheduled {
		if plan.Address == nil {
			return domain.ValidationError("address is required for SCHEDULED plans")
		}
		if plan.StartAt == nil {
			return domain.ValidationError("startAt is required for SCHEDULED plans")
		}
	}
	if checkStart && plan.StartAt != nil && !plan.StartAt.After(now) {
		return domain.ValidationError("startAt must be in the future")
	}
	return nil
}

// checkImageKeys (F-16): tối đa 10 ảnh, không trùng, đúng là ảnh chính host đã upload và file còn tồn tại.
func (s *PlanService) checkImageKeys(ctx context.Context, hostID string, keys []string) error {
	if len(keys) > domain.MaxPlanImages {
		return domain.ValidationError("a plan can have at most 10 images")
	}
	seen := make(map[string]bool, len(keys))
	for _, key := range keys {
		if seen[key] {
			return domain.ValidationError("imageKeys must not contain duplicates")
		}
		seen[key] = true
		if !imageKeyOwnedBy(key, hostID) {
			return domain.ValidationError("unknown image key: " + key)
		}
		ok, err := s.storage.Exists(ctx, key)
		if err != nil {
			return err
		}
		if !ok {
			return domain.ValidationError("unknown image key: " + key)
		}
	}
	return nil
}

// trimOptional: nil hoặc chỉ toàn khoảng trắng → nil.
func trimOptional(s *string) *string {
	if s == nil {
		return nil
	}
	t := strings.TrimSpace(*s)
	if t == "" {
		return nil
	}
	return &t
}
