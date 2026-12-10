package usecase

import (
	"bytes"
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"together/internal/domain"
)

const (
	hostID  = "a0000000-0000-4000-8000-000000000001"
	otherID = "a0000000-0000-4000-8000-000000000002"
)

var testNow = time.Date(2026, 12, 8, 0, 0, 0, 0, time.UTC)

var jpegBytes = append([]byte{0xFF, 0xD8, 0xFF, 0xE0}, bytes.Repeat([]byte{1}, 100)...)

func TestUploadImage(t *testing.T) {
	storage := newFakeStorage()
	svc := NewImageService(storage)

	key, err := svc.Upload(context.Background(), hostID, bytes.NewReader(jpegBytes))
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasPrefix(key, "plans/"+hostID+"/") || !strings.HasSuffix(key, ".jpg") || !imageKeyOwnedBy(key, hostID) {
		t.Fatalf("unexpected key %q", key)
	}
	if !bytes.Equal(storage.files[key], jpegBytes) {
		t.Error("saved bytes differ from upload")
	}

	for name, tc := range map[string]struct {
		data []byte
		code domain.ErrorCode
	}{
		"empty":     {nil, domain.CodeValidation},
		"not image": {[]byte("<html>hello</html>"), domain.CodeValidation},
		"too large": {append([]byte{0xFF, 0xD8, 0xFF}, make([]byte, domain.MaxImageBytes)...), domain.CodeFileTooLarge},
	} {
		_, err := svc.Upload(context.Background(), hostID, bytes.NewReader(tc.data))
		var de *domain.Error
		if !errors.As(err, &de) || de.Code != tc.code {
			t.Errorf("%s: want %s, got %v", name, tc.code, err)
		}
	}
}

func TestCreatePlan_Images(t *testing.T) {
	repo := &fakePlans{}
	storage := newFakeStorage()
	svc := NewPlanService(repo, storage, func() time.Time { return testNow })
	images := NewImageService(storage)

	upload := func(user string) string {
		key, err := images.Upload(context.Background(), user, bytes.NewReader(jpegBytes))
		if err != nil {
			t.Fatal(err)
		}
		return key
	}
	mine1, mine2, theirs := upload(hostID), upload(hostID), upload(otherID)

	in := validScheduled(testNow)
	in.ImageKeys = []string{mine2, mine1}
	view, err := svc.Create(context.Background(), hostID, in)
	if err != nil {
		t.Fatal(err)
	}
	if view.ThumbnailKey == nil || *view.ThumbnailKey != mine2 {
		t.Errorf("first key must be the thumbnail, got %v", view.ThumbnailKey)
	}
	detail, err := svc.Get(context.Background(), view.ID, hostID)
	if err != nil {
		t.Fatal(err)
	}
	if len(detail.Images) != 2 || detail.Images[0].FileKey != mine2 || detail.Images[1].Position != 1 {
		t.Errorf("images not saved in order: %+v", detail.Images)
	}

	// Không có ảnh vẫn hợp lệ.
	if _, err := svc.Create(context.Background(), hostID, validScheduled(testNow)); err != nil {
		t.Errorf("plan without images: %v", err)
	}

	eleven := make([]string, 11)
	for i := range eleven {
		eleven[i] = upload(hostID)
	}
	for name, keys := range map[string][]string{
		"11 images":      eleven,
		"duplicate":      {mine1, mine1},
		"other's image":  {theirs},
		"missing file":   {"plans/" + hostID + "/00000000-0000-4000-8000-000000000000.jpg"},
		"path traversal": {"../../etc/passwd"},
		"seed image":     {"seed/coffee-1.jpg"},
	} {
		in := validScheduled(testNow)
		in.ImageKeys = keys
		_, err := svc.Create(context.Background(), hostID, in)
		var de *domain.Error
		if !errors.As(err, &de) || de.Code != domain.CodeValidation {
			t.Errorf("%s: want VALIDATION_ERROR, got %v", name, err)
		}
	}
}
