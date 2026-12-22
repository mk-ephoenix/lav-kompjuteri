package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
)

// Fruit validation errors; each wraps ErrInvalidFruit.
var (
	ErrInvalidFruit   = errors.New("invalid fruit")
	ErrFruitName      = fmt.Errorf("%w: name is empty", ErrInvalidFruit)
	ErrFruitPrice     = fmt.Errorf("%w: price is negative or not a number", ErrInvalidFruit)
	ErrFruitPackaging = fmt.Errorf("%w: packaging does not exist", ErrInvalidFruit)
	ErrFruitVATRate   = fmt.Errorf("%w: VAT rate is negative or not a number", ErrInvalidFruit)
)

// DefaultFruitVATRate is the VAT rate (percent) of new fruits. The rate is
// not editable on the Voće screen; a later Porezi screen will own it.
const DefaultFruitVATRate = 10

// Fruit is a kind of fruit (vrsta voća, "Artikal"), e.g. "Sveza malina
// Vilamet", with the defaults a new receipt note item takes from it.
type Fruit struct {
	// ID is assigned by the database and shown in the grid ("ID").
	ID int64 `json:"id"`
	// Name ("Naziv").
	Name string `json:"name"`
	// Price ("Cena") per kg, two decimals; 0 = no default price.
	Price float64 `json:"price"`
	// PackagingID ("Šifra ambalaže"); 0 = no default packaging (NULL).
	PackagingID int64 `json:"packagingId"`
	// PackagingName and PackagingWeight are read-only, joined from packaging;
	// "" and 0 without packaging.
	PackagingName   string  `json:"packagingName"`
	PackagingWeight float64 `json:"packagingWeight"`
	// FrozenGoods ("Zamrznuta roba"); false = fresh fruit.
	FrozenGoods bool `json:"frozenGoods"`
	// VATRate ("stopa") in percent, e.g. 10. Read-only for the UI: new fruits
	// get DefaultFruitVATRate and updates keep the stored rate.
	VATRate float64 `json:"vatRate"`
}

// normalize trims and rounds f and checks the fields that need no database.
func (f Fruit) normalize() (Fruit, error) {
	f.Name = strings.TrimSpace(f.Name)
	if f.Name == "" {
		return f, ErrFruitName
	}
	if !validAmount(f.Price) {
		return f, ErrFruitPrice
	}
	f.Price = round2(f.Price)
	if !validAmount(f.VATRate) {
		return f, ErrFruitVATRate
	}
	f.VATRate = round2(f.VATRate)
	return f, nil
}

// validate normalizes f and checks that its packaging (if any) exists.
func (f Fruit) validate(ctx context.Context, q querier) (Fruit, error) {
	f, err := f.normalize()
	if err != nil {
		return f, err
	}
	if f.PackagingID == 0 {
		return f, nil
	}
	if ok, err := exists(ctx, q, "SELECT 1 FROM packaging WHERE id = ?", f.PackagingID); err != nil {
		return f, fmt.Errorf("checking packaging %d: %w", f.PackagingID, err)
	} else if !ok {
		return f, fmt.Errorf("packaging %d: %w", f.PackagingID, ErrFruitPackaging)
	}
	return f, nil
}

// nullID stores id 0 as NULL.
func nullID(id int64) sql.NullInt64 {
	return sql.NullInt64{Int64: id, Valid: id != 0}
}

const fruitSelect = `SELECT f.id, f.name, f.price, coalesce(f.packaging_id, 0),
	coalesce(p.name, ''), coalesce(p.weight, 0), f.frozen_goods, f.vat_rate
	FROM fruits f
	LEFT JOIN packaging p ON p.id = f.packaging_id`

func scanFruit(row interface{ Scan(...any) error }) (Fruit, error) {
	var f Fruit
	err := row.Scan(&f.ID, &f.Name, &f.Price, &f.PackagingID,
		&f.PackagingName, &f.PackagingWeight, &f.FrozenGoods, &f.VATRate)
	return f, err
}

func getFruit(ctx context.Context, q querier, id int64) (Fruit, error) {
	f, err := scanFruit(q.QueryRowContext(ctx, fruitSelect+" WHERE f.id = ?", id))
	if errors.Is(err, sql.ErrNoRows) {
		return Fruit{}, fmt.Errorf("fruit %d: %w", id, ErrNotFound)
	}
	if err != nil {
		return Fruit{}, fmt.Errorf("reading fruit %d: %w", id, err)
	}
	return f, nil
}

