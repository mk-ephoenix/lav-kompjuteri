package database

import (
	"context"
	"errors"
	"fmt"
	"math"
	"strings"
)

// Packaging validation errors; each wraps ErrInvalidPackaging.
var (
	ErrInvalidPackaging = errors.New("invalid packaging")
	ErrPackagingName    = fmt.Errorf("%w: name is empty", ErrInvalidPackaging)
	ErrPackagingWeight  = fmt.Errorf("%w: weight is negative or not a number", ErrInvalidPackaging)
)

// Packaging is one kind of packaging (ambalaža), e.g. a crate "Gajba 6/1".
type Packaging struct {
	// ID is assigned by the database and shown in the grid ("ID").
	ID int64 `json:"id"`
	// Name ("Naziv").
	Name string `json:"name"`
	// Weight ("Tezina") of the empty packaging, two decimals.
	Weight float64 `json:"weight"`
	// FrozenGoods ("Zamrznuta roba"): packaging for frozen goods; false = crate (gajba).
	FrozenGoods bool `json:"frozenGoods"`
	// OldPackaging ("Stara ambalaza"): old / used packaging.
	OldPackaging bool `json:"oldPackaging"`
}

func (p Packaging) normalize() (Packaging, error) {
	p.Name = strings.TrimSpace(p.Name)
	if p.Name == "" {
		return p, ErrPackagingName
	}
	if math.IsNaN(p.Weight) || math.IsInf(p.Weight, 0) || p.Weight < 0 {
		return p, ErrPackagingWeight
	}
	// + 0 turns -0 into 0, so it is never shown as "-0.00".
	p.Weight = math.Round(p.Weight*100)/100 + 0
	return p, nil
}

const packagingColumns = "id, name, weight, frozen_goods, old_packaging"

// ListPackaging returns all packaging ordered by id.
func (db *DB) ListPackaging(ctx context.Context) ([]Packaging, error) {
	rows, err := db.sql.QueryContext(ctx, "SELECT "+packagingColumns+" FROM packaging ORDER BY id")
	if err != nil {
		return nil, fmt.Errorf("listing packaging: %w", err)
	}
	defer rows.Close()

	list := []Packaging{}
	for rows.Next() {
		var p Packaging
		if err := rows.Scan(&p.ID, &p.Name, &p.Weight, &p.FrozenGoods, &p.OldPackaging); err != nil {
			return nil, fmt.Errorf("scanning packaging: %w", err)
		}
		list = append(list, p)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing packaging: %w", err)
	}
	return list, nil
}

// CreatePackaging validates and inserts p (p.ID is ignored) and returns it
// with its new id. It returns an ErrInvalidPackaging error on bad input.
func (db *DB) CreatePackaging(ctx context.Context, p Packaging) (Packaging, error) {
	p, err := p.normalize()
	if err != nil {
		return Packaging{}, err
	}
	err = db.sql.QueryRowContext(ctx,
		"INSERT INTO packaging (name, weight, frozen_goods, old_packaging) VALUES (?, ?, ?, ?) RETURNING id",
		p.Name, p.Weight, p.FrozenGoods, p.OldPackaging).Scan(&p.ID)
	if err != nil {
		return Packaging{}, fmt.Errorf("creating packaging %q: %w", p.Name, err)
	}
	return p, nil
}

// UpdatePackaging replaces the packaging with p.ID, or returns ErrNotFound.
func (db *DB) UpdatePackaging(ctx context.Context, p Packaging) (Packaging, error) {
	p, err := p.normalize()
	if err != nil {
		return Packaging{}, err
	}
	res, err := db.sql.ExecContext(ctx, `
		UPDATE packaging SET
			name = ?, weight = ?, frozen_goods = ?, old_packaging = ?,
			updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		WHERE id = ?`, p.Name, p.Weight, p.FrozenGoods, p.OldPackaging, p.ID)
	if err != nil {
		return Packaging{}, fmt.Errorf("updating packaging %d: %w", p.ID, err)
	}
	if n, err := res.RowsAffected(); err != nil {
		return Packaging{}, fmt.Errorf("updating packaging %d: %w", p.ID, err)
	} else if n == 0 {
		return Packaging{}, fmt.Errorf("packaging %d: %w", p.ID, ErrNotFound)
	}
	return p, nil
}

// ErrPackagingHasFruits is returned when packaging can't be deleted because
// a fruit has it as its default packaging. It wraps ErrInUse.
var ErrPackagingHasFruits = fmt.Errorf("%w: default packaging of a fruit", ErrInUse)

// DeletePackaging removes the packaging with id. It returns ErrNotFound,
// ErrPackagingHasFruits if a fruit has it as its default packaging, or
// ErrInUse if receipt note items use the packaging.
func (db *DB) DeletePackaging(ctx context.Context, id int64) error {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("deleting packaging %d: %w", id, err)
	}
	defer tx.Rollback()

	if used, err := exists(ctx, tx, "SELECT 1 FROM fruits WHERE packaging_id = ?", id); err != nil {
		return fmt.Errorf("checking fruits of packaging %d: %w", id, err)
	} else if used {
		return fmt.Errorf("packaging %d: %w", id, ErrPackagingHasFruits)
	}
	res, err := tx.ExecContext(ctx, "DELETE FROM packaging WHERE id = ?", id)
	if err != nil {
		if isForeignKeyViolation(err) {
			return fmt.Errorf("packaging %d: %w", id, ErrInUse)
		}
		return fmt.Errorf("deleting packaging %d: %w", id, err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return fmt.Errorf("deleting packaging %d: %w", id, err)
	}
	if n == 0 {
		return fmt.Errorf("packaging %d: %w", id, ErrNotFound)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("deleting packaging %d: %w", id, err)
	}
	return nil
}

// SeedPackaging inserts list in order if, and only if, the packaging table is
// empty, in one transaction. It reports whether it inserted anything.
func (db *DB) SeedPackaging(ctx context.Context, list []Packaging) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding packaging: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM packaging").Scan(&n); err != nil {
		return false, fmt.Errorf("counting packaging: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, p := range list {
		p, err := p.normalize()
		if err != nil {
			return false, fmt.Errorf("seeding packaging %q: %w", p.Name, err)
		}
		if _, err := tx.ExecContext(ctx,
			"INSERT INTO packaging (name, weight, frozen_goods, old_packaging) VALUES (?, ?, ?, ?)",
			p.Name, p.Weight, p.FrozenGoods, p.OldPackaging); err != nil {
			return false, fmt.Errorf("seeding packaging %q: %w", p.Name, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding packaging: %w", err)
	}
	return len(list) > 0, nil
}
