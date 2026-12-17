package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
)

// Supplier payment kinds.
const (
	PaymentFinancial = "financial"
	PaymentGoods     = "goods"
)

// ErrInvalidSupplierPayment is returned for a payment with a bad date, kind
// or amount.
var ErrInvalidSupplierPayment = errors.New("invalid supplier payment")

// SupplierPayment is a payment to a supplier (isplata), in money
// ("financial") or in goods. TEMPORARY: the supplier_payments table is
// filled by the dev seed only, until the Isplate screen owns it. It is not
// returned by any binding.
type SupplierPayment struct {
	SupplierCode string
	// Date is YYYY-MM-DD.
	Date   string
	Kind   string
	Amount float64
}

// SeedSupplierPayments inserts list if, and only if, the supplier_payments
// table is empty, in one transaction. It reports whether it inserted anything.
func (db *DB) SeedSupplierPayments(ctx context.Context, list []SupplierPayment) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding supplier payments: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM supplier_payments").Scan(&n); err != nil {
		return false, fmt.Errorf("counting supplier payments: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, p := range list {
		p.SupplierCode = strings.TrimSpace(p.SupplierCode)
		if !validDate(p.Date) || (p.Kind != PaymentFinancial && p.Kind != PaymentGoods) || !validAmount(p.Amount) {
			return false, fmt.Errorf("seeding payment to %q: %w", p.SupplierCode, ErrInvalidSupplierPayment)
		}
		var supplierID int64
		err := tx.QueryRowContext(ctx, "SELECT id FROM suppliers WHERE code = ?", p.SupplierCode).Scan(&supplierID)
		if errors.Is(err, sql.ErrNoRows) {
			return false, fmt.Errorf("seeding payment to %q: %w", p.SupplierCode, ErrUnknownSupplier)
		}
		if err != nil {
			return false, fmt.Errorf("seeding payment to %q: %w", p.SupplierCode, err)
		}
		if _, err := tx.ExecContext(ctx,
			"INSERT INTO supplier_payments (supplier_id, date, kind, amount) VALUES (?, ?, ?, ?)",
			supplierID, p.Date, p.Kind, round2(p.Amount)); err != nil {
			return false, fmt.Errorf("seeding payment to %q: %w", p.SupplierCode, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding supplier payments: %w", err)
	}
	return len(list) > 0, nil
}
