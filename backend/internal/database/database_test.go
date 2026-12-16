package database

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"testing"
)

func openTestDB(t *testing.T) *DB {
	t.Helper()
	// Nested dir checks that OpenPath creates missing parents.
	path := filepath.Join(t.TempDir(), "nested", "dir", FileName)
	db, err := OpenPath(context.Background(), path)
	if err != nil {
		t.Fatalf("OpenPath: %v", err)
	}
	t.Cleanup(func() { db.Close() })
	return db
}

func TestOpenPathCreatesFileAndAppliesPragmas(t *testing.T) {
	db := openTestDB(t)

	if _, err := os.Stat(db.Path()); err != nil {
		t.Fatalf("database file not created: %v", err)
	}
	info, err := db.Info(context.Background())
	if err != nil {
		t.Fatalf("Info: %v", err)
	}
	if info.JournalMode != "wal" {
		t.Errorf("journal_mode = %q, want wal", info.JournalMode)
	}
	if !info.ForeignKeys {
		t.Error("foreign_keys is off, want on")
	}
	if info.SchemaVersion != len(migrations) {
		t.Errorf("schema version = %d, want %d", info.SchemaVersion, len(migrations))
	}
	if info.SQLiteVersion == "" {
		t.Error("sqlite version is empty")
	}
}

func TestReopenKeepsDataAndSchemaVersion(t *testing.T) {
	ctx := context.Background()
	path := filepath.Join(t.TempDir(), FileName)

	db, err := OpenPath(ctx, path)
	if err != nil {
		t.Fatalf("first open: %v", err)
	}
	if _, err := db.SetSetting(ctx, "k", "v"); err != nil {
		t.Fatalf("SetSetting: %v", err)
	}
	db.Close()

	db, err = OpenPath(ctx, path)
	if err != nil {
		t.Fatalf("second open (migrations must be idempotent): %v", err)
	}
	defer db.Close()
	got, err := db.GetSetting(ctx, "k")
	if err != nil || got.Value != "v" {
		t.Fatalf("GetSetting after reopen = %+v, %v; want value v", got, err)
	}
}

func TestDefaultPath(t *testing.T) {
	tests := []struct {
		name    string
		appName string
		wantErr bool
	}{
		{"valid name", "LavKompjuteri", false},
		{"empty name", "", true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := DefaultPath(tt.appName)
			if (err != nil) != tt.wantErr {
				t.Fatalf("err = %v, wantErr %v", err, tt.wantErr)
			}
			if tt.wantErr {
				return
			}
			if filepath.Base(got) != FileName || filepath.Base(filepath.Dir(got)) != tt.appName {
				t.Errorf("DefaultPath = %q, want .../%s/%s", got, tt.appName, FileName)
			}
		})
	}
}

func TestSettingsCRUD(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	if list, err := db.ListSettings(ctx); err != nil || len(list) != 0 {
		t.Fatalf("ListSettings on empty db = %v, %v; want empty", list, err)
	}

	for _, key := range []string{"", "   "} {
		if _, err := db.SetSetting(ctx, key, "x"); err == nil {
			t.Errorf("SetSetting(%q): want error for blank key", key)
		}
	}
	if s, err := db.SetSetting(ctx, "  padded ", "x"); err != nil || s.Key != "padded" {
		t.Errorf("SetSetting trims key: got %+v, %v", s, err)
	}
	if err := db.DeleteSetting(ctx, "padded"); err != nil {
		t.Fatalf("DeleteSetting padded: %v", err)
	}

	if _, err := db.SetSetting(ctx, "theme", "dark"); err != nil {
		t.Fatalf("SetSetting insert: %v", err)
	}
	s, err := db.SetSetting(ctx, "theme", "light")
	if err != nil {
		t.Fatalf("SetSetting update: %v", err)
	}
	if s.Value != "light" || s.UpdatedAt == "" {
		t.Errorf("SetSetting returned %+v", s)
	}

	got, err := db.GetSetting(ctx, "theme")
	if err != nil || got.Value != "light" {
		t.Fatalf("GetSetting = %+v, %v; want light", got, err)
	}

	if _, err := db.GetSetting(ctx, "missing"); !errors.Is(err, ErrNotFound) {
		t.Errorf("GetSetting missing: err = %v, want ErrNotFound", err)
	}

	if err := db.DeleteSetting(ctx, "theme"); err != nil {
		t.Fatalf("DeleteSetting: %v", err)
	}
	if err := db.DeleteSetting(ctx, "theme"); !errors.Is(err, ErrNotFound) {
		t.Errorf("DeleteSetting twice: err = %v, want ErrNotFound", err)
	}
}
