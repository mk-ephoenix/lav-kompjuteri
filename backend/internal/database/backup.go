package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"io"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"time"
)

// ErrNotBackup is returned by PrepareRestore for a file that is not a
// database of this app (not SQLite, damaged, or without its tables).
var ErrNotBackup = errors.New("not a backup of this app")

// ErrBackupTooNew is returned by PrepareRestore for a backup whose schema is
// newer than this app's migrations.
var ErrBackupTooNew = errors.New("backup made by a newer version of the app")

// SafetyCopyPrefix starts the name of the copy RestoreDatabase makes of the
// current database before replacing it.
const SafetyCopyPrefix = "app-pre-restore-"

// restoreTempPattern names the temporary files of a restore in the DB folder.
const restoreTempPattern = "app-restore-*.db"

// SchemaVersion is the schema version this app's migrations produce.
func SchemaVersion() int { return len(migrations) }

// BackupTo writes a consistent copy of the database to path with
// VACUUM INTO, which works in WAL mode and while other connections are open.
// The copy is written to a temporary file in the same folder and renamed
// over path, so an existing file at path is replaced only once the new copy
// is complete.
func (db *DB) BackupTo(ctx context.Context, path string) error {
	return vacuumInto(ctx, db.sql, path)
}

// vacuumInto writes a copy of sqlDB to path through a temporary file.
func vacuumInto(ctx context.Context, sqlDB *sql.DB, path string) error {
	tmp, err := reserveTempName(filepath.Dir(path), filepath.Base(path)+".*.tmp")
	if err != nil {
		return err
	}
	// VACUUM INTO refuses an existing file, so only the name is reserved.
	if _, err := sqlDB.ExecContext(ctx, "VACUUM INTO ?", tmp); err != nil {
		RemoveFiles(tmp)
		return fmt.Errorf("writing copy %s: %w", tmp, err)
	}
	if err := renameRetry(tmp, path); err != nil {
		RemoveFiles(tmp)
		return err
	}
	return nil
}

// CloseWait closes the connection pool and waits up to timeout until every
// connection is closed, including ones a running query still used when
// Close was called. Once it returns nil no handle to the file is open.
func (db *DB) CloseWait(timeout time.Duration) error {
	err := db.sql.Close()
	deadline := time.Now().Add(timeout)
	for db.sql.Stats().OpenConnections > 0 {
		if time.Now().After(deadline) {
			return fmt.Errorf("closing database: %d connections still open after %v", db.sql.Stats().OpenConnections, timeout)
		}
		time.Sleep(20 * time.Millisecond)
	}
	if err != nil {
		return fmt.Errorf("closing database: %w", err)
	}
	return nil
}

// PrepareRestore turns the backup file src into a self-contained database
// file in dir, ready for Swap, and returns its path. src is never opened:
// it is copied (with its -wal file if that holds data, so a copy of a live
// database is complete) and only the copy is checked. The copy must be a
// SQLite file that passes PRAGMA integrity_check, has the settings and
// suppliers tables and a schema version between 1 and SchemaVersion;
// otherwise the error wraps ErrNotBackup or ErrBackupTooNew. The result is a
// VACUUM INTO of the checked copy, so it has no -wal file of its own.
func PrepareRestore(ctx context.Context, src, dir string) (string, error) {
	tmp, err := CopyFile(src, dir, restoreTempPattern)
	if err != nil {
		return "", err
	}
	defer RemoveFiles(tmp)
	if info, err := os.Stat(src + "-wal"); err == nil && info.Size() > 0 {
		if err := copyTo(src+"-wal", tmp+"-wal"); err != nil {
			return "", err
		}
	}
	if info, err := os.Stat(tmp); err != nil {
		return "", fmt.Errorf("reading backup copy: %w", err)
	} else if info.Size() == 0 {
		// SQLite would treat an empty file as a new, empty database.
		return "", fmt.Errorf("%w: empty file", ErrNotBackup)
	}

	sqlDB, err := sql.Open("sqlite", tmp+"?_pragma=busy_timeout(5000)")
	if err != nil {
		return "", fmt.Errorf("opening backup copy: %w", err)
	}
	defer sqlDB.Close() // before RemoveFiles(tmp) (defers run last-in first-out)
	if err := checkBackup(ctx, sqlDB); err != nil {
		return "", err
	}
	staged, err := reserveTempName(dir, restoreTempPattern)
	if err != nil {
		return "", err
	}
	if _, err := sqlDB.ExecContext(ctx, "VACUUM INTO ?", staged); err != nil {
		RemoveFiles(staged)
		return "", fmt.Errorf("copying backup: %w", err)
	}
	return staged, nil
}

