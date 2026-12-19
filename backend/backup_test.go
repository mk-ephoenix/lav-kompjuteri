package backend

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// answerBackupDialog makes the save dialog return path (and records the
// proposed name) for the rest of the test.
func answerBackupDialog(t *testing.T, path string, err error) *string {
	t.Helper()
	var proposed string
	old := chooseBackupFile
	chooseBackupFile = func(_ context.Context, fileName string) (string, error) {
		proposed = fileName
		return path, err
	}
	t.Cleanup(func() { chooseBackupFile = old })
	return &proposed
}

// answerRestoreDialog makes the open dialog return path for the rest of the
// test.
func answerRestoreDialog(t *testing.T, path string, err error) {
	t.Helper()
	old := chooseRestoreFile
	chooseRestoreFile = func(context.Context) (string, error) { return path, err }
	t.Cleanup(func() { chooseRestoreFile = old })
}

func addSupplier(t *testing.T, a *App, code, name string) {
	t.Helper()
	if _, err := a.CreateSupplier(database.Supplier{Code: code, Name: name}); err != nil {
		t.Fatalf("CreateSupplier(%s): %v", code, err)
	}
}

func supplierCodes(t *testing.T, a *App) []string {
	t.Helper()
	list, err := a.ListSuppliers()
	if err != nil {
		t.Fatalf("ListSuppliers: %v", err)
	}
	codes := make([]string, 0, len(list))
	for _, s := range list {
		codes = append(codes, s.Code)
	}
	slices.Sort(codes)
	return codes
}

// fileSupplierCodes opens a database file directly and lists its supplier
// codes.
func fileSupplierCodes(t *testing.T, path string) []string {
	t.Helper()
	db, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	rows, err := db.Query("SELECT code FROM suppliers ORDER BY code")
	if err != nil {
		t.Fatalf("reading %s: %v", path, err)
	}
	defer rows.Close()
	var codes []string
	for rows.Next() {
		var c string
		if err := rows.Scan(&c); err != nil {
			t.Fatal(err)
		}
		codes = append(codes, c)
	}
	if err := rows.Err(); err != nil {
		t.Fatal(err)
	}
	return codes
}

// makeBackup writes a backup of an app holding the given suppliers to
// dir/name and returns its path.
func makeBackup(t *testing.T, name string, codes ...string) string {
	t.Helper()
	src := newTestApp(t, nil)
	for _, c := range codes {
		addSupplier(t, src, c, "DOBAVLJAC "+c)
	}
	path := filepath.Join(t.TempDir(), name)
	answerBackupDialog(t, path, nil)
	if _, err := src.BackupDatabase(); err != nil {
		t.Fatalf("BackupDatabase: %v", err)
	}
	return path
}

// execFile runs statements on a database file directly.
func execFile(t *testing.T, path string, stmts ...string) {
	t.Helper()
	db, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	for _, s := range stmts {
		if _, err := db.Exec(s); err != nil {
			t.Fatalf("%s: %v", s, err)
		}
	}
}

