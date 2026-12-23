package usecase

import (
	"context"
	"errors"
	"strings"
	"testing"

	"together/internal/domain"
)

func newProfile(t *testing.T) (*ProfileService, *fakeStorage) {
	t.Helper()
	users := newFakeUsers()
	users.byName["an"] = &domain.User{ID: hostID, Username: "an", DisplayName: "An", Bio: ptr("cũ"), AvatarURL: ptr("https://example.com/a.jpg")}
	storage := newFakeStorage()
	return NewProfileService(users, storage), storage
}

func TestUpdateProfile_OnlyChangesSentFields(t *testing.T) {
	svc, _ := newProfile(t)
	u, err := svc.Update(context.Background(), hostID, UpdateProfileInput{DisplayName: ptr("  An Nguyễn ")})
	if err != nil {
		t.Fatal(err)
	}
	if u.DisplayName != "An Nguyễn" || u.Bio == nil || *u.Bio != "cũ" || u.AvatarURL == nil {
		t.Errorf("got %+v", u)
	}
}

func TestUpdateProfile_EmptyClearsBioAndAvatar(t *testing.T) {
	svc, _ := newProfile(t)
	u, err := svc.Update(context.Background(), hostID, UpdateProfileInput{Bio: ptr("   "), AvatarKey: ptr("")})
	if err != nil {
		t.Fatal(err)
	}
	if u.Bio != nil || u.AvatarURL != nil || u.DisplayName != "An" {
		t.Errorf("got %+v", u)
	}
}

func TestUpdateProfile_Avatar(t *testing.T) {
	svc, storage := newProfile(t)
	ctx := context.Background()
	const file = "b0000000-0000-4000-8000-000000000001.jpg"
	mine, others := "plans/"+hostID+"/"+file, "plans/"+otherID+"/"+file
	storage.files[mine], storage.files[others] = jpegBytes, jpegBytes

	u, err := svc.Update(ctx, hostID, UpdateProfileInput{AvatarKey: &mine})
	if err != nil || u.AvatarURL == nil || *u.AvatarURL != mine {
		t.Fatalf("own image: %+v, %v", u, err)
	}
	for name, key := range map[string]string{
		"someone else's image": others,
		"file does not exist":  "plans/" + hostID + "/b0000000-0000-4000-8000-000000000002.jpg",
		"arbitrary url":        "https://example.com/x.jpg",
	} {
		if _, err := svc.Update(ctx, hostID, UpdateProfileInput{AvatarKey: &key}); !isValidation(err) {
			t.Errorf("%s: want VALIDATION_ERROR, got %v", name, err)
		}
	}
}

func TestUpdateProfile_Validation(t *testing.T) {
	svc, _ := newProfile(t)
	ctx := context.Background()
	for name, in := range map[string]UpdateProfileInput{
		"blank name":    {DisplayName: ptr("  ")},
		"name too long": {DisplayName: ptr(strings.Repeat("ă", 51))},
		"bio too long":  {Bio: ptr(strings.Repeat("ă", 301))},
	} {
		if _, err := svc.Update(ctx, hostID, in); !isValidation(err) {
			t.Errorf("%s: want VALIDATION_ERROR, got %v", name, err)
		}
	}
	// Giới hạn tính theo ký tự, không theo byte.
	if _, err := svc.Update(ctx, hostID, UpdateProfileInput{DisplayName: ptr(strings.Repeat("ă", 50)), Bio: ptr(strings.Repeat("ă", 300))}); err != nil {
		t.Errorf("max length: %v", err)
	}
}

func TestUpdateProfile_DeletedUser(t *testing.T) {
	svc, _ := newProfile(t)
	if _, err := svc.Update(context.Background(), otherID, UpdateProfileInput{}); !errors.Is(err, domain.ErrUnauthorized) {
		t.Errorf("want UNAUTHORIZED, got %v", err)
	}
}

func isValidation(err error) bool {
	var de *domain.Error
	return errors.As(err, &de) && de.Code == domain.CodeValidation
}
