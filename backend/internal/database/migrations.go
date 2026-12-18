package database

import (
	"context"
	"fmt"
)

// migrations are applied in order. The schema version is stored in
// PRAGMA user_version: migration i brings the schema to version i+1.
// Only ever append; never edit or reorder a migration that has shipped.
var migrations = []string{
	// 1: key/value settings
	`CREATE TABLE settings (
		key        TEXT PRIMARY KEY,
		value      TEXT NOT NULL,
		updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT`,

	// 2: suppliers (dobavljači). id is internal; code is the user-facing,
	// unique and editable supplier code (digits only, kept as text so leading
	// zeroes survive).
	`CREATE TABLE suppliers (
		id                  INTEGER PRIMARY KEY,
		code                TEXT NOT NULL UNIQUE,
		name                TEXT NOT NULL,
		address             TEXT NOT NULL DEFAULT '',
		city                TEXT NOT NULL DEFAULT '',
		phone               TEXT NOT NULL DEFAULT '',
		registration_number TEXT NOT NULL DEFAULT '',
		decision_number     TEXT NOT NULL DEFAULT '',
		bank_account        TEXT NOT NULL DEFAULT '',
		tax_id              TEXT NOT NULL DEFAULT '',
		farm_id             TEXT NOT NULL DEFAULT '',
		collection_point    INTEGER NOT NULL DEFAULT 0,
		created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT`,

	// 3: packaging (ambalaža): crates and boxes. The id is shown to the user,
	// so AUTOINCREMENT keeps a deleted id from being reused.
	`CREATE TABLE packaging (
		id            INTEGER PRIMARY KEY AUTOINCREMENT,
		name          TEXT NOT NULL CHECK (name <> ''),
		weight        REAL NOT NULL DEFAULT 0 CHECK (weight >= 0),
		frozen_goods  INTEGER NOT NULL DEFAULT 0 CHECK (frozen_goods IN (0, 1)),
		old_packaging INTEGER NOT NULL DEFAULT 0 CHECK (old_packaging IN (0, 1)),
		created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT`,

	// 4: purchase points (otkupna mesta). The id is the "Sifra" the user sees,
	// so AUTOINCREMENT keeps a deleted one from being reused.
	`CREATE TABLE purchase_points (
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		name       TEXT NOT NULL CHECK (name <> ''),
		created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT`,
}

// migrate applies all pending migrations in one transaction. The transaction
// starts with BEGIN IMMEDIATE (see _txlock in OpenPath), so the schema version
// is read under the write lock and two processes cannot migrate at once.
func (db *DB) migrate(ctx context.Context) error {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("starting migrations: %w", err)
	}
	defer tx.Rollback()

	var version int
	if err := tx.QueryRowContext(ctx, "PRAGMA user_version").Scan(&version); err != nil {
		return fmt.Errorf("reading schema version: %w", err)
	}
	if version > len(migrations) {
		return fmt.Errorf("database schema version %d is newer than this app supports (%d)", version, len(migrations))
	}
	if version == len(migrations) {
		return nil
	}

	for i := version; i < len(migrations); i++ {
		if _, err := tx.ExecContext(ctx, migrations[i]); err != nil {
			return fmt.Errorf("applying migration %d: %w", i+1, err)
		}
	}
	// PRAGMA does not accept bound parameters; the value is an int we control.
	if _, err := tx.ExecContext(ctx, fmt.Sprintf("PRAGMA user_version = %d", len(migrations))); err != nil {
		return fmt.Errorf("setting schema version: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("committing migrations: %w", err)
	}
	return nil
}