func TestBackupDatabase(t *testing.T) {
	a := newTestApp(t, nil)
	addSupplier(t, a, "1", "PETROVIC")
	addSupplier(t, a, "2", "JOVANOVIC")
	dir := t.TempDir()

	t.Run("writes a copy with the same rows", func(t *testing.T) {
		proposed := answerBackupDialog(t, filepath.Join(dir, "kopija"), nil)
		got, err := a.BackupDatabase()
		if err != nil || got != "kopija.db" {
			t.Fatalf("BackupDatabase() = %q, %v, want kopija.db", got, err)
		}
		if want := "LavKompjuteri-" + time.Now().Format("2006-01-02") + ".db"; *proposed != want {
			t.Errorf("proposed name = %q, want %q", *proposed, want)
		}
		if codes := fileSupplierCodes(t, filepath.Join(dir, "kopija.db")); !slices.Equal(codes, []string{"1", "2"}) {
			t.Errorf("suppliers in backup = %v, want [1 2]", codes)
		}
	})

	t.Run("replaces an existing file", func(t *testing.T) {
		path := filepath.Join(dir, "stara.db")
		if err := os.WriteFile(path, []byte("old contents"), 0o600); err != nil {
			t.Fatal(err)
		}
		answerBackupDialog(t, path, nil)
		if got, err := a.BackupDatabase(); err != nil || got != "stara.db" {
			t.Fatalf("BackupDatabase() = %q, %v", got, err)
		}
		if codes := fileSupplierCodes(t, path); !slices.Equal(codes, []string{"1", "2"}) {
			t.Errorf("suppliers in backup = %v, want [1 2]", codes)
		}
		entries, _ := os.ReadDir(dir)
		for _, e := range entries {
			if strings.HasSuffix(e.Name(), ".tmp") {
				t.Errorf("temp file %s left behind", e.Name())
			}
		}
	})

	t.Run("cancelled", func(t *testing.T) {
		answerBackupDialog(t, "", nil)
		if got, err := a.BackupDatabase(); got != "" || err != nil {
			t.Errorf("BackupDatabase() = %q, %v, want \"\", nil", got, err)
		}
	})

	t.Run("dialog fails", func(t *testing.T) {
		answerBackupDialog(t, "", errors.New("no window"))
		if _, err := a.BackupDatabase(); err == nil || err.Error() != backupFailed {
			t.Errorf("err = %v, want %q", err, backupFailed)
		}
	})

	t.Run("folder missing", func(t *testing.T) {
		answerBackupDialog(t, filepath.Join(dir, "nema", "kopija.db"), nil)
		if _, err := a.BackupDatabase(); err == nil || err.Error() != backupFailed {
			t.Errorf("err = %v, want %q", err, backupFailed)
		}
	})

	t.Run("database unavailable", func(t *testing.T) {
		b := newTestApp(t, errors.New("boom"))
		answerBackupDialog(t, filepath.Join(dir, "x.db"), nil)
		if _, err := b.BackupDatabase(); err == nil || !strings.HasPrefix(err.Error(), "database unavailable") {
			t.Errorf("err = %v, want database unavailable", err)
		}
	})
}

// restoreFrom answers the open dialog with path and restores.
func restoreFrom(t *testing.T, a *App, path string) (RestoreResult, error) {
	t.Helper()
	answerRestoreDialog(t, path, nil)
	return a.RestoreDatabase()
}

// dbDir is the folder of the test app's database file.
func dbDir(t *testing.T, a *App) string {
	t.Helper()
	path, err := a.dbFilePath()
	if err != nil {
		t.Fatal(err)
	}
	return filepath.Dir(path)
}

// leftovers lists files in dir a restore must not leave behind, and the
// safety copies.
func leftovers(t *testing.T, dir string) (temp, safety []string) {
	t.Helper()
	entries, err := os.ReadDir(dir)
	if err != nil {
		t.Fatal(err)
	}
	for _, e := range entries {
		switch {
		case strings.HasPrefix(e.Name(), "app-restore-"):
			temp = append(temp, e.Name())
		case strings.HasPrefix(e.Name(), database.SafetyCopyPrefix):
			safety = append(safety, e.Name())
		}
	}
	return temp, safety
}

func TestRestoreDatabase(t *testing.T) {
	a := newTestApp(t, nil)
	addSupplier(t, a, "1", "PETROVIC")
	addSupplier(t, a, "9", "SAMO U TRENUTNOJ")
	backup := makeBackup(t, "kopija.db", "1", "5")
	dir := dbDir(t, a)

	got, err := restoreFrom(t, a, backup)
	if err != nil || got.FileName != "kopija.db" {
		t.Fatalf("RestoreDatabase() = %+v, %v, want kopija.db", got, err)
	}
	if filepath.Dir(got.SafetyCopy) != dir || !strings.HasPrefix(filepath.Base(got.SafetyCopy), database.SafetyCopyPrefix) {
		t.Errorf("SafetyCopy = %q, want %s… in %s", got.SafetyCopy, database.SafetyCopyPrefix, dir)
	}
	if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"1", "5"}) {
		t.Errorf("suppliers after restore = %v, want [1 5]", codes)
	}
	// The app keeps working on the restored database.
	addSupplier(t, a, "6", "NOVI")
	if st := a.Status(); !st.OK || st.Database.SchemaVersion != database.SchemaVersion() {
		t.Errorf("Status() = %+v", st)
	}
	if codes := fileSupplierCodes(t, got.SafetyCopy); !slices.Equal(codes, []string{"1", "9"}) {
		t.Errorf("suppliers in the safety copy = %v, want [1 9]", codes)
	}
	// The chosen file is unchanged.
	if codes := fileSupplierCodes(t, backup); !slices.Equal(codes, []string{"1", "5"}) {
		t.Errorf("suppliers in the backup = %v, want [1 5]", codes)
	}

	// A second restore (in the same second) keeps the first safety copy.
	second, err := restoreFrom(t, a, makeBackup(t, "druga.db", "7"))
	if err != nil {
		t.Fatalf("second restore: %v", err)
	}
	if second.SafetyCopy == got.SafetyCopy {
		t.Errorf("second safety copy %q overwrote the first", second.SafetyCopy)
	}
	if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"7"}) {
		t.Errorf("suppliers after second restore = %v, want [7]", codes)
	}
	if codes := fileSupplierCodes(t, got.SafetyCopy); !slices.Equal(codes, []string{"1", "9"}) {
		t.Errorf("first safety copy = %v, want [1 9]", codes)
	}
	if codes := fileSupplierCodes(t, second.SafetyCopy); !slices.Equal(codes, []string{"1", "5", "6"}) {
		t.Errorf("second safety copy = %v, want [1 5 6]", codes)
	}
	temp, safety := leftovers(t, dir)
	if len(temp) > 0 {
		t.Errorf("temp files left behind: %v", temp)
	}
	if len(safety) != 2 {
		t.Errorf("safety copies = %v, want 2", safety)
	}
}

