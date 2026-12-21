package domain

// ErrorCode là mã lỗi nghiệp vụ, trùng với bảng mã lỗi ở docs/03-api.md §1.
// Lớp HTTP đổi mã này thành HTTP status; domain không biết gì về HTTP.
type ErrorCode string

const (
	CodeValidation        ErrorCode = "VALIDATION_ERROR"
	CodeUnauthorized      ErrorCode = "UNAUTHORIZED"
	CodeForbidden         ErrorCode = "FORBIDDEN"
	CodeNotFound          ErrorCode = "NOT_FOUND"
	CodeUsernameTaken     ErrorCode = "USERNAME_TAKEN"
	CodeAlreadyRequested  ErrorCode = "ALREADY_REQUESTED"
	CodePlanFull          ErrorCode = "PLAN_FULL"
	CodePlanClosed        ErrorCode = "PLAN_CLOSED"
	CodeCannotJoinOwnPlan ErrorCode = "CANNOT_JOIN_OWN_PLAN"
)

// Error là lỗi nghiệp vụ có mã. Mọi lỗi khác (DB rớt, bug) là lỗi hệ thống.
type Error struct {
	Code    ErrorCode
	Message string
}

func (e *Error) Error() string { return string(e.Code) + ": " + e.Message }

// Is cho phép errors.Is(err, domain.ErrNotFound) so theo mã, không theo con trỏ.
func (e *Error) Is(target error) bool {
	t, ok := target.(*Error)
	return ok && t.Code == e.Code
}

var (
	ErrUnauthorized       = &Error{CodeUnauthorized, "Unauthorized"}
	ErrInvalidCredentials = &Error{CodeUnauthorized, "Invalid username or password"}
	ErrForbidden          = &Error{CodeForbidden, "Forbidden"}
	ErrNotFound           = &Error{CodeNotFound, "Not found"}
	ErrUsernameTaken      = &Error{CodeUsernameTaken, "Username is already taken"}
	ErrAlreadyRequested   = &Error{CodeAlreadyRequested, "You already have an active request for this plan"}
	ErrPlanFull           = &Error{CodePlanFull, "This plan is full"}
	ErrPlanClosed         = &Error{CodePlanClosed, "This plan is cancelled or already started"}
	ErrCannotJoinOwnPlan  = &Error{CodeCannotJoinOwnPlan, "You cannot join your own plan"}
)

// ValidationError tạo lỗi dữ liệu đầu vào với lời nhắn cụ thể.
func ValidationError(message string) *Error {
	return &Error{Code: CodeValidation, Message: message}
}

// Mã lỗi thêm ở bước 4 (đã ghi vào docs/03 §1).
const CodeRequestNotPending ErrorCode = "REQUEST_NOT_PENDING"

// ErrRequestNotPending: host duyệt/từ chối một yêu cầu đã được xử lý hoặc đã rút.
var ErrRequestNotPending = &Error{CodeRequestNotPending, "This request is no longer pending"}

// Mã lỗi thêm cho ảnh plan (F-16, đã ghi vào docs/03 §1).
const CodeFileTooLarge ErrorCode = "FILE_TOO_LARGE"

// ErrFileTooLarge: ảnh vượt MaxImageBytes.
var ErrFileTooLarge = &Error{CodeFileTooLarge, "Image must be at most 5 MB"}

// Mã lỗi thêm cho F-14 sửa plan (đã ghi vào docs/03 §1).
const CodeCapacityBelowMembers ErrorCode = "CAPACITY_BELOW_MEMBERS"

// ErrCapacityBelowMembers: host giảm số chỗ xuống dưới số thành viên đã duyệt.
var ErrCapacityBelowMembers = &Error{CodeCapacityBelowMembers, "Capacity cannot be lower than the number of approved members"}
