package http

import (
	"time"

	"together/internal/domain"
)

// Các struct JSON ở đây là hợp đồng API (docs/03), camelCase, khớp mobile/src/types.
// Domain không có tag JSON; chỉ lớp này biết API trông thế nào.

type registerRequest struct {
	Username    string `json:"username"`
	Password    string `json:"password"`
	DisplayName string `json:"displayName"`
}

type loginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

type userResponse struct {
	ID          string  `json:"id"`
	Username    string  `json:"username"`
	DisplayName string  `json:"displayName"`
	Bio         *string `json:"bio"`
	AvatarURL   *string `json:"avatarUrl"`
}

type authResponse struct {
	Token string       `json:"token"`
	User  userResponse `json:"user"`
}

type userSummaryResponse struct {
	ID          string  `json:"id"`
	DisplayName string  `json:"displayName"`
	AvatarURL   *string `json:"avatarUrl"`
}

// createPlanRequest là body của POST /api/plans. startAt là chuỗi ISO 8601 (RFC 3339).
type createPlanRequest struct {
	Kind        string  `json:"kind"`
	Title       string  `json:"title"`
	Description *string `json:"description"`
	Category    string  `json:"category"`
	Area        string  `json:"area"`
	Address     *string `json:"address"`
	StartAt     *string `json:"startAt"`
	Capacity    int     `json:"capacity"`
	// ImageKeys: key nhận từ POST /api/plan-images, tối đa 10, theo thứ tự hiển thị; key đầu là thumbnail.
	ImageKeys []string `json:"imageKeys"`
}

// updatePlanRequest là body của PATCH /api/plans/{id} (F-14). Trường vắng mặt hoặc null = giữ nguyên.
// description, address, startAt gửi "" = xoá (startAt / address chỉ xoá được với plan OPEN).
// imageKeys: [] = bỏ hết ảnh; danh sách = thay toàn bộ ảnh theo thứ tự (giữ ảnh cũ bằng cách gửi lại key của nó).
type updatePlanRequest struct {
	Title       *string   `json:"title"`
	Description *string   `json:"description"`
	Category    *string   `json:"category"`
	Area        *string   `json:"area"`
	Address     *string   `json:"address"`
	StartAt     *string   `json:"startAt"`
	Capacity    *int      `json:"capacity"`
	ImageKeys   *[]string `json:"imageKeys"`
}

// cancelPlanRequest là body (không bắt buộc) của POST /api/plans/{id}/cancel.
type cancelPlanRequest struct {
	Reason *string `json:"reason"`
}

type planResponse struct {
	ID          string  `json:"id"`
	Kind        string  `json:"kind"`
	Title       string  `json:"title"`
	Description *string `json:"description"` // có trong danh sách để feed Khám phá hiện mô tả ngắn
	Category    string  `json:"category"`
	Area        string  `json:"area"`
	Address     *string `json:"address"`
	StartAt     *string `json:"startAt"`
	Capacity    int     `json:"capacity"`
	MemberCount int     `json:"memberCount"`
	Status      string  `json:"status"`
	// ThumbnailURL: URL ảnh đầu tiên (F-16), null nếu plan không có ảnh.
	ThumbnailURL *string             `json:"thumbnailUrl"`
	Host         userSummaryResponse `json:"host"`
}

// planImageResponse: một ảnh của plan. Mobile dùng url để hiển thị; key để gửi lại trong
// imageKeys khi host sửa plan mà muốn giữ ảnh này (PATCH /api/plans/{id}).
type planImageResponse struct {
	ID  string `json:"id"`
	Key string `json:"key"`
	URL string `json:"url"`
}

// uploadImageResponse: kết quả POST /api/plan-images. Gửi key trong imageKeys khi tạo plan.
type uploadImageResponse struct {
	Key string `json:"key"`
	URL string `json:"url"`
}

type planListResponse struct {
	Items      []planResponse `json:"items"`
	NextCursor *string        `json:"nextCursor"`
}

