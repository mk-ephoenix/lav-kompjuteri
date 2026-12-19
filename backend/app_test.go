package backend

import (
	"context"
	"errors"
	"path/filepath"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

func newTestApp(t *testing.T, openErr error) *App {
	t.Helper()
	return newTestAppAt(t, filepath.Join(t.TempDir(), database.FileName), openErr)
}

// newTestAppAt starts an App on the database file path; openErr != nil makes
// opening fail as if the file were unusable.
func newTestAppAt(t *testing.T, path string, openErr error) *App {
	t.Helper()
	a := NewApp()
	a.seed = nil // tests start with an empty database, also under -tags dev
	a.openDB = func(ctx context.Context) (*database.DB, error) {
		if openErr != nil {
			return nil, openErr
		}
		return database.OpenPath(ctx, path)
	}
	a.dbFilePath = func() (string, error) { return path, nil }
	Startup(a, context.Background())
	t.Cleanup(func() { Shutdown(a, context.Background()) })
	return a
}

func TestStatus(t *testing.T) {
	tests := []struct {
		name    string
		openErr error
		wantOK  bool
	}{
		{"database opens", nil, true},
		{"database fails", errors.New("disk full"), false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got := newTestApp(t, tt.openErr).Status()
			if got.OK != tt.wantOK {
				t.Fatalf("Status().OK = %v, want %v (error %q)", got.OK, tt.wantOK, got.Error)
			}
			if tt.wantOK && (got.Database == nil || got.Database.JournalMode != "wal" || !got.Database.ForeignKeys) {
				t.Errorf("Status().Database = %+v, want WAL + foreign keys", got.Database)
			}
			if !tt.wantOK && got.Error == "" {
				t.Error("Status().Error is empty, want reason")
			}
		})
	}
}

func TestSettingsBindings(t *testing.T) {
	a := newTestApp(t, nil)

	if _, err := a.SetSetting("lang", "sr"); err != nil {
		t.Fatalf("SetSetting: %v", err)
	}
	list, err := a.ListSettings()
	if err != nil || len(list) != 1 || list[0].Value != "sr" {
		t.Fatalf("ListSettings = %+v, %v", list, err)
	}
	if err := a.DeleteSetting("lang"); err != nil {
		t.Fatalf("DeleteSetting: %v", err)
	}
	if _, err := a.GetSetting("lang"); !errors.Is(err, database.ErrNotFound) {
		t.Errorf("GetSetting after delete: err = %v, want ErrNotFound", err)
	}
}

func TestMethodsFailWhenDatabaseUnavailable(t *testing.T) {
	a := newTestApp(t, errors.New("boom"))
	if _, err := a.ListSettings(); err == nil {
		t.Error("ListSettings: want error when database failed to open")
	}
}

func TestVersion(t *testing.T) {
	a := NewApp()
	if got := a.Version(); got != "dev" {
		t.Fatalf("Version() without SetVersion = %q, want dev", got)
	}
	SetVersion(a, "1.2.3")
	if got := a.Version(); got != "1.2.3" {
		t.Fatalf("Version() = %q, want 1.2.3", got)
	}
}
