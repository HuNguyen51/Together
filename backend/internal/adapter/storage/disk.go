// Package storage hiện thực usecase.FileStorage.
// Disk lưu ảnh trên ổ đĩa (thư mục UPLOAD_DIR, trong Docker là volume "uploads").
// Muốn chuyển sang S3/R2: viết thêm một kiểu có cùng các method, đổi một dòng trong main.go.
package storage

import (
	"context"
	"errors"
	"io"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
)

type Disk struct{ root string }

func NewDisk(root string) (*Disk, error) {
	if err := os.MkdirAll(root, 0o755); err != nil {
		return nil, err
	}
	return &Disk{root: root}, nil
}

// Root là thư mục gốc, lớp HTTP phục vụ file tĩnh từ đây (GET /uploads/...).
func (d *Disk) Root() string { return d.root }

// path đổi key thành đường dẫn thật, chặn key thoát ra ngoài thư mục gốc (../).
func (d *Disk) path(key string) (string, error) {
	if key == "" || strings.HasPrefix(key, "/") || !fs.ValidPath(key) {
		return "", errors.New("storage: invalid key " + key)
	}
	return filepath.Join(d.root, filepath.FromSlash(key)), nil
}

// Save ghi ra file tạm cùng thư mục rồi đổi tên, nên không bao giờ có file ghi dở mang đúng tên key.
func (d *Disk) Save(_ context.Context, key string, r io.Reader) error {
	dst, err := d.path(key)
	if err != nil {
		return err
	}
	if err := os.MkdirAll(filepath.Dir(dst), 0o755); err != nil {
		return err
	}
	tmp, err := os.CreateTemp(filepath.Dir(dst), ".upload-*")
	if err != nil {
		return err
	}
	defer os.Remove(tmp.Name()) // không còn tác dụng sau khi Rename thành công
	if _, err := io.Copy(tmp, r); err != nil {
		tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}
	if err := os.Chmod(tmp.Name(), 0o644); err != nil {
		return err
	}
	return os.Rename(tmp.Name(), dst)
}

func (d *Disk) Exists(_ context.Context, key string) (bool, error) {
	p, err := d.path(key)
	if err != nil {
		return false, nil
	}
	info, err := os.Stat(p)
	if errors.Is(err, fs.ErrNotExist) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	return info.Mode().IsRegular(), nil
}
