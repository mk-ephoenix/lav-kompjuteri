package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
)

// ErrPurchasePointName is returned when a purchase point has no name.
var ErrPurchasePointName = errors.New("invalid purchase point: name is empty")

// ErrPurchasePointIsCollectionPoint is returned when a purchase point can't be
// deleted because a supplier has it as its collection point ("Sabirno
// mesto"). suppliers.collection_point has no foreign key, so this is checked
// before the delete. It wraps ErrInUse.
var ErrPurchasePointIsCollectionPoint = fmt.Errorf("%w: purchase point is a supplier's collection point", ErrInUse)

// PurchasePoint is a place where fruit is bought (otkupno mesto), e.g. "Subotica".
type PurchasePoint struct {
	// ID is assigned by the database and shown as "Sifra".
	ID int64 `json:"id"`
	// Name ("Naziv").
	Name string `json:"name"`
}

func (p PurchasePoint) normalize() (PurchasePoint, error) {
	p.Name = strings.TrimSpace(p.Name)
	if p.Name == "" {
		return p, ErrPurchasePointName
	}
	return p, nil
}

// ListPurchasePoints returns all purchase points ordered by id.
func (db *DB) ListPurchasePoints(ctx context.Context) ([]PurchasePoint, error) {
	rows, err := db.sql.QueryContext(ctx, "SELECT id, name FROM purchase_points ORDER BY id")
	if err != nil {
		return nil, fmt.Errorf("listing purchase points: %w", err)
	}
	defer rows.Close()

	list := []PurchasePoint{}
	for rows.Next() {
		var p PurchasePoint
		if err := rows.Scan(&p.ID, &p.Name); err != nil {
			return nil, fmt.Errorf("scanning purchase point: %w", err)
		}
		list = append(list, p)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing purchase points: %w", err)
	}
	return list, nil
}

// CreatePurchasePoint validates and inserts p (p.ID is ignored) and returns
// it with its new id.
func (db *DB) CreatePurchasePoint(ctx context.Context, p PurchasePoint) (PurchasePoint, error) {
	p, err := p.normalize()
	if err != nil {
		return PurchasePoint{}, err
	}
	err = db.sql.QueryRowContext(ctx,
		"INSERT INTO purchase_points (name) VALUES (?) RETURNING id", p.Name).Scan(&p.ID)
	if err != nil {
		return PurchasePoint{}, fmt.Errorf("creating purchase point %q: %w", p.Name, err)
	}
	return p, nil
}

// UpdatePurchasePoint replaces the purchase point with p.ID, or returns ErrNotFound.
func (db *DB) UpdatePurchasePoint(ctx context.Context, p PurchasePoint) (PurchasePoint, error) {
	p, err := p.normalize()
	if err != nil {
		return PurchasePoint{}, err
	}
	res, err := db.sql.ExecContext(ctx, `
		UPDATE purchase_points SET
			name = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		WHERE id = ?`, p.Name, p.ID)
	if err != nil {
		return PurchasePoint{}, fmt.Errorf("updating purchase point %d: %w", p.ID, err)
	}
	if n, err := res.RowsAffected(); err != nil {
		return PurchasePoint{}, fmt.Errorf("updating purchase point %d: %w", p.ID, err)
	} else if n == 0 {
		return PurchasePoint{}, fmt.Errorf("purchase point %d: %w", p.ID, ErrNotFound)
	}
	return p, nil
}

// DeletePurchasePoint removes the purchase point with id. It returns
// ErrNotFound, ErrPurchasePointIsCollectionPoint if a supplier has it as its
// collection point, or ErrInUse if receipt notes or ledger entries reference
// it.
func (db *DB) DeletePurchasePoint(ctx context.Context, id int64) error {
	// BEGIN IMMEDIATE: no supplier can pick this point between check and delete.
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("deleting purchase point %d: %w", id, err)
	}
	defer tx.Rollback()

	var one int
	err = tx.QueryRowContext(ctx, "SELECT 1 FROM purchase_points WHERE id = ?", id).Scan(&one)
	if errors.Is(err, sql.ErrNoRows) {
		return fmt.Errorf("purchase point %d: %w", id, ErrNotFound)
	}
	if err != nil {
		return fmt.Errorf("finding purchase point %d: %w", id, err)
	}
	err = tx.QueryRowContext(ctx, "SELECT 1 FROM suppliers WHERE collection_point = ? LIMIT 1", id).Scan(&one)
	if err == nil {
		return fmt.Errorf("purchase point %d: %w", id, ErrPurchasePointIsCollectionPoint)
	}
	if !errors.Is(err, sql.ErrNoRows) {
		return fmt.Errorf("checking suppliers of purchase point %d: %w", id, err)
	}
	if _, err := tx.ExecContext(ctx, "DELETE FROM purchase_points WHERE id = ?", id); err != nil {
		if isForeignKeyViolation(err) {
			return fmt.Errorf("purchase point %d: %w", id, ErrInUse)
		}
		return fmt.Errorf("deleting purchase point %d: %w", id, err)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("deleting purchase point %d: %w", id, err)
	}
	return nil
}

// SeedPurchasePoints inserts list in order if, and only if, the table is
// empty, in one transaction. It reports whether it inserted anything.
func (db *DB) SeedPurchasePoints(ctx context.Context, list []PurchasePoint) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding purchase points: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM purchase_points").Scan(&n); err != nil {
		return false, fmt.Errorf("counting purchase points: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, p := range list {
		p, err := p.normalize()
		if err != nil {
			return false, fmt.Errorf("seeding purchase point %q: %w", p.Name, err)
		}
		if _, err := tx.ExecContext(ctx, "INSERT INTO purchase_points (name) VALUES (?)", p.Name); err != nil {
			return false, fmt.Errorf("seeding purchase point %q: %w", p.Name, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding purchase points: %w", err)
	}
	return len(list) > 0, nil
}
