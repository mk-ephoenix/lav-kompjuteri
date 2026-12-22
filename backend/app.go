// Package backend holds the Go side of the desktop app: the App struct whose
// exported methods Wails exposes to the frontend as JS functions
// (frontend/wailsjs/go/backend/App.js).
//
// Rule: every exported method on *App becomes a frontend binding. Keep
// lifecycle and helper code in unexported methods or package functions.
package backend

import (
	"context"
	"errors"
	"fmt"
	"log"
	"sync"
	"sync/atomic"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// AppName is the product name; it is also the folder name under the user's
// config dir where the database lives (e.g. %AppData%\LavKompjuteri).
const AppName = "LavKompjuteri"

// App is bound to the frontend by Wails.
type App struct {
	// mu guards ctx, db and dbErr. RestoreDatabase holds it for writing
	// while it swaps the database file, so database() waits meanwhile.
	mu sync.RWMutex
	// fileMu lets only one backup or restore run at a time.
	fileMu sync.Mutex
	ctx    context.Context
	db     *database.DB
	dbErr  error
	// closed is set by Shutdown; a restore then doesn't reopen the database.
	closed bool
	// openDB is swapped in tests.
	openDB func(ctx context.Context) (*database.DB, error)
	// dbFilePath is where openDB opens the database; RestoreDatabase uses it
	// even when opening failed. Swapped in tests.
	dbFilePath func() (string, error)
	// seed fills an empty database with sample data in `wails dev` builds
	// (see devseed.go); nil otherwise and in tests.
	seed func(ctx context.Context, db *database.DB) error
	// printPreviewOpen is set by the frontend while the print preview is
	// shown; closing the app then warns that it closes the whole app.
	printPreviewOpen atomic.Bool
	// version is the app's version, set once by main.go (SetVersion).
	version string
}

// NewApp returns an App that opens the database in the user's config folder
// (%AppData%\LavKompjuteri, or %AppData%\LavKompjuteriDev under `wails dev`).
func NewApp() *App {
	return &App{
		ctx: context.Background(),
		openDB: func(ctx context.Context) (*database.DB, error) {
			return database.Open(ctx, dbFolder)
		},
		dbFilePath: func() (string, error) {
			return database.DefaultPath(dbFolder)
		},
		seed: devSeed,
	}
}

// Startup is passed to Wails as OnStartup. It is a package function, not a
// method, so Wails does not expose it to the frontend.
func Startup(a *App, ctx context.Context) {
	db, err := a.openDB(ctx)
	if err == nil && a.seed != nil {
		// Sample data is a convenience; the app works without it.
		if seedErr := a.seed(ctx, db); seedErr != nil {
			log.Printf("seeding sample data: %v", seedErr)
		}
	}
	a.mu.Lock()
	defer a.mu.Unlock()
	// The Wails context lives until the app quits and is never cancelled
	// earlier, so it is used for all database calls.
	a.ctx = ctx
	a.db, a.dbErr = db, err
}

// Shutdown is passed to Wails as OnShutdown.
func Shutdown(a *App, _ context.Context) {
	a.mu.Lock()
	defer a.mu.Unlock()
	if a.db != nil {
		// Close checkpoints the WAL into app.db; log if that fails.
		if err := a.db.Close(); err != nil {
			log.Printf("closing database: %v", err)
		}
		a.db = nil
	}
	a.dbErr = errors.New("app is shutting down")
	a.closed = true
}

// RuntimeContext returns the Wails context saved in Startup, for calls to
// github.com/wailsapp/wails/v2/pkg/runtime from main. It is a package
// function, not a method, so it is not exposed to the frontend.
func RuntimeContext(a *App) context.Context {
	a.mu.RLock()
	defer a.mu.RUnlock()
	return a.ctx
}

// database returns the open DB or an error explaining why it is unavailable.
func (a *App) database() (*database.DB, context.Context, error) {
	a.mu.RLock()
	defer a.mu.RUnlock()
	if a.db == nil {
		if a.dbErr != nil {
			return nil, nil, fmt.Errorf("database unavailable: %w", a.dbErr)
		}
		return nil, nil, errors.New("database unavailable: app not started")
	}
	return a.db, a.ctx, nil
}

// Status reports whether the app and its database are healthy. It replaces
// the old GET /api/health endpoint and never returns an error: problems are
// reported in the Error field so the UI can show them.
type Status struct {
	OK       bool           `json:"ok"`
	Error    string         `json:"error,omitempty"`
	Database *database.Info `json:"database,omitempty"`
}

// Status returns app and database health.
func (a *App) Status() Status {
	db, ctx, err := a.database()
	if err != nil {
		return Status{Error: err.Error()}
	}
	info, err := db.Info(ctx)
	if err != nil {
		return Status{Error: err.Error()}
	}
	return Status{OK: true, Database: &info}
}

// ListSettings returns all stored settings ordered by key.
func (a *App) ListSettings() ([]database.Setting, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListSettings(ctx)
}

// GetSetting returns one setting; the promise rejects if it does not exist.
func (a *App) GetSetting(key string) (database.Setting, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Setting{}, err
	}
	return db.GetSetting(ctx, key)
}

// SetSetting creates or updates a setting and returns the stored value.
func (a *App) SetSetting(key, value string) (database.Setting, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Setting{}, err
	}
	return db.SetSetting(ctx, key, value)
}

// DeleteSetting removes a setting; the promise rejects if it does not exist.
func (a *App) DeleteSetting(key string) error {
	db, ctx, err := a.database()
	if err != nil {
		return err
	}
	return db.DeleteSetting(ctx, key)
}
