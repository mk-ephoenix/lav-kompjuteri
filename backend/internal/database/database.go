// Package database owns the local SQLite database: where the file lives,
// how connections are opened, schema migrations and queries.
//
// It uses modernc.org/sqlite, a pure-Go driver, so the app builds without CGo
// (required for simple Windows cross-compiles).
package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"os"
	"path/filepath"

	_ "modernc.org/sqlite" // registers the "sqlite" driver
)

// FileName is the name of the database file inside the app's config folder.
const FileName = "app.db"

// DB wraps the connection pool. Create it with Open or OpenPath and close it
// with Close.
type DB struct {
	sql  *sql.DB
	path string
}

// DefaultPath returns <UserConfigDir>/<appName>/app.db, e.g.
// C:\Users\<user>\AppData\Roaming\<appName>\app.db on Windows.
func DefaultPath(appName string) (string, error) {
	if appName == "" {
		return "", errors.New("database: app name is empty")
	}
	dir, err := os.UserConfigDir()
	if err != nil {
		return "", fmt.Errorf("finding user config dir: %w", err)
	}
	return filepath.Join(dir, appName, FileName), nil
}

// Open opens (and creates on first run) the database in the user's config
// folder for appName.
func Open(ctx context.Context, appName string) (*DB, error) {
	path, err := DefaultPath(appName)
	if err != nil {
		return nil, err
	}
	return OpenPath(ctx, path)
}

// OpenPath opens the database at path, creating the parent directory and the
// file if needed, and applies pending migrations.
//
// The pragmas are passed in the DSN so the driver runs them on every new
// connection in the pool; foreign_keys and busy_timeout are per-connection
// settings in SQLite. _txlock=immediate makes every transaction start with
// BEGIN IMMEDIATE.
func OpenPath(ctx context.Context, path string) (*DB, error) {
	if err := os.MkdirAll(filepath.Dir(path), 0o700); err != nil {
		return nil, fmt.Errorf("creating database dir: %w", err)
	}

	dsn := path +
		"?_pragma=journal_mode(WAL)" +
		"&_pragma=foreign_keys(ON)" +
		"&_pragma=busy_timeout(5000)" +
		"&_pragma=synchronous(NORMAL)" +
		// BEGIN IMMEDIATE: take the write lock up front, so a read-then-write
		// transaction can't fail half-way with SQLITE_BUSY.
		"&_txlock=immediate"

	sqlDB, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, fmt.Errorf("opening database %s: %w", path, err)
	}
	if err := sqlDB.PingContext(ctx); err != nil {
		sqlDB.Close()
		return nil, fmt.Errorf("connecting to database %s: %w", path, err)
	}

	db := &DB{sql: sqlDB, path: path}
	if err := db.migrate(ctx); err != nil {
		sqlDB.Close()
		return nil, err
	}
	return db, nil
}

// Path is the location of the database file.
func (db *DB) Path() string { return db.path }

// Close closes the connection pool.
func (db *DB) Close() error { return db.sql.Close() }

// Info describes the open database, for diagnostics.
type Info struct {
	Path          string `json:"path"`
	SQLiteVersion string `json:"sqliteVersion"`
	JournalMode   string `json:"journalMode"`
	ForeignKeys   bool   `json:"foreignKeys"`
	SchemaVersion int    `json:"schemaVersion"`
}

// Info reports the SQLite version and the effective pragmas.
func (db *DB) Info(ctx context.Context) (Info, error) {
	// Use one connection so the pragmas reflect a single real connection.
	conn, err := db.sql.Conn(ctx)
	if err != nil {
		return Info{}, fmt.Errorf("getting connection: %w", err)
	}
	defer conn.Close()

	info := Info{Path: db.path}
	var fk int
	if err := conn.QueryRowContext(ctx, "SELECT sqlite_version()").Scan(&info.SQLiteVersion); err != nil {
		return Info{}, fmt.Errorf("reading sqlite version: %w", err)
	}
	if err := conn.QueryRowContext(ctx, "PRAGMA journal_mode").Scan(&info.JournalMode); err != nil {
		return Info{}, fmt.Errorf("reading journal_mode: %w", err)
	}
	if err := conn.QueryRowContext(ctx, "PRAGMA foreign_keys").Scan(&fk); err != nil {
		return Info{}, fmt.Errorf("reading foreign_keys: %w", err)
	}
	if err := conn.QueryRowContext(ctx, "PRAGMA user_version").Scan(&info.SchemaVersion); err != nil {
		return Info{}, fmt.Errorf("reading user_version: %w", err)
	}
	info.ForeignKeys = fk == 1
	return info, nil
}
