package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"math"
	"strings"
)

// Payment kinds ("Tip isplate"). transfer and cash count as financial
// payments in SupplierBalance, goods and price_difference as paid in goods.
const (
	PaymentKindTransfer        = "transfer"         // Žiralno
	PaymentKindGoods           = "goods"            // Robno
	PaymentKindCash            = "cash"             // Gotovina
	PaymentKindPriceDifference = "price_difference" // Razlika u ceni
)

// Payment validation errors; each wraps ErrInvalidPayment. A missing or
// unknown supplier is ErrNoteSupplierEmpty / ErrUnknownSupplier, the same
// errors receipt notes use.
var (
	ErrInvalidPayment = errors.New("invalid payment")
	ErrPaymentAmount  = fmt.Errorf("%w: amount is not a number greater than zero", ErrInvalidPayment)
	ErrPaymentDate    = fmt.Errorf("%w: date is not YYYY-MM-DD", ErrInvalidPayment)
	ErrPaymentKind    = fmt.Errorf("%w: unknown kind", ErrInvalidPayment)
)

// Payment is a payment to a supplier (isplata). Suppliers are stored by their
// internal id and passed in and out by code, like on receipt notes.
type Payment struct {
	ID int64 `json:"id"`
	// Date is YYYY-MM-DD.
	Date         string `json:"date"`
	SupplierCode string `json:"supplierCode"`
	// SupplierName is read-only (joined).
	SupplierName string  `json:"supplierName"`
	Amount       float64 `json:"amount"`
	// Kind is "transfer", "goods", "cash" or "price_difference".
	Kind string `json:"kind"`
	// ReceiptNumber ("Broj priznanice") is optional and not unique.
	ReceiptNumber string `json:"receiptNumber"`
	BankAccount   string `json:"bankAccount"`
	Note          string `json:"note"`
}

// PaymentImportError is returned by ImportPayments for the first bad row.
// Row is 1-based; Err is the validation error of that row.
type PaymentImportError struct {
	Row int
	Err error
}

func (e *PaymentImportError) Error() string {
	return fmt.Sprintf("import row %d: %v", e.Row, e.Err)
}

func (e *PaymentImportError) Unwrap() error { return e.Err }

const paymentSelect = `SELECT p.id, p.date, s.code, s.name, p.amount, p.kind,
	p.receipt_number, p.bank_account, p.note
	FROM supplier_payments p
	JOIN suppliers s ON s.id = p.supplier_id`

// paymentOrder is newest first; id breaks ties within a day.
const paymentOrder = " ORDER BY p.date DESC, p.id DESC"

func (p *Payment) scanArgs() []any {
	return []any{&p.ID, &p.Date, &p.SupplierCode, &p.SupplierName, &p.Amount, &p.Kind,
		&p.ReceiptNumber, &p.BankAccount, &p.Note}
}

// validatePayment trims and rounds p and checks it in the order the screen
// reports errors. It returns the supplier's internal id.
func validatePayment(ctx context.Context, q querier, p Payment) (Payment, int64, error) {
	p.Date = strings.TrimSpace(p.Date)
	p.SupplierCode = strings.TrimSpace(p.SupplierCode)
	p.Kind = strings.TrimSpace(p.Kind)
	p.ReceiptNumber = strings.TrimSpace(p.ReceiptNumber)
	p.BankAccount = strings.TrimSpace(p.BankAccount)
	p.Note = strings.TrimSpace(p.Note)

	supplierID, err := supplierID(ctx, q, p.SupplierCode)
	if err != nil {
		return p, 0, err
	}
	if math.IsNaN(p.Amount) || math.IsInf(p.Amount, 0) || round2(p.Amount) <= 0 {
		return p, 0, ErrPaymentAmount
	}
	p.Amount = round2(p.Amount)
	if !validDate(p.Date) {
		return p, 0, fmt.Errorf("payment date %q: %w", p.Date, ErrPaymentDate)
	}
	switch p.Kind {
	case PaymentKindTransfer, PaymentKindGoods, PaymentKindCash, PaymentKindPriceDifference:
	default:
		return p, 0, fmt.Errorf("payment kind %q: %w", p.Kind, ErrPaymentKind)
	}
	return p, supplierID, nil
}

func getPayment(ctx context.Context, q querier, id int64) (Payment, error) {
	var p Payment
	err := q.QueryRowContext(ctx, paymentSelect+" WHERE p.id = ?", id).Scan(p.scanArgs()...)
	if errors.Is(err, sql.ErrNoRows) {
		return Payment{}, fmt.Errorf("payment %d: %w", id, ErrNotFound)
	}
	if err != nil {
		return Payment{}, fmt.Errorf("reading payment %d: %w", id, err)
	}
	return p, nil
}

func (db *DB) listPayments(ctx context.Context, where string, args ...any) ([]Payment, error) {
	rows, err := db.sql.QueryContext(ctx, paymentSelect+where+paymentOrder, args...)
	if err != nil {
		return nil, fmt.Errorf("listing payments: %w", err)
	}
	defer rows.Close()

	list := []Payment{}
	for rows.Next() {
		var p Payment
		if err := rows.Scan(p.scanArgs()...); err != nil {
			return nil, fmt.Errorf("scanning payment: %w", err)
		}
		list = append(list, p)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing payments: %w", err)
	}
	return list, nil
}

// ListPayments returns all payments, newest first (by date, then id).
func (db *DB) ListPayments(ctx context.Context) ([]Payment, error) {
	return db.listPayments(ctx, "")
}

// ListPaymentsByDate returns the payments dated date (YYYY-MM-DD), newest
// first. It returns ErrPaymentDate for a bad date.
func (db *DB) ListPaymentsByDate(ctx context.Context, date string) ([]Payment, error) {
	date = strings.TrimSpace(date)
	if !validDate(date) {
		return nil, fmt.Errorf("payment date %q: %w", date, ErrPaymentDate)
	}
	return db.listPayments(ctx, " WHERE p.date = ?", date)
}

