package http

import (
	"net/http"

	"together/internal/usecase"
)

type authHandler struct{ auth *usecase.AuthService }

// POST /api/auth/register → 201 { token, user }
func (h *authHandler) register(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, r, err)
		return
	}
	res, err := h.auth.Register(r.Context(), usecase.RegisterInput{
		Username: req.Username, Password: req.Password, DisplayName: req.DisplayName,
	})
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusCreated, authResponse{Token: res.Token, User: toUser(res.User)})
}

// POST /api/auth/login → 200 { token, user }; sai → 401
func (h *authHandler) login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, r, err)
		return
	}
	res, err := h.auth.Login(r.Context(), usecase.LoginInput{Username: req.Username, Password: req.Password})
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, authResponse{Token: res.Token, User: toUser(res.User)})
}

// GET /api/me 🔒 → user hiện tại. App dùng để kiểm tra token còn dùng được.
func (h *authHandler) me(w http.ResponseWriter, r *http.Request) {
	user, err := h.auth.Me(r.Context(), userIDFrom(r.Context()))
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, toUser(user))
}