// A copy of a live database (its WAL not yet checkpointed) restores
// completely: the -wal next to the chosen file is taken along.
func TestRestoreDatabaseTakesWALAlong(t *testing.T) {
	src := newTestApp(t, nil)
	addSupplier(t, src, "3", "IZ WAL-A")
	srcPath, _ := src.dbFilePath()
	// Copy app.db and app.db-wal while the source is open, as a user copying
	// the folder would.
	dir := t.TempDir()
	live := filepath.Join(dir, "ziva.db")
	for _, s := range []string{"", "-wal"} {
		data, err := os.ReadFile(srcPath + s)
		if err != nil {
			t.Fatalf("reading %s: %v", srcPath+s, err)
		}
		if s == "-wal" && len(data) == 0 {
			t.Fatal("source WAL is empty; the test needs data in it")
		}
		if err := os.WriteFile(live+s, data, 0o600); err != nil {
			t.Fatal(err)
		}
	}
	walBefore, _ := os.ReadFile(live + "-wal")

	a := newTestApp(t, nil)
	if _, err := restoreFrom(t, a, live); err != nil {
		t.Fatalf("RestoreDatabase: %v", err)
	}
	if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"3"}) {
		t.Errorf("suppliers = %v, want [3]", codes)
	}
	if walAfter, _ := os.ReadFile(live + "-wal"); string(walAfter) != string(walBefore) {
		t.Error("the chosen file's WAL was changed")
	}
}

func TestRestoreDatabaseOlderSchema(t *testing.T) {
	// A backup from an app version that only had settings and suppliers.
	old := filepath.Join(t.TempDir(), "stara.db")
	execFile(t, old,
		`CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL,
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))) STRICT`,
		`CREATE TABLE suppliers (
			id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
			address TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '',
			registration_number TEXT NOT NULL DEFAULT '', decision_number TEXT NOT NULL DEFAULT '',
			bank_account TEXT NOT NULL DEFAULT '', tax_id TEXT NOT NULL DEFAULT '', farm_id TEXT NOT NULL DEFAULT '',
			collection_point INTEGER NOT NULL DEFAULT 0,
			created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
			updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))) STRICT`,
		`INSERT INTO suppliers (code, name) VALUES ('42', 'STARI')`,
		`PRAGMA user_version = 2`,
	)

	a := newTestApp(t, nil)
	if _, err := restoreFrom(t, a, old); err != nil {
		t.Fatalf("RestoreDatabase: %v", err)
	}
	if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"42"}) {
		t.Errorf("suppliers = %v, want [42]", codes)
	}
	if st := a.Status(); !st.OK || st.Database.SchemaVersion != database.SchemaVersion() {
		t.Errorf("Status() = %+v, want schema %d", st, database.SchemaVersion())
	}
	if _, err := a.ListFruits(); err != nil {
		t.Errorf("ListFruits after migrating: %v", err)
	}
}

