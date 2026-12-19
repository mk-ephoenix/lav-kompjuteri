package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strings"
	"unicode/utf8"
)

// Ledger entry validation errors; each wraps ErrInvalidLedgerEntry.
var (
	ErrInvalidLedgerEntry         = errors.New("invalid ledger entry")
	ErrLedgerPurchasePoint        = fmt.Errorf("%w: purchase point is missing", ErrInvalidLedgerEntry)
	ErrLedgerUnknownPurchasePoint = fmt.Errorf("%w: purchase point does not exist", ErrInvalidLedgerEntry)
	ErrLedgerDate                 = fmt.Errorf("%w: date is not YYYY-MM-DD", ErrInvalidLedgerEntry)
	ErrLedgerDescription          = fmt.Errorf("%w: description is empty", ErrInvalidLedgerEntry)
	ErrLedgerDescriptionLength    = fmt.Errorf("%w: description is too long", ErrInvalidLedgerEntry)
	ErrLedgerDebit                = fmt.Errorf("%w: debit is negative or not a number", ErrInvalidLedgerEntry)
	ErrLedgerCredit               = fmt.Errorf("%w: credit is negative or not a number", ErrInvalidLedgerEntry)
	ErrLedgerAmount               = fmt.Errorf("%w: debit and credit are both zero", ErrInvalidLedgerEntry)
	ErrLedgerNoReceiptNotes       = fmt.Errorf("%w: no receipt notes for the date and purchase point", ErrInvalidLedgerEntry)
	ErrLedgerNoReceiptItems       = fmt.Errorf("%w: the receipt notes of the date and purchase point have no items", ErrInvalidLedgerEntry)
	ErrLedgerAutomaticExists      = fmt.Errorf("%w: an automatic entry for the date and purchase point exists", ErrInvalidLedgerEntry)
)

// MaxLedgerDescription is the longest description ("Opis knjizenja") in
// characters (runes).
const MaxLedgerDescription = 200

// LedgerEntry is one posting in the turnover ledger (KEP, knjiga evidencije
// prometa) of a purchase point. An automatic entry ("Automatska obrada
// podataka za KEP") takes its description and debit from that day's receipt
// notes of the point; there is at most one per point and day.
type LedgerEntry struct {
	ID              int64 `json:"id"`
	PurchasePointID int64 `json:"purchasePointId"`
	// PurchasePointName is read-only (joined).
	PurchasePointName string `json:"purchasePointName"`
	// Date ("Datum knjizenja") is YYYY-MM-DD.
	Date string `json:"date"`
	// Description ("Opis knjizenja").
	Description string `json:"description"`
	// Debit ("Zaduzenje") and Credit ("Razduzenje"), >= 0, 2 decimals.
	Debit     float64 `json:"debit"`
	Credit    float64 `json:"credit"`
	Automatic bool    `json:"automatic"`
}

const ledgerSelect = `SELECT e.id, e.purchase_point_id, p.name, e.date, e.description,
	e.debit, e.credit, e.automatic
	FROM turnover_ledger e
	JOIN purchase_points p ON p.id = e.purchase_point_id`

func (e *LedgerEntry) scanArgs() []any {
	return []any{&e.ID, &e.PurchasePointID, &e.PurchasePointName, &e.Date, &e.Description,
		&e.Debit, &e.Credit, &e.Automatic}
}

// checkLedgerPurchasePoint returns ErrLedgerPurchasePoint or
// ErrLedgerUnknownPurchasePoint (wrapped) unless the purchase point id exists.
func checkLedgerPurchasePoint(ctx context.Context, q querier, id int64) error {
	if id <= 0 {
		return ErrLedgerPurchasePoint
	}
	if ok, err := exists(ctx, q, "SELECT 1 FROM purchase_points WHERE id = ?", id); err != nil {
		return fmt.Errorf("checking purchase point %d: %w", id, err)
	} else if !ok {
		return fmt.Errorf("purchase point %d: %w", id, ErrLedgerUnknownPurchasePoint)
	}
	return nil
}