// checkBackup runs the checks described at PrepareRestore.
func checkBackup(ctx context.Context, sqlDB *sql.DB) error {
	// Any SQL error here means the file is not a (healthy) SQLite database:
	// "file is not a database", "database disk image is malformed", ...
	var result string
	if err := sqlDB.QueryRowContext(ctx, "PRAGMA integrity_check(1)").Scan(&result); err != nil {
		return fmt.Errorf("%w: integrity check: %v", ErrNotBackup, err)
	}
	if result != "ok" {
		return fmt.Errorf("%w: integrity check: %s", ErrNotBackup, result)
	}
	var tables int
	if err := sqlDB.QueryRowContext(ctx,
		"SELECT count(*) FROM sqlite_schema WHERE type = 'table' AND name IN ('settings', 'suppliers')",
	).Scan(&tables); err != nil {
		return fmt.Errorf("%w: reading tables: %v", ErrNotBackup, err)
	}
	if tables != 2 {
		return fmt.Errorf("%w: settings or suppliers table missing", ErrNotBackup)
	}
	var version int
	if err := sqlDB.QueryRowContext(ctx, "PRAGMA user_version").Scan(&version); err != nil {
		return fmt.Errorf("%w: reading schema version: %v", ErrNotBackup, err)
	}
	switch {
	case version < 1:
		return fmt.Errorf("%w: schema version %d", ErrNotBackup, version)
	case version > SchemaVersion():
		return fmt.Errorf("%w: schema version %d, app supports %d", ErrBackupTooNew, version, SchemaVersion())
	}
	return nil
}

// SafetyCopy copies the database file dbPath, which must be closed, byte for
// byte to app-pre-restore-<YYYY-MM-DD-hhmmss>.db (local time, a -2, -3, …
// suffix if that name is taken) in the same folder, together with its -wal
// and -journal files if they hold data. Being a plain copy it also works for
// a damaged database. Older copies are kept. It returns the copy's path, or
// "" if dbPath does not exist.
func SafetyCopy(dbPath string, now time.Time) (string, error) {
	if _, err := os.Stat(dbPath); errors.Is(err, os.ErrNotExist) {
		return "", nil
	}
	dir := filepath.Dir(dbPath)
	stamp := SafetyCopyPrefix + now.Format("2006-01-02-150405")
	name := filepath.Join(dir, stamp+".db")
	for i := 2; fileExists(name) || fileExists(name+"-wal") || fileExists(name+"-journal"); i++ {
		name = filepath.Join(dir, fmt.Sprintf("%s-%d.db", stamp, i))
	}
	// Sidecars first: a .db that exists is always complete.
	for _, s := range []string{"-wal", "-journal"} {
		if info, err := os.Stat(dbPath + s); err == nil && info.Size() > 0 {
			if err := copyTo(dbPath+s, name+s); err != nil {
				RemoveFiles(name)
				return "", err
			}
		}
	}
	tmp, err := CopyFile(dbPath, dir, restoreTempPattern)
	if err != nil {
		RemoveFiles(name)
		return "", err
	}
	if err := renameRetry(tmp, name); err != nil {
		RemoveFiles(tmp)
		RemoveFiles(name)
		return "", err
	}
	return name, nil
}

// Swap is a database file replaced by SwapIn; the old file and its sidecars
// are kept aside until Finish or Undo.
type Swap struct {
	dbPath string
	aside  string
	moved  []string // suffixes moved aside, in order: "" (the file), "-wal", "-journal"
}

// SwapIn replaces the closed database file dbPath with staged (a file
// without sidecars, from PrepareRestore). The old file and its -wal /
// -journal are renamed aside, not deleted, so if any step fails everything
// is moved back and dbPath keeps its own WAL; the -shm index is removed.
func SwapIn(staged, dbPath string) (*Swap, error) {
	s := &Swap{dbPath: dbPath, aside: strings.TrimSuffix(staged, ".db") + "-old.db"}
	// The file first: should the app stop half-way, app.db is missing rather
	// than silently missing the data in its WAL.
	for _, suffix := range []string{"", "-wal", "-journal"} {
		if !fileExists(dbPath + suffix) {
			continue
		}
		if err := renameRetry(dbPath+suffix, s.aside+suffix); err != nil {
			return nil, s.moveBack(err)
		}
		s.moved = append(s.moved, suffix)
	}
	if err := removeRetry(dbPath + "-shm"); err != nil {
		return nil, s.moveBack(err)
	}
	if err := renameRetry(staged, dbPath); err != nil {
		return nil, s.moveBack(err)
	}
	return s, nil
}

