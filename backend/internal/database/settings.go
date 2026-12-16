package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
)

// ErrNotFound is returned when a requested row does not exist.
var ErrNotFound = errors.New("not found")

// Setting is one key/value pair from the settings table.
type Setting struct {
	Key       string `json:"key"`
	Value     string `json:"value"`
	UpdatedAt string `json:"updatedAt"`
}

// ListSettings returns all settings ordered by key.
func (db *DB) ListSettings(ctx context.Context) ([]Setting, error) {
	rows, err := db.sql.QueryContext(ctx, "SELECT key, value, updated_at FROM settings ORDER BY key")
	if err != nil {
		return nil, fmt.Errorf("listing settings: %w", err)
	}
	defer rows.Close()

	settings := []Setting{}
	for rows.Next() {
		var s Setting
		if err := rows.Scan(&s.Key, &s.Value, &s.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scanning setting: %w", err)
		}
		settings = append(settings, s)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing settings: %w", err)
	}
	return settings, nil
}

// GetSetting returns the setting for key, or ErrNotFound.
func (db *DB) GetSetting(ctx context.Context, key string) (Setting, error) {
	s := Setting{Key: key}
	err := db.sql.QueryRowContext(ctx, "SELECT value, updated_at FROM settings WHERE key = ?", key).
		Scan(&s.Value, &s.UpdatedAt)
	if errors.Is(err, sql.ErrNoRows) {
		return Setting{}, fmt.Errorf("setting %q: %w", key, ErrNotFound)
	}
	if err != nil {
		return Setting{}, fmt.Errorf("getting setting %q: %w", key, err)
	}
	return s, nil
}

// SetSetting inserts or updates a setting and returns the stored row.
// Leading and trailing spaces are removed from the key.
func (db *DB) SetSetting(ctx context.Context, key, value string) (Setting, error) {
	key = strings.TrimSpace(key)
	if key == "" {
		return Setting{}, errors.New("setting key must not be empty")
	}
	s := Setting{Key: key, Value: value}
	err := db.sql.QueryRowContext(ctx, `
		INSERT INTO settings (key, value) VALUES (?, ?)
		ON CONFLICT (key) DO UPDATE SET
			value = excluded.value,
			updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		RETURNING updated_at`, key, value).Scan(&s.UpdatedAt)
	if err != nil {
		return Setting{}, fmt.Errorf("saving setting %q: %w", key, err)
	}
	return s, nil
}

// DeleteSetting removes a setting, or returns ErrNotFound.
func (db *DB) DeleteSetting(ctx context.Context, key string) error {
	res, err := db.sql.ExecContext(ctx, "DELETE FROM settings WHERE key = ?", key)
	if err != nil {
		return fmt.Errorf("deleting setting %q: %w", key, err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return fmt.Errorf("deleting setting %q: %w", key, err)
	}
	if n == 0 {
		return fmt.Errorf("setting %q: %w", key, ErrNotFound)
	}
	return nil
}
