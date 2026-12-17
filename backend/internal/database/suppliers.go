package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"regexp"
	"strings"
)

// ErrDuplicateCode is returned when another supplier already has the code.
var ErrDuplicateCode = errors.New("supplier code already exists")

// ErrInvalidSupplier is wrapped by every supplier validation error below, so
// callers can test for "any validation error" or for one rule.
var (
	ErrInvalidSupplier = errors.New("invalid supplier")
	ErrCodeEmpty       = fmt.Errorf("%w: code is empty", ErrInvalidSupplier)
	ErrCodeNotDigits   = fmt.Errorf("%w: code is not digits only", ErrInvalidSupplier)
	ErrNameEmpty       = fmt.Errorf("%w: name is empty", ErrInvalidSupplier)
)

// Supplier is a supplier (dobavljač): a farmer or company the business buys
// fruit from. The JSON shape is what the frontend's Supplier type uses.
type Supplier struct {
	// Code ("Šifra") is the unique supplier code, digits only.
	Code string `json:"code"`
	// Name ("Ime") is the person's full name or the company name.
	Name    string `json:"name"`
	Address string `json:"address"`
	City    string `json:"city"`
	Phone   string `json:"phone"`
	// RegistrationNumber ("Matični broj"): JMBG (13 digits) or company number (8 digits).
	RegistrationNumber string `json:"registrationNumber"`
	// DecisionNumber ("Rešenje" / "Broj rešenja"): registration ruling number.
	DecisionNumber string `json:"decisionNumber"`
	// BankAccount ("Tekući račun").
	BankAccount string `json:"bankAccount"`
	// TaxID ("PIB"): 9 digits, companies only.
	TaxID string `json:"taxId"`
	// FarmID ("BPG"): farm registration number, 12 digits.
	FarmID string `json:"farmId"`
	// CollectionPoint ("Sabirno mesto"): collection point number, 0 = none.
	CollectionPoint int `json:"collectionPoint"`
}

var digitsOnly = regexp.MustCompile(`^[0-9]+$`)

// normalize trims every text field and checks the required ones.
func (s Supplier) normalize() (Supplier, error) {
	for _, f := range []*string{
		&s.Code, &s.Name, &s.Address, &s.City, &s.Phone, &s.RegistrationNumber,
		&s.DecisionNumber, &s.BankAccount, &s.TaxID, &s.FarmID,
	} {
		*f = strings.TrimSpace(*f)
	}
	switch {
	case s.Code == "":
		return s, ErrCodeEmpty
	case !digitsOnly.MatchString(s.Code):
		return s, fmt.Errorf("supplier %q: %w", s.Code, ErrCodeNotDigits)
	case s.Name == "":
		return s, ErrNameEmpty
	}
	return s, nil
}

const supplierColumns = `code, name, address, city, phone, registration_number,
	decision_number, bank_account, tax_id, farm_id, collection_point`

func (s *Supplier) scanArgs() []any {
	return []any{
		&s.Code, &s.Name, &s.Address, &s.City, &s.Phone, &s.RegistrationNumber,
		&s.DecisionNumber, &s.BankAccount, &s.TaxID, &s.FarmID, &s.CollectionPoint,
	}
}

func (s Supplier) values() []any {
	return []any{
		s.Code, s.Name, s.Address, s.City, s.Phone, s.RegistrationNumber,
		s.DecisionNumber, s.BankAccount, s.TaxID, s.FarmID, s.CollectionPoint,
	}
}

// ListSuppliers returns all suppliers, newest first.
func (db *DB) ListSuppliers(ctx context.Context) ([]Supplier, error) {
	rows, err := db.sql.QueryContext(ctx, "SELECT "+supplierColumns+" FROM suppliers ORDER BY id DESC")
	if err != nil {
		return nil, fmt.Errorf("listing suppliers: %w", err)
	}
	defer rows.Close()

	suppliers := []Supplier{}
	for rows.Next() {
		var s Supplier
		if err := rows.Scan(s.scanArgs()...); err != nil {
			return nil, fmt.Errorf("scanning supplier: %w", err)
		}
		suppliers = append(suppliers, s)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing suppliers: %w", err)
	}
	return suppliers, nil
}

// CountSuppliers returns the number of suppliers.
func (db *DB) CountSuppliers(ctx context.Context) (int, error) {
	var n int
	if err := db.sql.QueryRowContext(ctx, "SELECT count(*) FROM suppliers").Scan(&n); err != nil {
		return 0, fmt.Errorf("counting suppliers: %w", err)
	}
	return n, nil
}

