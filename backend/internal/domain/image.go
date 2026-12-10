package domain

// PlanImage là một ảnh của plan (docs/02 bảng plan_images). Position 0 là thumbnail.
type PlanImage struct {
	ID       string
	PlanID   string
	Position int
	FileKey  string // đường dẫn tương đối trong kho ảnh; URL do lớp HTTP ghép
}

const (
	MaxPlanImages = 10      // F-16: tối đa 10 ảnh mỗi plan
	MaxImageBytes = 5 << 20 // 5 MB mỗi ảnh
)

// DetectImageExt nhận ra loại ảnh từ các byte đầu file (không tin tên file hay Content-Type client gửi).
// Chỉ nhận JPEG, PNG, WebP; trả "" nếu không phải.
func DetectImageExt(head []byte) string {
	switch {
	case len(head) >= 3 && head[0] == 0xFF && head[1] == 0xD8 && head[2] == 0xFF:
		return "jpg"
	case len(head) >= 8 && string(head[:8]) == "\x89PNG\r\n\x1a\n":
		return "png"
	case len(head) >= 12 && string(head[:4]) == "RIFF" && string(head[8:12]) == "WEBP":
		return "webp"
	}
	return ""
}
