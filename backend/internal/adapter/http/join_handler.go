package http

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"

	"together/internal/domain"
	"together/internal/usecase"
)

type joinHandler struct {
	joins *usecase.JoinService
	files Files
}

// POST /api/plans/{id}/join-requests 🔒 { message? } → 201 { id, status }
func (h *joinHandler) create(w http.ResponseWriter, r *http.Request) {
	var req createJoinRequestRequest
	// Body không bắt buộc: gửi rỗng = không kèm lời nhắn.
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil && !errors.Is(err, io.EOF) {
		writeError(w, r, domain.ValidationError("invalid JSON body"))
		return
	}
	jr, err := h.joins.Request(r.Context(), r.PathValue("id"), userIDFrom(r.Context()), req.Message)
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusCreated, joinRequestCreatedResponse{ID: jr.ID, Status: string(jr.Status)})
}

// GET /api/plans/{id}/join-requests 🔒 (chỉ host) → { items: [ yêu cầu PENDING ] }
func (h *joinHandler) listPending(w http.ResponseWriter, r *http.Request) {
	views, err := h.joins.ListPending(r.Context(), r.PathValue("id"), userIDFrom(r.Context()))
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, joinRequestListResponse{Items: toJoinRequests(views, h.files.urlsFor(r))})
}

// GET /api/me/join-requests 🔒 → { total, items: [ { plan, requests } ] }: yêu cầu đang chờ trên mọi plan tôi tạo.
func (h *joinHandler) listAllPending(w http.ResponseWriter, r *http.Request) {
	groups, err := h.joins.ListAllPending(r.Context(), userIDFrom(r.Context()))
	if err != nil {
		writeError(w, r, err)
		return
	}
	urls := h.files.urlsFor(r)
	res := pendingGroupListResponse{Items: make([]pendingGroupResponse, 0, len(groups))}
	for _, g := range groups {
		res.Total += len(g.Requests)
		res.Items = append(res.Items, pendingGroupResponse{Plan: toPlan(g.Plan, urls), Requests: toJoinRequests(g.Requests, urls)})
	}
	writeJSON(w, http.StatusOK, res)
}

// POST /api/join-requests/{id}/approve 🔒 (chỉ host)
func (h *joinHandler) approve(w http.ResponseWriter, r *http.Request) {
	res, err := h.joins.Approve(r.Context(), r.PathValue("id"), userIDFrom(r.Context()))
	writeDecision(w, r, res, err)
}

// POST /api/join-requests/{id}/decline 🔒 (chỉ host)
func (h *joinHandler) decline(w http.ResponseWriter, r *http.Request) {
	res, err := h.joins.Decline(r.Context(), r.PathValue("id"), userIDFrom(r.Context()))
	writeDecision(w, r, res, err)
}

func writeDecision(w http.ResponseWriter, r *http.Request, res *usecase.DecisionResult, err error) {
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, decisionResponse{
		ID: res.Request.ID, Status: string(res.Request.Status), PlanID: res.Request.PlanID,
		PlanStatus: string(res.PlanStatus), MemberCount: res.MemberCount,
	})
}

// GET /api/me/plans?time=upcoming|past 🔒 → { hosting, joined, pending }
// Không có time → trả mọi plan như trước (không phá mobile bản cũ).
func (h *joinHandler) myPlans(w http.ResponseWriter, r *http.Request) {
	in := usecase.MyPlansInput{Time: r.URL.Query().Get("time")}
	my, err := h.joins.MyPlans(r.Context(), userIDFrom(r.Context()), in)
	if err != nil {
		writeError(w, r, err)
		return
	}
	urls := h.files.urlsFor(r)
	writeJSON(w, http.StatusOK, myPlansResponse{
		Hosting: toPlans(my.Hosting, urls), Joined: toPlans(my.Joined, urls), Pending: toPlans(my.Pending, urls),
	})
}