// automaticLedgerValues computes an automatic entry from the receipt notes
// of point dated date: debit is the value of all their items with VAT (per
// item as in DailyReceiptReport and SupplierBalance), the description names
// the notes (the first and last by id when there are several).
func automaticLedgerValues(ctx context.Context, q querier, point int64, date string) (description string, debit float64, err error) {
	rows, err := q.QueryContext(ctx, `
		SELECT n.id, n.number, i.net, i.price, i.vat_rate
		FROM receipt_notes n
		LEFT JOIN receipt_note_items i ON i.receipt_note_id = n.id
		WHERE n.purchase_point_id = ? AND n.date = ?
		ORDER BY n.id, i.id`, point, date)
	if err != nil {
		return "", 0, fmt.Errorf("reading receipt notes for the ledger: %w", err)
	}
	defer rows.Close()

	var numbers []string
	lastID := int64(0)
	hasItems := false
	for rows.Next() {
		var (
			id                  int64
			number              string
			net, price, vatRate sql.NullFloat64
		)
		if err := rows.Scan(&id, &number, &net, &price, &vatRate); err != nil {
			return "", 0, fmt.Errorf("scanning receipt note item for the ledger: %w", err)
		}
		if id != lastID {
			numbers = append(numbers, number)
			lastID = id
		}
		if !net.Valid { // a note without items
			continue
		}
		hasItems = true
		_, _, total := itemAmounts(net.Float64, price.Float64, vatRate.Float64)
		debit = round2(debit + total)
	}
	if err := rows.Err(); err != nil {
		return "", 0, fmt.Errorf("reading receipt notes for the ledger: %w", err)
	}
	if len(numbers) == 0 {
		return "", 0, fmt.Errorf("ledger %d on %s: %w", point, date, ErrLedgerNoReceiptNotes)
	}
	if !hasItems {
		return "", 0, fmt.Errorf("ledger %d on %s: %w", point, date, ErrLedgerNoReceiptItems)
	}
	if len(numbers) == 1 {
		description = "Otkup po prijemnom listu " + numbers[0]
	} else {
		description = "Otkup po prijemnim listovima " + numbers[0] + " – " + numbers[len(numbers)-1]
	}
	return description, debit, nil
}

// validateLedgerEntry trims, rounds and checks e in the order the screen
// reports errors. An automatic entry gets its description, debit and credit
// from the receipt notes (see automaticLedgerValues); e.ID is excluded from
// the check for another automatic entry on the same day.
func validateLedgerEntry(ctx context.Context, q querier, e LedgerEntry) (LedgerEntry, error) {
	e.Date = strings.TrimSpace(e.Date)
	e.Description = strings.TrimSpace(e.Description)

	if err := checkLedgerPurchasePoint(ctx, q, e.PurchasePointID); err != nil {
		return e, err
	}
	if !validDate(e.Date) {
		return e, fmt.Errorf("ledger date %q: %w", e.Date, ErrLedgerDate)
	}
	if e.Automatic {
		description, debit, err := automaticLedgerValues(ctx, q, e.PurchasePointID, e.Date)
		if err != nil {
			return e, err
		}
		if ok, err := exists(ctx, q, `SELECT 1 FROM turnover_ledger
			WHERE purchase_point_id = ? AND date = ? AND automatic = 1 AND id <> ?`,
			e.PurchasePointID, e.Date, e.ID); err != nil {
			return e, fmt.Errorf("checking automatic ledger entries: %w", err)
		} else if ok {
			return e, fmt.Errorf("ledger %d on %s: %w", e.PurchasePointID, e.Date, ErrLedgerAutomaticExists)
		}
		e.Description, e.Debit, e.Credit = description, debit, 0
		return e, nil
	}
	if e.Description == "" {
		return e, ErrLedgerDescription
	}
	if utf8.RuneCountInString(e.Description) > MaxLedgerDescription {
		return e, ErrLedgerDescriptionLength
	}
	if !validAmount(e.Debit) {
		return e, ErrLedgerDebit
	}
	if !validAmount(e.Credit) {
		return e, ErrLedgerCredit
	}
	e.Debit, e.Credit = round2(e.Debit), round2(e.Credit)
	if e.Debit == 0 && e.Credit == 0 {
		return e, ErrLedgerAmount
	}
	return e, nil
}

func getLedgerEntry(ctx context.Context, q querier, id int64) (LedgerEntry, error) {
	var e LedgerEntry
	err := q.QueryRowContext(ctx, ledgerSelect+" WHERE e.id = ?", id).Scan(e.scanArgs()...)
	if errors.Is(err, sql.ErrNoRows) {
		return LedgerEntry{}, fmt.Errorf("ledger entry %d: %w", id, ErrNotFound)
	}
	if err != nil {
		return LedgerEntry{}, fmt.Errorf("reading ledger entry %d: %w", id, err)
	}
	return e, nil
}

// ListLedgerEntries returns the entries of the purchase point with id,
// oldest first (by date, then id). It returns ErrLedgerPurchasePoint or
// ErrLedgerUnknownPurchasePoint (wrapped).
func (db *DB) ListLedgerEntries(ctx context.Context, purchasePointID int64) ([]LedgerEntry, error) {
	if err := checkLedgerPurchasePoint(ctx, db.sql, purchasePointID); err != nil {
		return nil, err
	}
	rows, err := db.sql.QueryContext(ctx, ledgerSelect+" WHERE e.purchase_point_id = ? ORDER BY e.date, e.id", purchasePointID)
	if err != nil {
		return nil, fmt.Errorf("listing ledger entries: %w", err)
	}
	defer rows.Close()

	list := []LedgerEntry{}
	for rows.Next() {
		var e LedgerEntry
		if err := rows.Scan(e.scanArgs()...); err != nil {
			return nil, fmt.Errorf("scanning ledger entry: %w", err)
		}
		list = append(list, e)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing ledger entries: %w", err)
	}
	return list, nil
}

