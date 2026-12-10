package domain

import "testing"

func TestDetectImageExt(t *testing.T) {
	for name, tc := range map[string]struct {
		head []byte
		want string
	}{
		"jpeg":  {[]byte{0xFF, 0xD8, 0xFF, 0xE0, 0, 0x10}, "jpg"},
		"png":   {[]byte("\x89PNG\r\n\x1a\n...."), "png"},
		"webp":  {[]byte("RIFF\x00\x00\x00\x00WEBPVP8 "), "webp"},
		"gif":   {[]byte("GIF89a......"), ""},
		"text":  {[]byte("hello world, not an image"), ""},
		"empty": {nil, ""},
	} {
		if got := DetectImageExt(tc.head); got != tc.want {
			t.Errorf("%s: want %q, got %q", name, tc.want, got)
		}
	}
}
