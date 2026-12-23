// Package usecase chứa logic ứng dụng: mỗi hàm public là một việc app làm.
//
// Các interface trong file này là "cổng" (port) mà use case cần từ bên ngoài.
// Use case khai báo chúng; adapter (postgres, security) hiện thực chúng.
// Nhờ vậy usecase chỉ import domain, không import pgx, net/http hay jwt.
package usecase

import (
	"context"
	"io"
	"time"

	"together/internal/domain"
)

type UserRepository interface {
	// Create lưu user mới, điền ID và CreatedAt. Trùng username → domain.ErrUsernameTaken.
	Create(ctx context.Context, user *domain.User) error
	// GetByUsername / GetByID: không có → domain.ErrNotFound.
	GetByUsername(ctx context.Context, username string) (*domain.User, error)
	GetByID(ctx context.Context, id string) (*domain.User, error)
	// UpdateProfile lưu các trường khác nil rồi trả user sau khi sửa. Không có user → domain.ErrNotFound.
	UpdateProfile(ctx context.Context, id string, change ProfileChange) (*domain.User, error)
}

// ProfileChange là thứ cần lưu khi sửa hồ sơ (F-04). nil = giữ nguyên; Bio, Avatar rỗng = xoá (NULL).
type ProfileChange struct {
	DisplayName *string
	Bio         *string
	Avatar      *string
}

// PlanFilter là điều kiện cho danh sách plan đang mở. Chuỗi rỗng = không lọc.
type PlanFilter struct {
	Kind     domain.PlanKind
	Area     string
	Category domain.Category
	Query    string // từ khoá trong tiêu đề
	Cursor   string // id plan cuối của trang trước
	Limit    int
	Now      time.Time
}

type PlanRepository interface {
	// Create lưu plan mới cùng ảnh của nó trong MỘT transaction, điền ID, Status, CreatedAt, UpdatedAt.
	// imageKeys theo đúng thứ tự hiển thị: phần tử i có position = i (0 là thumbnail).
	Create(ctx context.Context, plan *domain.Plan, imageKeys []string) error
	// ListImages trả ảnh của plan theo position tăng dần (rỗng nếu không có).
	ListImages(ctx context.Context, planID string) ([]domain.PlanImage, error)
	// ListOpen trả plan OPEN/FULL chưa qua giờ, sắp theo COALESCE(start_at, created_at), id.
	ListOpen(ctx context.Context, filter PlanFilter) ([]domain.PlanView, error)
	// GetView: không có → domain.ErrNotFound.
	GetView(ctx context.Context, id string) (*domain.PlanView, error)
	// ListMembers trả các thành viên APPROVED (không gồm host).
	ListMembers(ctx context.Context, planID string) ([]domain.UserSummary, error)
	// FindActiveJoinRequest trả yêu cầu PENDING/APPROVED của user trên plan, hoặc nil nếu không có.
	FindActiveJoinRequest(ctx context.Context, planID, userID string) (*domain.JoinRequest, error)
	// CountPendingRequests đếm yêu cầu PENDING của plan (nút "Xem yêu cầu (n)" của host).
	CountPendingRequests(ctx context.Context, planID string) (int, error)
	// ListHostedBy trả mọi plan user tạo (kể cả đã huỷ/qua giờ), mới nhất trước.
	ListHostedBy(ctx context.Context, userID string) ([]domain.PlanView, error)
	// ListByRequestStatus trả các plan user có yêu cầu ở trạng thái status, mới nhất trước.
	ListByRequestStatus(ctx context.Context, userID string, status domain.JoinRequestStatus) ([]domain.PlanView, error)
	// Change (F-14 sửa / huỷ) mở MỘT transaction: khoá dòng plan (SELECT … FOR UPDATE), đếm thành viên
	// APPROVED, gọi change rồi lưu thứ nó trả về. Khoá plan để sửa capacity không chạy đua với
	// việc duyệt yêu cầu (R-03). change trả lỗi → rollback, trả nguyên lỗi đó. Không có plan → domain.ErrNotFound.
	Change(ctx context.Context, planID string, change func(plan domain.Plan, memberCount int) (PlanChange, error)) error
}

// PlanChange là thứ cần lưu sau khi use case quyết định sửa / huỷ một plan.
type PlanChange struct {
	// Plan mang giá trị mới của các cột sửa được (title, description, category, area, address,
	// start_at, capacity) và status. id, host_id, kind không bao giờ đổi.
	Plan domain.Plan
	// ImageKeys: nil = giữ nguyên ảnh; khác nil = thay toàn bộ ảnh theo đúng thứ tự này ([] = bỏ hết ảnh).
	ImageKeys *[]string
	// Notice: nếu khác nil, lưu thêm một tin nhắn của host vào chat của plan trong cùng transaction,
	// để thành viên biết buổi vừa đổi giờ / địa điểm hoặc vừa bị huỷ (demo chưa có push).
	Notice *string
}

type JoinRequestRepository interface {
	// Create lưu yêu cầu PENDING mới, điền ID, Status, CreatedAt, UpdatedAt.
	// Vi phạm partial unique index R-02 → domain.ErrAlreadyRequested.
	Create(ctx context.Context, request *domain.JoinRequest) error
	// ListPending trả các yêu cầu PENDING của plan kèm người gửi, cũ nhất trước.
	ListPending(ctx context.Context, planID string) ([]domain.JoinRequestView, error)
	// ListPendingByHost trả mọi yêu cầu PENDING của các plan hostID tạo (kể cả plan đã huỷ/qua giờ)
	// kèm người gửi, cũ nhất trước.
	ListPendingByHost(ctx context.Context, hostID string) ([]domain.JoinRequestView, error)
	// Decide mở một transaction, khoá dòng plan của yêu cầu (SELECT … FOR UPDATE), đọc trạng thái,
	// gọi decide rồi lưu thay đổi nó trả về. decide trả lỗi → rollback, trả nguyên lỗi đó.
	// Không có yêu cầu → domain.ErrNotFound.
	Decide(ctx context.Context, requestID string,
		decide func(domain.JoinState) (domain.JoinChange, error)) (*domain.JoinState, error)
}

type MessageRepository interface {
	// List trả tin nhắn của plan kèm người gửi, sắp cũ → mới, tối đa limit tin.
	// after = nil: limit tin MỚI NHẤT. after khác nil: limit tin đầu tiên có created_at > after.
	List(ctx context.Context, planID string, after *time.Time, limit int) ([]domain.MessageView, error)
	// Create lưu tin nhắn, trả lại kèm ID, CreatedAt và người gửi.
	Create(ctx context.Context, message *domain.Message) (*domain.MessageView, error)
}

// FileStorage là kho file ảnh. Key là đường dẫn tương đối, ví dụ "plans/<userId>/<uuid>.jpg".
// Hiện thực hiện tại: ổ đĩa (adapter/storage). Sau này có thể là S3/R2 mà usecase không đổi.
type FileStorage interface {
	// Save ghi toàn bộ r vào key. Không bao giờ để lại file ghi dở.
	Save(ctx context.Context, key string, r io.Reader) error
	Exists(ctx context.Context, key string) (bool, error)
}

type PasswordHasher interface {
	Hash(password string) (string, error)
	Compare(hash, password string) bool
}

type TokenService interface {
	Issue(userID string) (string, error)
	// Parse trả userID nếu token hợp lệ và chưa hết hạn.
	Parse(token string) (string, error)
}