// ListPaymentsBySupplier returns the payments to the supplier with code,
// newest first. It returns ErrNoteSupplierEmpty or ErrUnknownSupplier.
func (db *DB) ListPaymentsBySupplier(ctx context.Context, code string) ([]Payment, error) {
	id, err := supplierID(ctx, db.sql, strings.TrimSpace(code))
	if err != nil {
		return nil, err
	}
	return db.listPayments(ctx, " WHERE p.supplier_id = ?", id)
}

// NextPaymentReceiptNumber suggests "Broj priznanice" for a new payment: the
// largest leading number of all receipt numbers + 1 ("1" if none).
func (db *DB) NextPaymentReceiptNumber(ctx context.Context) (string, error) {
	return nextLeadingNumber(ctx, db.sql, "SELECT receipt_number FROM supplier_payments", "payment receipt numbers")
}

func insertPayment(ctx context.Context, q querier, p Payment) (int64, error) {
	p, supplierID, err := validatePayment(ctx, q, p)
	if err != nil {
		return 0, err
	}
	var id int64
	err = q.QueryRowContext(ctx, `
		INSERT INTO supplier_payments (supplier_id, date, kind, amount, receipt_number, bank_account, note)
		VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
		supplierID, p.Date, p.Kind, p.Amount, p.ReceiptNumber, p.BankAccount, p.Note).Scan(&id)
	if err != nil {
		return 0, fmt.Errorf("creating payment to %q: %w", p.SupplierCode, err)
	}
	return id, nil
}

// CreatePayment validates and inserts p (p.ID is ignored) and returns it as
// stored, with the supplier's name. It returns an ErrInvalidPayment,
// ErrNoteSupplierEmpty or ErrUnknownSupplier error on bad input.
func (db *DB) CreatePayment(ctx context.Context, p Payment) (Payment, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Payment{}, fmt.Errorf("creating payment: %w", err)
	}
	defer tx.Rollback()

	id, err := insertPayment(ctx, tx, p)
	if err != nil {
		return Payment{}, err
	}
	saved, err := getPayment(ctx, tx, id)
	if err != nil {
		return Payment{}, err
	}
	if err := tx.Commit(); err != nil {
		return Payment{}, fmt.Errorf("creating payment: %w", err)
	}
	return saved, nil
}

// UpdatePayment replaces the payment with p.ID. It returns ErrNotFound first,
// then the same errors as CreatePayment.
func (db *DB) UpdatePayment(ctx context.Context, p Payment) (Payment, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Payment{}, fmt.Errorf("updating payment: %w", err)
	}
	defer tx.Rollback()

	if ok, err := exists(ctx, tx, "SELECT 1 FROM supplier_payments WHERE id = ?", p.ID); err != nil {
		return Payment{}, fmt.Errorf("checking payment %d: %w", p.ID, err)
	} else if !ok {
		return Payment{}, fmt.Errorf("payment %d: %w", p.ID, ErrNotFound)
	}
	p, supplierID, err := validatePayment(ctx, tx, p)
	if err != nil {
		return Payment{}, err
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE supplier_payments SET
			supplier_id = ?, date = ?, kind = ?, amount = ?,
			receipt_number = ?, bank_account = ?, note = ?,
			updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		WHERE id = ?`,
		supplierID, p.Date, p.Kind, p.Amount, p.ReceiptNumber, p.BankAccount, p.Note, p.ID); err != nil {
		return Payment{}, fmt.Errorf("updating payment %d: %w", p.ID, err)
	}
	saved, err := getPayment(ctx, tx, p.ID)
	if err != nil {
		return Payment{}, err
	}
	if err := tx.Commit(); err != nil {
		return Payment{}, fmt.Errorf("updating payment %d: %w", p.ID, err)
	}
	return saved, nil
}

// DeletePayment removes the payment with id, or returns ErrNotFound.
func (db *DB) DeletePayment(ctx context.Context, id int64) error {
	res, err := db.sql.ExecContext(ctx, "DELETE FROM supplier_payments WHERE id = ?", id)
	if err != nil {
		return fmt.Errorf("deleting payment %d: %w", id, err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return fmt.Errorf("deleting payment %d: %w", id, err)
	}
	if n == 0 {
		return fmt.Errorf("payment %d: %w", id, ErrNotFound)
	}
	return nil
}

// ImportPayments inserts rows (their IDs are ignored) in one transaction and
// returns how many it inserted. All or nothing: if a row fails validation it
// returns a *PaymentImportError for the first bad row and saves nothing.
func (db *DB) ImportPayments(ctx context.Context, rows []Payment) (int, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return 0, fmt.Errorf("importing payments: %w", err)
	}
	defer tx.Rollback()

	for i, p := range rows {
		if _, err := insertPayment(ctx, tx, p); err != nil {
			return 0, &PaymentImportError{Row: i + 1, Err: err}
		}
	}
	if err := tx.Commit(); err != nil {
		return 0, fmt.Errorf("importing payments: %w", err)
	}
	return len(rows), nil
}

// SeedPayments inserts list if, and only if, the supplier_payments table is
// empty, in one transaction. It reports whether it inserted anything.
func (db *DB) SeedPayments(ctx context.Context, list []Payment) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding payments: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM supplier_payments").Scan(&n); err != nil {
		return false, fmt.Errorf("counting payments: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, p := range list {
		if _, err := insertPayment(ctx, tx, p); err != nil {
			return false, fmt.Errorf("seeding payment to %q: %w", p.SupplierCode, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding payments: %w", err)
	}
	return len(list) > 0, nil
}
