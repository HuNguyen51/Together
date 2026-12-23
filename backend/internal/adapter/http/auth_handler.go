package http

import (
	"net/http"

	"together/internal/usecase"
)

type authHandler struct {
	auth     *usecase.AuthService
	profiles *usecase.ProfileService
	files    Files
}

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
	writeJSON(w, http.StatusCreated, authResponse{Token: res.Token, User: toUser(res.User, h.files.urlsFor(r))})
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
	writeJSON(w, http.StatusOK, authResponse{Token: res.Token, User: toUser(res.User, h.files.urlsFor(r))})
}

// GET /api/me 🔒 → user hiện tại. App dùng để kiểm tra token còn dùng được.
func (h *authHandler) me(w http.ResponseWriter, r *http.Request) {
	user, err := h.auth.Me(r.Context(), userIDFrom(r.Context()))
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, toUser(user, h.files.urlsFor(r)))
}

// PATCH /api/me 🔒 { displayName?, bio?, avatarKey? } → 200 user sau khi sửa
func (h *authHandler) updateMe(w http.ResponseWriter, r *http.Request) {
	var req updateProfileRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, r, err)
		return
	}
	user, err := h.profiles.Update(r.Context(), userIDFrom(r.Context()), usecase.UpdateProfileInput{
		DisplayName: req.DisplayName, Bio: req.Bio, AvatarKey: req.AvatarKey,
	})
	if err != nil {
		writeError(w, r, err)
		return
	}
	writeJSON(w, http.StatusOK, toUser(user, h.files.urlsFor(r)))
}
