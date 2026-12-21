// Package http là adapter HTTP: đọc JSON/query, gọi use case, ghi JSON theo docs/03-api.md.
package http

import (
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"

	"together/internal/domain"
)

// statusOf đổi mã lỗi nghiệp vụ thành HTTP status (docs/03 §1 Mã lỗi).
var statusOf = map[domain.ErrorCode]int{
	domain.CodeValidation:           http.StatusBadRequest,
	domain.CodeUnauthorized:         http.StatusUnauthorized,
	domain.CodeForbidden:            http.StatusForbidden,
	domain.CodeNotFound:             http.StatusNotFound,
	domain.CodeUsernameTaken:        http.StatusConflict,
	domain.CodeAlreadyRequested:     http.StatusConflict,
	domain.CodePlanFull:             http.StatusConflict,
	domain.CodePlanClosed:           http.StatusConflict,
	domain.CodeCannotJoinOwnPlan:    http.StatusConflict,
	domain.CodeRequestNotPending:    http.StatusConflict,
	domain.CodeFileTooLarge:         http.StatusRequestEntityTooLarge,
	domain.CodeCapacityBelowMembers: http.StatusConflict,
}

type errorBody struct {
	Error errorDetail `json:"error"`
}

type errorDetail struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

// writeError luôn trả dạng { "error": { "code", "message" } }. Lỗi không phải lỗi nghiệp vụ → 500, ghi log.
func writeError(w http.ResponseWriter, r *http.Request, err error) {
	var de *domain.Error
	if errors.As(err, &de) {
		status, ok := statusOf[de.Code]
		if !ok {
			status = http.StatusBadRequest
		}
		writeJSON(w, status, errorBody{errorDetail{string(de.Code), de.Message}})
		return
	}
	slog.ErrorContext(r.Context(), "internal error", "method", r.Method, "path", r.URL.Path, "err", err)
	writeJSON(w, http.StatusInternalServerError, errorBody{errorDetail{"INTERNAL_ERROR", "Something went wrong"}})
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(body)
}

// decodeJSON đọc body JSON (tối đa 1 MB). Body hỏng → VALIDATION_ERROR.
func decodeJSON(w http.ResponseWriter, r *http.Request, dst any) error {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	if err := json.NewDecoder(r.Body).Decode(dst); err != nil {
		return domain.ValidationError("invalid JSON body")
	}
	return nil
}
