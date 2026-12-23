package http

import (
	"net/http"
	"time"

	"together/internal/domain"
	"together/internal/usecase"
)

type messageHandler struct {
	messages *usecase.MessageService
	files    Files
}

// GET /api/plans/{id}/messages?after=<ISO time> 🔒 (host + thành viên) → { items }
func (h *messageHandler) list(w http.ResponseWriter, r *http.Request) {
	var after *time.Time
	if s := r.URL.Query().Get("after"); s != "" {
		t, err := time.Parse(time.RFC3339Nano, s)
		if err != nil {
			writeError(w, r, domain.ValidationError("after must be an ISO 8601 time"))
			return
		}
		after = &t
	}
	views, err := h.messages.List(r.Context(), r.PathValue("id"), userIDFrom(r.Context()), after)
	if err != nil {
		writeError(w, r, err)
		return
	}
	items := make([]messageResponse, 0, len(views))
	urls := h.files.urlsFor(r)
	for _, v := range views {
		items = append(items, toMessage(v, urls))
	}
	writeJSON(w, http.StatusOK, messageListResponse{Items: items})
}

// POST /api/plans/{id}/messages 🔒 { body } → 201 tin vừa gửi
func (h *messageHandler) send(w http.ResponseWriter, r *http.Request) {
	var req sendMessageRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, r, err)
		return
	}
	v, err := h.messages.Send(r.Context(), r.PathValue("id"), userIDFrom(r.Context()), req.Body)
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusCreated, toMessage(*v, h.files.urlsFor(r)))
}

type sendMessageRequest struct {
	Body string `json:"body"`
}

type messageResponse struct {
	ID        string              `json:"id"`
	Body      string              `json:"body"`
	CreatedAt string              `json:"createdAt"`
	Sender    userSummaryResponse `json:"sender"`
}

type messageListResponse struct {
	Items []messageResponse `json:"items"`
}

// messageTimeLayout: UTC, luôn đủ 6 chữ số micro giây (độ chính xác của timestamptz).
// - App gửi lại đúng chuỗi này làm `after`; cắt về giây thì tin cùng giây với tin cuối sẽ bị lặp.
// - Độ dài cố định nên app so sánh / sắp xếp createdAt bằng so sánh chuỗi là đúng thứ tự thời gian.
const messageTimeLayout = "2006-01-02T15:04:05.000000Z07:00"

func toMessage(v domain.MessageView, urls imageURLs) messageResponse {
	return messageResponse{
		ID: v.ID, Body: v.Body, CreatedAt: v.CreatedAt.UTC().Format(messageTimeLayout),
		Sender: toUserSummary(v.Sender, urls),
	}
}
