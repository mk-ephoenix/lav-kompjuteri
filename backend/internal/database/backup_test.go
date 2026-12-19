package database

import (
	"context"
	"database/sql"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"testing"
	"time"
)

// closedWALPair writes, in a new folder, a closed database file app.db whose
// newest row ("2") is only in its non-empty app.db-wal, by copying both files
// of an open database. It returns the path of app.db.
func closedWALPair(t *testing.T) string {
	t.Helper()
	ctx := context.Background()
	live, err := OpenPath(ctx, filepath.Join(t.TempDir(), FileName))
	if err != nil {
		t.Fatal(err)
	}
	defer live.Close()
	for _, v := range []string{"1", "2"} {
		if _, err := live.SetSetting(ctx, "k"+v, v); err != nil {
			t.Fatal(err)
		}
	}
	path := filepath.Join(t.TempDir(), FileName)
	for _, s := range []string{"", "-wal"} {
		data, err := os.ReadFile(live.Path() + s)
		if err != nil {
			t.Fatal(err)
		}
		if s == "-wal" && len(data) == 0 {
			t.Fatal("WAL is empty; the test needs data in it")
		}
		if err := os.WriteFile(path+s, data, 0o600); err != nil {
			t.Fatal(err)
		}
	}
	return path
}

// settingCount opens path and counts its settings.
func settingCount(t *testing.T, path string) int {
	t.Helper()
	db, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	var n int
	if err := db.QueryRow("SELECT count(*) FROM settings").Scan(&n); err != nil {
		t.Fatalf("counting settings in %s: %v", path, err)
	}
	return n
}

func readFile(t *testing.T, path string) string {
	t.Helper()
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	return string(data)
}

// A swap whose final rename fails leaves app.db and its WAL as they were.
func TestSwapInFailureKeepsWAL(t *testing.T) {
	path := closedWALPair(t)
	db, wal := readFile(t, path), readFile(t, path+"-wal")

	missing := filepath.Join(filepath.Dir(path), "app-restore-123.db") // rename fails
	if _, err := SwapIn(missing, path); err == nil {
		t.Fatal("SwapIn of a missing file: want error")
	}
	if readFile(t, path) != db || readFile(t, path+"-wal") != wal {
		t.Fatal("app.db or app.db-wal changed by a failed swap")
	}
	if n := settingCount(t, path); n != 2 {
		t.Errorf("settings = %d, want 2 (the row in the WAL too)", n)
	}
}

func TestSwapInUndoAndFinish(t *testing.T) {
	ctx := context.Background()
	for _, undo := range []bool{true, false} {
		path := closedWALPair(t)
		db, wal := readFile(t, path), readFile(t, path+"-wal")
		dir := filepath.Dir(path)

		staged := filepath.Join(dir, "app-restore-1.db")
		newDB, err := OpenPath(ctx, staged)
		if err != nil {
			t.Fatal(err)
		}
		if err := newDB.CloseWait(time.Second); err != nil {
			t.Fatal(err)
		}
		swap, err := SwapIn(staged, path)
		if err != nil {
			t.Fatalf("SwapIn: %v", err)
		}
		if n := settingCount(t, path); n != 0 {
			t.Errorf("settings after swap = %d, want 0", n)
		}
		if undo {
			if err := swap.Undo(); err != nil {
				t.Fatalf("Undo: %v", err)
			}
			if readFile(t, path) != db || readFile(t, path+"-wal") != wal {
				t.Error("Undo did not put app.db and its WAL back")
			}
		} else {
			swap.Finish()
		}
		entries, _ := os.ReadDir(dir)
		for _, e := range entries {
			if strings.HasPrefix(e.Name(), "app-restore-") {
				t.Errorf("undo=%v: %s left behind", undo, e.Name())
			}
		}
	}
}

func TestSafetyCopy(t *testing.T) {
	path := closedWALPair(t)
	now := time.Date(2026, 12, 19, 15, 30, 12, 0, time.Local)

	first, err := SafetyCopy(path, now)
	if err != nil {
		t.Fatal(err)
	}
	if want := filepath.Join(filepath.Dir(path), "app-pre-restore-2026-12-19-153012.db"); first != want {
		t.Errorf("first copy = %q, want %q", first, want)
	}
	if readFile(t, first+"-wal") != readFile(t, path+"-wal") {
		t.Error("the WAL was not copied along")
	}
	if n := settingCount(t, first); n != 2 {
		t.Errorf("settings in the copy = %d, want 2", n)
	}
	second, err := SafetyCopy(path, now)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.HasSuffix(second, "app-pre-restore-2026-12-19-153012-2.db") {
		t.Errorf("second copy = %q, want a -2 suffix", second)
	}

	none, err := SafetyCopy(filepath.Join(t.TempDir(), FileName), now)
	if none != "" || err != nil {
		t.Errorf("SafetyCopy of a missing file = %q, %v, want \"\", nil", none, err)
	}
}

func TestRetryBusy(t *testing.T) {
	busy := &os.LinkError{Op: "rename", Err: syscall.Errno(32)} // ERROR_SHARING_VIOLATION
	tests := []struct {
		name      string
		failTimes int
		err       error
		wantCalls int
		wantErr   bool
	}{
		{"succeeds at once", 0, nil, 1, false},
		{"busy twice, then succeeds", 2, busy, 3, false},
		{"busy every time", 99, busy, 5, true},
		{"other error is not retried", 99, os.ErrNotExist, 1, true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if runtime.GOOS != "windows" && tt.err == busy {
				t.Skip("sharing violations are Windows errors")
			}
			calls := 0
			err := retryBusy(func() error {
				calls++
				if calls <= tt.failTimes {
					return tt.err
				}
				return nil
			})
			if calls != tt.wantCalls || (err != nil) != tt.wantErr {
				t.Errorf("calls = %d, err = %v; want %d calls, error %v", calls, err, tt.wantCalls, tt.wantErr)
			}
		})
	}
}