// moveBack undoes the renames of a failed SwapIn and returns err, plus any
// error of moving back.
func (s *Swap) moveBack(err error) error {
	for i := len(s.moved) - 1; i >= 0; i-- { // the file last
		suffix := s.moved[i]
		if backErr := renameRetry(s.aside+suffix, s.dbPath+suffix); backErr != nil {
			err = errors.Join(err, backErr)
		}
	}
	s.moved = nil
	return err
}

// Undo removes the new database file (and the sidecars opening it created)
// and moves the old one back. The new file must be closed.
func (s *Swap) Undo() error {
	for _, suffix := range []string{"-wal", "-journal", "-shm", ""} {
		if err := removeRetry(s.dbPath + suffix); err != nil {
			return err
		}
	}
	return s.moveBack(nil)
}

// Finish deletes the old file kept aside (the caller has a safety copy).
func (s *Swap) Finish() {
	RemoveFiles(s.aside)
	s.moved = nil
}

// RemoveFiles deletes a database file and its sidecars, ignoring errors;
// for temporary files.
func RemoveFiles(path string) {
	for _, suffix := range []string{"-wal", "-journal", "-shm", ""} {
		removeRetry(path + suffix)
	}
}

// CopyFile copies src to a new temporary file in dir whose name matches
// pattern (see os.CreateTemp) and returns its path. The copy is synced to
// disk; on error nothing is left behind.
func CopyFile(src, dir, pattern string) (string, error) {
	out, err := os.CreateTemp(dir, pattern)
	if err != nil {
		return "", fmt.Errorf("creating temp file: %w", err)
	}
	name := out.Name()
	out.Close()
	if err := copyTo(src, name); err != nil {
		os.Remove(name)
		return "", err
	}
	return name, nil
}

// copyTo copies src to dst (created or truncated) and syncs it.
func copyTo(src, dst string) error {
	in, err := os.Open(src)
	if err != nil {
		return fmt.Errorf("opening %s: %w", src, err)
	}
	defer in.Close()
	out, err := os.Create(dst)
	if err != nil {
		return fmt.Errorf("creating %s: %w", dst, err)
	}
	_, err = io.Copy(out, in)
	if err == nil {
		err = out.Sync()
	}
	if closeErr := out.Close(); err == nil {
		err = closeErr
	}
	if err != nil {
		os.Remove(dst)
		return fmt.Errorf("copying %s to %s: %w", src, dst, err)
	}
	return nil
}

// renameRetry renames src to dst (replacing dst), retrying while Windows
// reports the file as in use (see retryBusy).
func renameRetry(src, dst string) error {
	if err := retryBusy(func() error { return os.Rename(src, dst) }); err != nil {
		return fmt.Errorf("renaming %s to %s: %w", src, dst, err)
	}
	return nil
}

// removeRetry deletes path (nil if it does not exist), retrying while
// Windows reports the file as in use.
func removeRetry(path string) error {
	err := retryBusy(func() error { return os.Remove(path) })
	if err != nil && !errors.Is(err, os.ErrNotExist) {
		return fmt.Errorf("removing %s: %w", path, err)
	}
	return nil
}

// retryBusy runs op up to 5 times, waiting 100, 200, … ms in between, as
// long as it fails because a file is briefly held by another process (on
// Windows: access denied, sharing or lock violation, e.g. from an
// antivirus scanner or the search indexer).
func retryBusy(op func() error) error {
	var err error
	for attempt := 1; ; attempt++ {
		if err = op(); err == nil || attempt == 5 || !isBusy(err) {
			return err
		}
		time.Sleep(time.Duration(attempt) * 100 * time.Millisecond)
	}
}

func isBusy(err error) bool {
	var errno syscall.Errno
	if runtime.GOOS != "windows" || !errors.As(err, &errno) {
		return false
	}
	// ERROR_ACCESS_DENIED, ERROR_SHARING_VIOLATION, ERROR_LOCK_VIOLATION
	return errno == 5 || errno == 32 || errno == 33
}

func fileExists(path string) bool {
	_, err := os.Stat(path)
	return err == nil
}

// reserveTempName returns the path of a file name in dir matching pattern
// that does not exist (the file is created and removed again).
func reserveTempName(dir, pattern string) (string, error) {
	f, err := os.CreateTemp(dir, pattern)
	if err != nil {
		return "", fmt.Errorf("creating temp file: %w", err)
	}
	name := f.Name()
	f.Close()
	if err := os.Remove(name); err != nil {
		return "", fmt.Errorf("removing temp file: %w", err)
	}
	return name, nil
}