// codeTaken reports whether a supplier other than excludeID has code.
func codeTaken(ctx context.Context, tx *sql.Tx, code string, excludeID int64) (bool, error) {
	var one int
	err := tx.QueryRowContext(ctx, "SELECT 1 FROM suppliers WHERE code = ? AND id <> ?", code, excludeID).Scan(&one)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, fmt.Errorf("checking supplier code %q: %w", code, err)
	}
	return true, nil
}

// CreateSupplier validates and inserts a supplier and returns the stored row.
// It returns ErrInvalidSupplier or ErrDuplicateCode (wrapped) on bad input.
func (db *DB) CreateSupplier(ctx context.Context, s Supplier) (Supplier, error) {
	s, err := s.normalize()
	if err != nil {
		return Supplier{}, err
	}
	// The transaction starts with BEGIN IMMEDIATE, so check and insert can't race.
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Supplier{}, fmt.Errorf("creating supplier: %w", err)
	}
	defer tx.Rollback()

	if taken, err := codeTaken(ctx, tx, s.Code, 0); err != nil {
		return Supplier{}, err
	} else if taken {
		return Supplier{}, fmt.Errorf("supplier %q: %w", s.Code, ErrDuplicateCode)
	}
	if _, err := tx.ExecContext(ctx,
		"INSERT INTO suppliers ("+supplierColumns+") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
		s.values()...); err != nil {
		return Supplier{}, fmt.Errorf("creating supplier %q: %w", s.Code, err)
	}
	if err := tx.Commit(); err != nil {
		return Supplier{}, fmt.Errorf("creating supplier %q: %w", s.Code, err)
	}
	return s, nil
}

// UpdateSupplier replaces the supplier that currently has code; s.Code may be
// a new code. It returns ErrNotFound, ErrInvalidSupplier or ErrDuplicateCode
// (wrapped).
func (db *DB) UpdateSupplier(ctx context.Context, code string, s Supplier) (Supplier, error) {
	s, err := s.normalize()
	if err != nil {
		return Supplier{}, err
	}
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Supplier{}, fmt.Errorf("updating supplier: %w", err)
	}
	defer tx.Rollback()

	var id int64
	err = tx.QueryRowContext(ctx, "SELECT id FROM suppliers WHERE code = ?", code).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return Supplier{}, fmt.Errorf("supplier %q: %w", code, ErrNotFound)
	}
	if err != nil {
		return Supplier{}, fmt.Errorf("finding supplier %q: %w", code, err)
	}
	if taken, err := codeTaken(ctx, tx, s.Code, id); err != nil {
		return Supplier{}, err
	} else if taken {
		return Supplier{}, fmt.Errorf("supplier %q: %w", s.Code, ErrDuplicateCode)
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE suppliers SET
			code = ?, name = ?, address = ?, city = ?, phone = ?, registration_number = ?,
			decision_number = ?, bank_account = ?, tax_id = ?, farm_id = ?, collection_point = ?,
			updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		WHERE id = ?`, append(s.values(), id)...); err != nil {
		return Supplier{}, fmt.Errorf("updating supplier %q: %w", code, err)
	}
	if err := tx.Commit(); err != nil {
		return Supplier{}, fmt.Errorf("updating supplier %q: %w", code, err)
	}
	return s, nil
}

// SeedSuppliers inserts suppliers in slice order (the last one becomes the
// newest) if, and only if, the table is empty. Count and inserts run in one
// transaction, so a failure leaves the table empty and the next call retries.
// It reports whether it inserted anything.
func (db *DB) SeedSuppliers(ctx context.Context, suppliers []Supplier) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding suppliers: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM suppliers").Scan(&n); err != nil {
		return false, fmt.Errorf("counting suppliers: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, s := range suppliers {
		s, err := s.normalize()
		if err != nil {
			return false, fmt.Errorf("seeding supplier %q: %w", s.Code, err)
		}
		if _, err := tx.ExecContext(ctx,
			"INSERT INTO suppliers ("+supplierColumns+") VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
			s.values()...); err != nil {
			return false, fmt.Errorf("seeding supplier %q: %w", s.Code, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding suppliers: %w", err)
	}
	return len(suppliers) > 0, nil
}

// DeleteSupplier removes the supplier with code. It returns ErrNotFound, or
// ErrInUse if receipt notes or payments reference the supplier.
func (db *DB) DeleteSupplier(ctx context.Context, code string) error {
	res, err := db.sql.ExecContext(ctx, "DELETE FROM suppliers WHERE code = ?", code)
	if err != nil {
		if isForeignKeyViolation(err) {
			return fmt.Errorf("supplier %q: %w", code, ErrInUse)
		}
		return fmt.Errorf("deleting supplier %q: %w", code, err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return fmt.Errorf("deleting supplier %q: %w", code, err)
	}
	if n == 0 {
		return fmt.Errorf("supplier %q: %w", code, ErrNotFound)
	}
	return nil
}
