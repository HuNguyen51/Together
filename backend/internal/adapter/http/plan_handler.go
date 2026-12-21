package http

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strconv"
	"time"

	"together/internal/domain"
	"together/internal/usecase"
)

type planHandler struct {
	plans *usecase.PlanService
	files Files
}

// GET /api/plans?kind=&area=&category=&q=&limit=&cursor= 🔒
func (h *planHandler) list(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	in := usecase.ListPlansInput{
		Kind:     q.Get("kind"),
		Area:     q.Get("area"),
		Category: q.Get("category"),
		Query:    q.Get("q"),
		Cursor:   q.Get("cursor"),
	}
	if s := q.Get("limit"); s != "" {
		n, err := strconv.Atoi(s)
		if err != nil {
			writeError(w, r, domain.ValidationError("limit must be a number"))
			return
		}
		in.Limit = n
	}

	page, err := h.plans.List(r.Context(), in)
	if err != nil {
		writeError(w, r, err)
		return
	}
	items := toPlans(page.Items, h.files.urlsFor(r))
	writeJSON(w, http.StatusOK, planListResponse{Items: items, NextCursor: page.NextCursor})
}

// POST /api/plans 🔒 → 201 plan vừa tạo (dạng phần tử danh sách)
func (h *planHandler) create(w http.ResponseWriter, r *http.Request) {
	var req createPlanRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, r, err)
		return
	}
	in := usecase.CreatePlanInput{
		Kind: req.Kind, Title: req.Title, Description: req.Description, Category: req.Category,
		Area: req.Area, Address: req.Address, Capacity: req.Capacity, ImageKeys: req.ImageKeys,
	}
	if req.StartAt != nil && *req.StartAt != "" {
		t, err := time.Parse(time.RFC3339, *req.StartAt)
		if err != nil {
			writeError(w, r, domain.ValidationError("startAt must be an ISO 8601 time, e.g. 2026-12-12T13:00:00Z"))
			return
		}
		in.StartAt = &t
	}

	view, err := h.plans.Create(r.Context(), userIDFrom(r.Context()), in)
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusCreated, toPlan(*view, h.files.urlsFor(r)))
}

// GET /api/plans/{id} 🔒
func (h *planHandler) get(w http.ResponseWriter, r *http.Request) {
	detail, err := h.plans.Get(r.Context(), r.PathValue("id"), userIDFrom(r.Context()))
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, toPlanDetail(detail, h.files.urlsFor(r)))
}

// PATCH /api/plans/{id} 🔒 (chỉ host) → 200 chi tiết plan sau khi sửa
func (h *planHandler) update(w http.ResponseWriter, r *http.Request) {
	var req updatePlanRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, r, err)
		return
	}
	in := usecase.UpdatePlanInput{
		Title: req.Title, Description: req.Description, Category: req.Category, Area: req.Area,
		Address: req.Address, Capacity: req.Capacity, ImageKeys: req.ImageKeys,
	}
	if req.StartAt != nil {
		if *req.StartAt == "" {
			in.ClearStartAt = true
		} else {
			t, err := time.Parse(time.RFC3339, *req.StartAt)
			if err != nil {
				writeError(w, r, domain.ValidationError("startAt must be an ISO 8601 time, e.g. 2026-12-12T13:00:00Z"))
				return
			}
			in.StartAt = &t
		}
	}

	detail, err := h.plans.Update(r.Context(), r.PathValue("id"), userIDFrom(r.Context()), in)
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, toPlanDetail(detail, h.files.urlsFor(r)))
}

// POST /api/plans/{id}/cancel 🔒 (chỉ host) { reason? } → 200 chi tiết plan (status CANCELLED)
func (h *planHandler) cancel(w http.ResponseWriter, r *http.Request) {
	var req cancelPlanRequest
	// Body không bắt buộc: gửi rỗng = huỷ không kèm lý do.
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil && !errors.Is(err, io.EOF) {
		writeError(w, r, domain.ValidationError("invalid JSON body"))
		return
	}
	detail, err := h.plans.Cancel(r.Context(), r.PathValue("id"), userIDFrom(r.Context()), req.Reason)
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, toPlanDetail(detail, h.files.urlsFor(r)))
}