// planDetailResponse = phần tử danh sách + các trường của màn chi tiết (docs/03).
type planDetailResponse struct {
	planResponse
	Images          []planImageResponse   `json:"images"` // theo thứ tự; images[0] là thumbnail
	Members         []userSummaryResponse `json:"members"`
	MyRole          string                `json:"myRole"`
	MyJoinRequestID *string               `json:"myJoinRequestId"`
	PendingCount    int                   `json:"pendingCount"` // chỉ có nghĩa khi myRole = HOST
}

func toUser(u *domain.User) userResponse {
	return userResponse{ID: u.ID, Username: u.Username, DisplayName: u.DisplayName, Bio: u.Bio, AvatarURL: u.AvatarURL}
}

func toUserSummary(u domain.UserSummary) userSummaryResponse {
	return userSummaryResponse{ID: u.ID, DisplayName: u.DisplayName, AvatarURL: u.AvatarURL}
}

func toPlan(v domain.PlanView, urls imageURLs) planResponse {
	var thumb *string
	if v.ThumbnailKey != nil {
		u := urls(*v.ThumbnailKey)
		thumb = &u
	}
	return planResponse{
		ThumbnailURL: thumb,
		ID:           v.ID,
		Kind:         string(v.Kind),
		Title:        v.Title,
		Description:  v.Description,
		Category:     string(v.Category),
		Area:         v.Area,
		Address:      v.Address,
		StartAt:      isoTime(v.StartAt),
		Capacity:     v.Capacity,
		MemberCount:  v.MemberCount,
		Status:       string(v.Status),
		Host:         toUserSummary(v.Host),
	}
}

func toPlanDetail(d *domain.PlanDetail, urls imageURLs) planDetailResponse {
	images := make([]planImageResponse, 0, len(d.Images))
	for _, img := range d.Images {
		images = append(images, planImageResponse{ID: img.ID, Key: img.FileKey, URL: urls(img.FileKey)})
	}
	members := make([]userSummaryResponse, 0, len(d.Members))
	for _, m := range d.Members {
		members = append(members, toUserSummary(m))
	}
	return planDetailResponse{
		planResponse:    toPlan(d.PlanView, urls),
		Images:          images,
		Members:         members,
		MyRole:          string(d.MyRole),
		MyJoinRequestID: d.MyJoinRequestID,
		PendingCount:    d.PendingCount,
	}
}

// isoTime: mọi thời gian trả về là ISO 8601 UTC, ví dụ "2026-12-12T13:00:00Z".
func isoTime(t *time.Time) *string {
	if t == nil {
		return nil
	}
	s := t.UTC().Format(time.RFC3339)
	return &s
}

// createJoinRequestRequest là body của POST /api/plans/{id}/join-requests.
type createJoinRequestRequest struct {
	Message *string `json:"message"`
}

// joinRequestCreatedResponse: docs/03 → 201 { id, status }.
type joinRequestCreatedResponse struct {
	ID     string `json:"id"`
	Status string `json:"status"`
}

// joinRequestResponse là một dòng ở M-07 (host xem yêu cầu).
type joinRequestResponse struct {
	ID        string              `json:"id"`
	Status    string              `json:"status"`
	Message   *string             `json:"message"`
	CreatedAt string              `json:"createdAt"`
	User      userSummaryResponse `json:"user"`
}

type joinRequestListResponse struct {
	Items []joinRequestResponse `json:"items"`
}

// decisionResponse: yêu cầu sau khi duyệt/từ chối + trạng thái plan lúc đó.
type decisionResponse struct {
	ID          string `json:"id"`
	Status      string `json:"status"`
	PlanID      string `json:"planId"`
	PlanStatus  string `json:"planStatus"`
	MemberCount int    `json:"memberCount"`
}

// myPlansResponse: docs/03 "Buổi của tôi".
type myPlansResponse struct {
	Hosting []planResponse `json:"hosting"`
	Joined  []planResponse `json:"joined"`
	Pending []planResponse `json:"pending"`
}

func toPlans(views []domain.PlanView, urls imageURLs) []planResponse {
	out := make([]planResponse, 0, len(views))
	for _, v := range views {
		out = append(out, toPlan(v, urls))
	}
	return out
}