func insertLedgerEntry(ctx context.Context, q querier, e LedgerEntry) (int64, error) {
	e.ID = 0
	e, err := validateLedgerEntry(ctx, q, e)
	if err != nil {
		return 0, err
	}
	var id int64
	err = q.QueryRowContext(ctx, `
		INSERT INTO turnover_ledger (purchase_point_id, date, description, debit, credit, automatic)
		VALUES (?, ?, ?, ?, ?, ?) RETURNING id`,
		e.PurchasePointID, e.Date, e.Description, e.Debit, e.Credit, e.Automatic).Scan(&id)
	if err != nil {
		return 0, fmt.Errorf("creating ledger entry: %w", err)
	}
	return id, nil
}

// CreateLedgerEntry validates and inserts e (e.ID is ignored) and returns it
// as stored, with the purchase point's name. An automatic entry is computed
// from the receipt notes. It returns an ErrInvalidLedgerEntry error on bad
// input.
func (db *DB) CreateLedgerEntry(ctx context.Context, e LedgerEntry) (LedgerEntry, error) {
	// BEGIN IMMEDIATE: the receipt notes and the one-automatic-entry check
	// can't change before the insert.
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return LedgerEntry{}, fmt.Errorf("creating ledger entry: %w", err)
	}
	defer tx.Rollback()

	id, err := insertLedgerEntry(ctx, tx, e)
	if err != nil {
		return LedgerEntry{}, err
	}
	saved, err := getLedgerEntry(ctx, tx, id)
	if err != nil {
		return LedgerEntry{}, err
	}
	if err := tx.Commit(); err != nil {
		return LedgerEntry{}, fmt.Errorf("creating ledger entry: %w", err)
	}
	return saved, nil
}

// UpdateLedgerEntry replaces the entry with e.ID; an automatic entry is
// computed from the receipt notes again. It returns ErrNotFound first, then
// the same errors as CreateLedgerEntry.
func (db *DB) UpdateLedgerEntry(ctx context.Context, e LedgerEntry) (LedgerEntry, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return LedgerEntry{}, fmt.Errorf("updating ledger entry: %w", err)
	}
	defer tx.Rollback()

	if ok, err := exists(ctx, tx, "SELECT 1 FROM turnover_ledger WHERE id = ?", e.ID); err != nil {
		return LedgerEntry{}, fmt.Errorf("checking ledger entry %d: %w", e.ID, err)
	} else if !ok {
		return LedgerEntry{}, fmt.Errorf("ledger entry %d: %w", e.ID, ErrNotFound)
	}
	e, err = validateLedgerEntry(ctx, tx, e)
	if err != nil {
		return LedgerEntry{}, err
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE turnover_ledger SET
			purchase_point_id = ?, date = ?, description = ?, debit = ?, credit = ?, automatic = ?,
			updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		WHERE id = ?`,
		e.PurchasePointID, e.Date, e.Description, e.Debit, e.Credit, e.Automatic, e.ID); err != nil {
		return LedgerEntry{}, fmt.Errorf("updating ledger entry %d: %w", e.ID, err)
	}
	saved, err := getLedgerEntry(ctx, tx, e.ID)
	if err != nil {
		return LedgerEntry{}, err
	}
	if err := tx.Commit(); err != nil {
		return LedgerEntry{}, fmt.Errorf("updating ledger entry %d: %w", e.ID, err)
	}
	return saved, nil
}

// DeleteLedgerEntry removes the entry with id, or returns ErrNotFound.
func (db *DB) DeleteLedgerEntry(ctx context.Context, id int64) error {
	res, err := db.sql.ExecContext(ctx, "DELETE FROM turnover_ledger WHERE id = ?", id)
	if err != nil {
		return fmt.Errorf("deleting ledger entry %d: %w", id, err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return fmt.Errorf("deleting ledger entry %d: %w", id, err)
	}
	if n == 0 {
		return fmt.Errorf("ledger entry %d: %w", id, ErrNotFound)
	}
	return nil
}

// SeedLedgerEntries inserts list in order, through the same checks as
// CreateLedgerEntry (automatic entries are computed from the receipt notes),
// if, and only if, the turnover_ledger table is empty, in one transaction.
// It reports whether it inserted anything.
func (db *DB) SeedLedgerEntries(ctx context.Context, list []LedgerEntry) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding ledger entries: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM turnover_ledger").Scan(&n); err != nil {
		return false, fmt.Errorf("counting ledger entries: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, e := range list {
		if _, err := insertLedgerEntry(ctx, tx, e); err != nil {
			return false, fmt.Errorf("seeding ledger entry %s %q: %w", e.Date, e.Description, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding ledger entries: %w", err)
	}
	return len(list) > 0, nil
}