// Restoring is how the user gets out of a database that can't be used.
func TestRestoreDatabaseWhenUnavailable(t *testing.T) {
	garbage := []byte(strings.Repeat("ovo nije baza\n", 400))
	backup := makeBackup(t, "kopija.db", "5")

	t.Run("file is not a database", func(t *testing.T) {
		path := filepath.Join(t.TempDir(), database.FileName)
		if err := os.WriteFile(path, garbage, 0o600); err != nil {
			t.Fatal(err)
		}
		a := newTestAppAt(t, path, nil)
		if st := a.Status(); st.OK {
			t.Fatal("Status().OK = true for a garbage file, want false")
		}
		got, err := restoreFrom(t, a, backup)
		if err != nil {
			t.Fatalf("RestoreDatabase: %v", err)
		}
		if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"5"}) {
			t.Errorf("suppliers = %v, want [5]", codes)
		}
		// The unusable file is kept byte for byte.
		if data, _ := os.ReadFile(got.SafetyCopy); string(data) != string(garbage) {
			t.Errorf("safety copy %q differs from the replaced file", got.SafetyCopy)
		}
	})

	t.Run("no database file", func(t *testing.T) {
		a := newTestApp(t, errors.New("disk full"))
		got, err := restoreFrom(t, a, backup)
		if err != nil || got.SafetyCopy != "" {
			t.Fatalf("RestoreDatabase() = %+v, %v, want no safety copy", got, err)
		}
		if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"5"}) {
			t.Errorf("suppliers = %v, want [5]", codes)
		}
	})

	t.Run("damaged but open", func(t *testing.T) {
		// Opens (only the header is read) but VACUUM INTO would fail.
		path := filepath.Join(t.TempDir(), database.FileName)
		damaged := corrupt(t, makeBackup(t, "x.db", "1", "2"))
		if err := os.WriteFile(path, damaged, 0o600); err != nil {
			t.Fatal(err)
		}
		a := newTestAppAt(t, path, nil)
		if _, err := a.ListSuppliers(); err == nil {
			t.Log("ListSuppliers on the damaged file worked; the restore is still tested")
		}
		got, err := restoreFrom(t, a, backup)
		if err != nil {
			t.Fatalf("RestoreDatabase: %v", err)
		}
		if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"5"}) {
			t.Errorf("suppliers = %v, want [5]", codes)
		}
		if data, _ := os.ReadFile(got.SafetyCopy); string(data) != string(damaged) {
			t.Errorf("safety copy %q differs from the replaced file", got.SafetyCopy)
		}
	})
}

// corrupt returns the bytes of the database file at path with every page
// after the first (the schema) overwritten.
func corrupt(t *testing.T, path string) []byte {
	t.Helper()
	data, err := os.ReadFile(path)
	if err != nil {
		t.Fatal(err)
	}
	const pageSize = 4096
	for i := pageSize; i < len(data); i++ {
		data[i] = 0xA5
	}
	return data
}

func TestRestoreDatabaseRejects(t *testing.T) {
	dir := t.TempDir()
	write := func(name string, data []byte) string {
		path := filepath.Join(dir, name)
		if err := os.WriteFile(path, data, 0o600); err != nil {
			t.Fatal(err)
		}
		return path
	}

	noTables := filepath.Join(dir, "prazna.db")
	execFile(t, noTables, "CREATE TABLE other (x INTEGER)", "PRAGMA user_version = 3")

	noVersion := filepath.Join(dir, "bez-verzije.db")
	execFile(t, noVersion,
		"CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
		"CREATE TABLE suppliers (id INTEGER PRIMARY KEY, code TEXT)")

	newer := makeBackup(t, "novija.db", "3")
	execFile(t, newer, fmt.Sprintf("PRAGMA user_version = %d", database.SchemaVersion()+1))

	broken := write("ostecena.db", corrupt(t, makeBackup(t, "ostecena.db", "3")))

	tests := []struct {
		name string
		path string
		want string
	}{
		{"not SQLite", write("tekst.db", []byte(strings.Repeat("ovo nije baza\n", 200))), restoreNotBackup},
		{"empty file", write("nula.db", nil), restoreNotBackup},
		{"SQLite without the tables", noTables, restoreNotBackup},
		{"schema version 0", noVersion, restoreNotBackup},
		{"damaged", broken, restoreNotBackup},
		{"newer schema", newer, restoreTooNew},
		{"missing file", filepath.Join(dir, "nema.db"), restoreFailed},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			a := newTestApp(t, nil)
			addSupplier(t, a, "1", "PETROVIC")
			before, _ := os.ReadFile(tt.path)

			got, err := restoreFrom(t, a, tt.path)
			if err == nil || err.Error() != tt.want {
				t.Fatalf("err = %v, want %q", err, tt.want)
			}
			if got != (RestoreResult{}) {
				t.Errorf("result = %+v, want zero", got)
			}
			if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"1"}) {
				t.Errorf("suppliers = %v, want [1] (unchanged)", codes)
			}
			addSupplier(t, a, "2", "JOVANOVIC") // still usable
			after, _ := os.ReadFile(tt.path)
			if string(before) != string(after) {
				t.Error("the chosen file was changed")
			}
			for _, s := range []string{"-wal", "-shm", "-journal"} {
				if _, err := os.Stat(tt.path + s); err == nil {
					t.Errorf("%s created next to the chosen file", filepath.Base(tt.path+s))
				}
			}
			temp, safety := leftovers(t, dbDir(t, a))
			if len(temp) > 0 || len(safety) > 0 {
				t.Errorf("left in the database folder: %v %v", temp, safety)
			}
		})
	}
}

