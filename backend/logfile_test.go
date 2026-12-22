package backend

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestOpenLogFileAppendsAndRotates(t *testing.T) {
	path := filepath.Join(t.TempDir(), "sub", LogFileName)

	write := func(text string) {
		t.Helper()
		f, err := openLogFile(path, 10)
		if err != nil {
			t.Fatalf("openLogFile: %v", err)
		}
		if _, err := f.WriteString(text); err != nil {
			t.Fatalf("write: %v", err)
		}
		if err := f.Close(); err != nil {
			t.Fatalf("close: %v", err)
		}
	}
	read := func(p string) string {
		t.Helper()
		b, err := os.ReadFile(p)
		if err != nil {
			t.Fatalf("read %s: %v", p, err)
		}
		return string(b)
	}

	write("abc\n")
	write("def\n")
	if got := read(path); got != "abc\ndef\n" {
		t.Fatalf("appended log = %q", got)
	}
	write("ghi\n") // 8 bytes < 10: still appended
	write("jkl\n") // 12 bytes >= 10: rotated first
	if got := read(path); got != "jkl\n" {
		t.Errorf("new log = %q, want only the last line", got)
	}
	if got := read(path + ".1"); !strings.HasPrefix(got, "abc\n") || !strings.HasSuffix(got, "ghi\n") {
		t.Errorf("rotated log = %q", got)
	}
}