// ListFruits returns all fruits ordered by id.
func (db *DB) ListFruits(ctx context.Context) ([]Fruit, error) {
	rows, err := db.sql.QueryContext(ctx, fruitSelect+" ORDER BY f.id")
	if err != nil {
		return nil, fmt.Errorf("listing fruits: %w", err)
	}
	defer rows.Close()

	list := []Fruit{}
	for rows.Next() {
		f, err := scanFruit(rows)
		if err != nil {
			return nil, fmt.Errorf("scanning fruit: %w", err)
		}
		list = append(list, f)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing fruits: %w", err)
	}
	return list, nil
}

// CreateFruit validates and inserts f (f.ID and f.VATRate are ignored; the
// rate is DefaultFruitVATRate) and returns it as stored. It returns an
// ErrInvalidFruit error on bad input.
func (db *DB) CreateFruit(ctx context.Context, f Fruit) (Fruit, error) {
	f.VATRate = DefaultFruitVATRate
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Fruit{}, fmt.Errorf("creating fruit: %w", err)
	}
	defer tx.Rollback()

	f, err = f.validate(ctx, tx)
	if err != nil {
		return Fruit{}, err
	}
	var id int64
	err = tx.QueryRowContext(ctx,
		"INSERT INTO fruits (name, price, packaging_id, frozen_goods, vat_rate) VALUES (?, ?, ?, ?, ?) RETURNING id",
		f.Name, f.Price, nullID(f.PackagingID), f.FrozenGoods, f.VATRate).Scan(&id)
	if err != nil {
		return Fruit{}, fmt.Errorf("creating fruit %q: %w", f.Name, err)
	}
	saved, err := getFruit(ctx, tx, id)
	if err != nil {
		return Fruit{}, err
	}
	if err := tx.Commit(); err != nil {
		return Fruit{}, fmt.Errorf("creating fruit %q: %w", f.Name, err)
	}
	return saved, nil
}

// UpdateFruit replaces the fruit with f.ID (keeping its VAT rate; f.VATRate
// is ignored) and returns it as stored. It returns ErrNotFound or an
// ErrInvalidFruit error.
func (db *DB) UpdateFruit(ctx context.Context, f Fruit) (Fruit, error) {
	f.VATRate = 0 // not stored; only keeps normalize from rejecting it
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Fruit{}, fmt.Errorf("updating fruit %d: %w", f.ID, err)
	}
	defer tx.Rollback()

	f, err = f.validate(ctx, tx)
	if err != nil {
		return Fruit{}, err
	}
	res, err := tx.ExecContext(ctx, `
		UPDATE fruits SET
			name = ?, price = ?, packaging_id = ?, frozen_goods = ?,
			updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		WHERE id = ?`, f.Name, f.Price, nullID(f.PackagingID), f.FrozenGoods, f.ID)
	if err != nil {
		return Fruit{}, fmt.Errorf("updating fruit %d: %w", f.ID, err)
	}
	if n, err := res.RowsAffected(); err != nil {
		return Fruit{}, fmt.Errorf("updating fruit %d: %w", f.ID, err)
	} else if n == 0 {
		return Fruit{}, fmt.Errorf("fruit %d: %w", f.ID, ErrNotFound)
	}
	saved, err := getFruit(ctx, tx, f.ID)
	if err != nil {
		return Fruit{}, err
	}
	if err := tx.Commit(); err != nil {
		return Fruit{}, fmt.Errorf("updating fruit %d: %w", f.ID, err)
	}
	return saved, nil
}

// DeleteFruit removes the fruit with id. It returns ErrNotFound, or ErrInUse
// if receipt note items or pallets use the fruit.
func (db *DB) DeleteFruit(ctx context.Context, id int64) error {
	res, err := db.sql.ExecContext(ctx, "DELETE FROM fruits WHERE id = ?", id)
	if err != nil {
		if isForeignKeyViolation(err) {
			return fmt.Errorf("fruit %d: %w", id, ErrInUse)
		}
		return fmt.Errorf("deleting fruit %d: %w", id, err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return fmt.Errorf("deleting fruit %d: %w", id, err)
	}
	if n == 0 {
		return fmt.Errorf("fruit %d: %w", id, ErrNotFound)
	}
	return nil
}

// SeedFruits inserts list in order if, and only if, the fruits table is
// empty, in one transaction. Unlike CreateFruit it stores each VATRate as
// given. It reports whether it inserted anything.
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
		f, err := f.validate(ctx, tx)
		if err != nil {
			return false, fmt.Errorf("seeding fruit %q: %w", f.Name, err)
		}
		if _, err := tx.ExecContext(ctx,
			"INSERT INTO fruits (name, price, packaging_id, frozen_goods, vat_rate) VALUES (?, ?, ?, ?, ?)",
			f.Name, f.Price, nullID(f.PackagingID), f.FrozenGoods, f.VATRate); err != nil {
			return false, fmt.Errorf("seeding fruit %q: %w", f.Name, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding fruits: %w", err)
	}
	return len(list) > 0, nil
}