func TestRestoreDatabaseCancelAndErrors(t *testing.T) {
	a := newTestApp(t, nil)
	addSupplier(t, a, "1", "PETROVIC")

	answerRestoreDialog(t, "", nil)
	if got, err := a.RestoreDatabase(); got != (RestoreResult{}) || err != nil {
		t.Errorf("cancelled: RestoreDatabase() = %+v, %v, want zero, nil", got, err)
	}
	answerRestoreDialog(t, "", errors.New("no window"))
	if _, err := a.RestoreDatabase(); err == nil || err.Error() != restoreFailed {
		t.Errorf("dialog fails: err = %v, want %q", err, restoreFailed)
	}
	// Picking the app's own database file.
	own, _ := a.dbFilePath()
	if _, err := restoreFrom(t, a, own); err == nil || err.Error() != restoreNotBackup {
		t.Errorf("own database: err = %v, want %q", err, restoreNotBackup)
	}
	if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"1"}) {
		t.Errorf("suppliers = %v, want [1]", codes)
	}

	// After Shutdown nothing is reopened.
	backup := makeBackup(t, "k.db", "5")
	Shutdown(a, context.Background())
	if _, err := restoreFrom(t, a, backup); err == nil || err.Error() != restoreFailed {
		t.Errorf("after shutdown: err = %v, want %q", err, restoreFailed)
	}
	if _, _, err := a.database(); err == nil {
		t.Error("database available after shutdown")
	}
}

// Bindings called while a restore swaps the file wait for it and then use the
// restored database; they never see it unavailable.
func TestRestoreDatabaseConcurrentReads(t *testing.T) {
	a := newTestApp(t, nil)
	addSupplier(t, a, "1", "PETROVIC")
	backup := makeBackup(t, "kopija.db", "5")

	stop := make(chan struct{})
	result := make(chan error, 1)
	go func() {
		for {
			select {
			case <-stop:
				result <- nil
				return
			default:
			}
			// A call that got the old pool just before the swap may find it
			// closed; anything else is a bug.
			if _, err := a.ListSuppliers(); err != nil && !strings.Contains(err.Error(), "database is closed") {
				result <- err
				return
			}
		}
	}()
	_, err := restoreFrom(t, a, backup)
	close(stop)
	if readErr := <-result; readErr != nil {
		t.Errorf("ListSuppliers during restore: %v", readErr)
	}
	if err != nil {
		t.Fatalf("RestoreDatabase: %v", err)
	}
	if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"5"}) {
		t.Errorf("suppliers = %v, want [5]", codes)
	}
}

// A backup that passes the checks but can't be opened (here its migrations
// fail) is undone: the previous database is put back and keeps working.
func TestRestoreDatabasePutsPreviousBack(t *testing.T) {
	bad := filepath.Join(t.TempDir(), "losa.db")
	execFile(t, bad,
		"CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
		"CREATE TABLE suppliers (id INTEGER PRIMARY KEY, code TEXT)",
		"CREATE TABLE packaging (id INTEGER PRIMARY KEY)", // migration 3 can't create it
		"PRAGMA user_version = 2")

	a := newTestApp(t, nil)
	addSupplier(t, a, "1", "PETROVIC")
	if _, err := restoreFrom(t, a, bad); err == nil || err.Error() != restoreFailed {
		t.Fatalf("err = %v, want %q", err, restoreFailed)
	}
	if codes := supplierCodes(t, a); !slices.Equal(codes, []string{"1"}) {
		t.Errorf("suppliers = %v, want [1]", codes)
	}
	addSupplier(t, a, "2", "JOVANOVIC")
	if st := a.Status(); !st.OK {
		t.Errorf("Status() = %+v", st)
	}
	temp, safety := leftovers(t, dbDir(t, a))
	if len(temp) > 0 {
		t.Errorf("temp files left behind: %v", temp)
	}
	if len(safety) != 1 {
		t.Errorf("safety copies = %v, want 1 (kept after the failed restore)", safety)
	}
}
