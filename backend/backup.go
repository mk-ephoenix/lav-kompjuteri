package backend

import (
	"context"
	"errors"
	"fmt"
	"log"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/wailsapp/wails/v2/pkg/runtime"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

const (
	backupSaveTitle  = "Sačuvajte rezervnu kopiju"
	backupOpenTitle  = "Izaberite rezervnu kopiju"
	backupFileFilter = "Rezervna kopija (*.db)"
	backupFailed     = "Rezervnu kopiju nije moguće napraviti."
	restoreFailed    = "Vraćanje rezervne kopije nije uspelo."
	restoreNotBackup = "Izabrani fajl nije rezervna kopija ovog programa."
	restoreTooNew    = "Rezervna kopija je napravljena novijom verzijom programa."
	// closeTimeout is how long a restore waits for bindings that were
	// already running to give their connections back.
	closeTimeout = 10 * time.Second
)

// chooseBackupFile shows the native save-file dialog, proposing fileName, and
// returns the chosen path ("" if cancelled). A variable so tests can answer
// without a window.
var chooseBackupFile = func(ctx context.Context, fileName string) (string, error) {
	return runtime.SaveFileDialog(ctx, runtime.SaveDialogOptions{
		Title:           backupSaveTitle,
		DefaultFilename: fileName,
		Filters:         []runtime.FileFilter{{DisplayName: backupFileFilter, Pattern: "*.db"}},
	})
}

// chooseRestoreFile shows the native open-file dialog and returns the chosen
// path ("" if cancelled). A variable so tests can answer without a window.
var chooseRestoreFile = func(ctx context.Context) (string, error) {
	return runtime.OpenFileDialog(ctx, runtime.OpenDialogOptions{
		Title:   backupOpenTitle,
		Filters: []runtime.FileFilter{{DisplayName: backupFileFilter, Pattern: "*.db"}},
	})
}

// BackupDatabase asks where to save and writes a consistent copy of the
// database there (proposed name LavKompjuteri-<YYYY-MM-DD>.db). It returns
// the saved file's name, or "" if the dialog was cancelled.
func (a *App) BackupDatabase() (string, error) {
	if _, _, err := a.database(); err != nil {
		return "", err
	}
	name := AppName + "-" + time.Now().Format("2006-01-02") + ".db"
	path, err := chooseBackupFile(RuntimeContext(a), name)
	if err != nil {
		log.Printf("backup file dialog: %v", err)
		return "", errors.New(backupFailed)
	}
	if path == "" {
		return "", nil
	}
	if !strings.EqualFold(filepath.Ext(path), ".db") {
		path += ".db"
	}

	// Not while a restore swaps the database file.
	a.fileMu.Lock()
	defer a.fileMu.Unlock()
	db, ctx, err := a.database()
	if err != nil {
		return "", err
	}
	if sameFile(path, db.Path()) {
		log.Printf("backup: %s is the database itself", path)
		return "", errors.New(backupFailed)
	}
	if err := db.BackupTo(ctx, path); err != nil {
		log.Printf("backup: %v", err)
		return "", errors.New(backupFailed)
	}
	return filepath.Base(path), nil
}

// RestoreResult tells the UI which backup was restored and where the copy of
// the replaced database was saved.
type RestoreResult struct {
	// FileName is the restored backup's name, without folder.
	FileName string `json:"fileName"`
	// SafetyCopy is the full path of the copy of the replaced database
	// (app-pre-restore-<YYYY-MM-DD-hhmmss>.db next to app.db); "" if there
	// was no database file to copy.
	SafetyCopy string `json:"safetyCopy"`
}

// RestoreDatabase lets the user pick a backup and replaces the database with
// it, also when the current database could not be opened. The replaced file
// is first copied to app-pre-restore-<date-time>.db next to app.db. An older
// backup is upgraded by the migrations; sample data is never added. A
// cancelled dialog returns an empty result.
func (a *App) RestoreDatabase() (RestoreResult, error) {
	src, err := chooseRestoreFile(RuntimeContext(a))
	if err != nil {
		log.Printf("restore file dialog: %v", err)
		return RestoreResult{}, errors.New(restoreFailed)
	}
	if src == "" {
		return RestoreResult{}, nil
	}

	a.fileMu.Lock()
	defer a.fileMu.Unlock()
	ctx := RuntimeContext(a)
	dbPath, err := a.dbFilePath()
	if err != nil {
		log.Printf("restore: %v", err)
		return RestoreResult{}, errors.New(restoreFailed)
	}
	if sameFile(src, dbPath) {
		log.Printf("restore: %s is the database itself", src)
		return RestoreResult{}, errors.New(restoreNotBackup)
	}

	staged, err := database.PrepareRestore(ctx, src, filepath.Dir(dbPath))
	switch {
	case errors.Is(err, database.ErrBackupTooNew):
		log.Printf("restore %s: %v", src, err)
		return RestoreResult{}, errors.New(restoreTooNew)
	case errors.Is(err, database.ErrNotBackup):
		log.Printf("restore %s: %v", src, err)
		return RestoreResult{}, errors.New(restoreNotBackup)
	case err != nil:
		log.Printf("restore %s: %v", src, err)
		return RestoreResult{}, errors.New(restoreFailed)
	}
	defer database.RemoveFiles(staged) // nothing left once it is swapped in

	safety, err := a.swapDatabase(ctx, staged, dbPath)
	if err != nil {
		log.Printf("restore %s: %v", src, err)
		return RestoreResult{}, errors.New(restoreFailed)
	}
	log.Printf("restored %s; the previous database is saved as %s", src, safety)
	return RestoreResult{FileName: filepath.Base(src), SafetyCopy: safety}, nil
}

// swapDatabase closes the database, copies its file aside, puts staged in
// its place and opens it. Holding a.mu for writing the whole time, no
// binding uses the database meanwhile: new calls wait, calls that already
// had it finish first (CloseWait), so nothing written is missing from the
// safety copy. On failure the previous file is moved back and reopened. It
// returns the safety copy's path.
func (a *App) swapDatabase(ctx context.Context, staged, dbPath string) (string, error) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.closed {
		return "", errors.New("app is shutting down")
	}
	old := a.db
	a.db, a.dbErr = nil, errors.New("restoring a backup")
	if old != nil {
		if err := old.CloseWait(closeTimeout); err != nil {
			// Something still has the file open: leave it alone.
			a.reopenLocked(ctx, dbPath, "")
			return "", err
		}
	}

	safety, err := database.SafetyCopy(dbPath, time.Now())
	if err != nil {
		a.reopenLocked(ctx, dbPath, "")
		return "", fmt.Errorf("saving the current database: %w", err)
	}
	swap, err := database.SwapIn(staged, dbPath)
	if err != nil {
		a.reopenLocked(ctx, dbPath, safety)
		return "", err
	}
	db, err := database.OpenPath(ctx, dbPath)
	if err != nil {
		if undoErr := swap.Undo(); undoErr != nil {
			log.Printf("restore: putting the previous database back failed: %v; "+
				"it is saved as %s – copy it to %s by hand", undoErr, safety, dbPath)
			a.dbErr = fmt.Errorf("restoring a backup failed: %w", errors.Join(err, undoErr))
			return "", err
		}
		a.reopenLocked(ctx, dbPath, safety)
		return "", fmt.Errorf("opening the restored database (previous one put back): %w", err)
	}
	swap.Finish()
	a.db, a.dbErr = db, nil
	return safety, nil
}

// reopenLocked opens the database at path again after a failed restore; the
// caller holds a.mu. If that fails, bindings report the database as
// unavailable (as before the restore if it was already unusable).
func (a *App) reopenLocked(ctx context.Context, path, safety string) {
	db, err := database.OpenPath(ctx, path)
	if err != nil {
		if safety != "" {
			log.Printf("restore: reopening %s: %v; the database before the restore is saved as %s", path, err, safety)
		} else {
			log.Printf("restore: reopening %s: %v", path, err)
		}
		a.db, a.dbErr = nil, err
		return
	}
	a.db, a.dbErr = db, nil
}

// sameFile reports whether a and b name the same existing file.
func sameFile(a, b string) bool {
	ia, errA := os.Stat(a)
	ib, errB := os.Stat(b)
	return errA == nil && errB == nil && os.SameFile(ia, ib)
}
