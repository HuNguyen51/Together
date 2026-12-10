package storage

import (
	"context"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestDisk(t *testing.T) {
	ctx := context.Background()
	d, err := NewDisk(t.TempDir())
	if err != nil {
		t.Fatal(err)
	}
	key := "plans/u1/a.jpg"
	if err := d.Save(ctx, key, strings.NewReader("data")); err != nil {
		t.Fatal(err)
	}
	if got, _ := os.ReadFile(filepath.Join(d.Root(), "plans", "u1", "a.jpg")); string(got) != "data" {
		t.Fatalf("saved %q", got)
	}
	if ok, _ := d.Exists(ctx, key); !ok {
		t.Error("saved file should exist")
	}
	if ok, _ := d.Exists(ctx, "plans/u1"); ok {
		t.Error("a directory is not a file")
	}
	for _, bad := range []string{"../x.jpg", "/etc/passwd", "plans/../../x", ""} {
		if err := d.Save(ctx, bad, strings.NewReader("x")); err == nil {
			t.Errorf("key %q should be rejected", bad)
		}
		if ok, _ := d.Exists(ctx, bad); ok {
			t.Errorf("key %q should not exist", bad)
		}
	}
	entries, _ := os.ReadDir(filepath.Join(d.Root(), "plans", "u1"))
	if len(entries) != 1 {
		t.Errorf("temp files left behind: %v", entries)
	}
}
