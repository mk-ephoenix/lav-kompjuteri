package database

import (
	"context"
	"errors"
	"fmt"
	"strings"
)

// Fruit validation errors; each wraps ErrInvalidFruit.
var (
	ErrInvalidFruit = errors.New("invalid fruit")
	ErrFruitName    = fmt.Errorf("%w: name is empty", ErrInvalidFruit)
	ErrFruitVATRate = fmt.Errorf("%w: VAT rate is negative or not a number", ErrInvalidFruit)
)

// Fruit is a kind of fruit (vrsta voća), e.g. "Sveza malina Vilamet", with
// its VAT rate. TEMPORARY: the fruits table is filled by the dev seed only,
// until the Voće screen owns it.
type Fruit struct {
	ID   int64  `json:"id"`
	Name string `json:"name"`
	// VATRate ("stopa") in percent, e.g. 10.
	VATRate float64 `json:"vatRate"`
}

func (f Fruit) normalize() (Fruit, error) {
	f.Name = strings.TrimSpace(f.Name)
	if f.Name == "" {
		return f, ErrFruitName
	}
	if !validAmount(f.VATRate) {
		return f, ErrFruitVATRate
	}
	f.VATRate = round2(f.VATRate)
	return f, nil
}

// ListFruits returns all fruits ordered by name.
func (db *DB) ListFruits(ctx context.Context) ([]Fruit, error) {
	rows, err := db.sql.QueryContext(ctx,
		"SELECT id, name, vat_rate FROM fruits ORDER BY name COLLATE NOCASE, id")
	if err != nil {
		return nil, fmt.Errorf("listing fruits: %w", err)
	}
	defer rows.Close()

	list := []Fruit{}
	for rows.Next() {
		var f Fruit
		if err := rows.Scan(&f.ID, &f.Name, &f.VATRate); err != nil {
			return nil, fmt.Errorf("scanning fruit: %w", err)
		}
		list = append(list, f)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing fruits: %w", err)
	}
	return list, nil
}

// SeedFruits inserts list in order if, and only if, the fruits table is
// empty, in one transaction. It reports whether it inserted anything.
func (db *DB) SeedFruits(ctx context.Context, list []Fruit) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding fruits: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM fruits").Scan(&n); err != nil {
		return false, fmt.Errorf("counting fruits: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, f := range list {
		f, err := f.normalize()
		if err != nil {
			return false, fmt.Errorf("seeding fruit %q: %w", f.Name, err)
		}
		if _, err := tx.ExecContext(ctx,
			"INSERT INTO fruits (name, vat_rate) VALUES (?, ?)", f.Name, f.VATRate); err != nil {
			return false, fmt.Errorf("seeding fruit %q: %w", f.Name, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding fruits: %w", err)
	}
	return len(list) > 0, nil
}
