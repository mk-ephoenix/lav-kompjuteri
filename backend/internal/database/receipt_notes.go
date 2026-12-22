package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"
)

// Receipt note payment types ("Tip isplate").
const (
	PaymentTypeTransfer = "transfer"
	PaymentTypeGoods    = "goods"
	PaymentTypeCash     = "cash"
)

// Receipt note validation errors; each wraps ErrInvalidReceiptNote.
var (
	ErrInvalidReceiptNote  = errors.New("invalid receipt note")
	ErrNotePurchasePoint   = fmt.Errorf("%w: purchase point is missing", ErrInvalidReceiptNote)
	ErrNoteNumberEmpty     = fmt.Errorf("%w: number is empty", ErrInvalidReceiptNote)
	ErrDuplicateNoteNumber = fmt.Errorf("%w: number already exists", ErrInvalidReceiptNote)
	ErrNoteDate            = fmt.Errorf("%w: date is not YYYY-MM-DD", ErrInvalidReceiptNote)
	ErrNoteSupplierEmpty   = fmt.Errorf("%w: supplier code is empty", ErrInvalidReceiptNote)
	ErrUnknownSupplier     = fmt.Errorf("%w: supplier does not exist", ErrInvalidReceiptNote)
	ErrNotePaymentDays     = fmt.Errorf("%w: payment days are negative", ErrInvalidReceiptNote)
	ErrNotePaymentType     = fmt.Errorf("%w: unknown payment type", ErrInvalidReceiptNote)
)

// Receipt note item validation errors; each wraps ErrInvalidReceiptNoteItem.
// ErrItemNoteMissing is not ErrNotFound: that one means the item itself.
var (
	ErrInvalidReceiptNoteItem = errors.New("invalid receipt note item")
	ErrItemNoteMissing        = fmt.Errorf("%w: receipt note does not exist", ErrInvalidReceiptNoteItem)
	ErrItemFruit              = fmt.Errorf("%w: fruit is missing", ErrInvalidReceiptNoteItem)
	ErrItemPackaging          = fmt.Errorf("%w: packaging is missing", ErrInvalidReceiptNoteItem)
	ErrItemPackagingWeight    = fmt.Errorf("%w: packaging weight is negative or not a number", ErrInvalidReceiptNoteItem)
	ErrItemPrice              = fmt.Errorf("%w: price is negative or not a number", ErrInvalidReceiptNoteItem)
	ErrItemGross              = fmt.Errorf("%w: gross is negative or not a number", ErrInvalidReceiptNoteItem)
	ErrItemNet                = fmt.Errorf("%w: net is negative or not a number", ErrInvalidReceiptNoteItem)
	ErrItemCount              = fmt.Errorf("%w: packaging count is negative", ErrInvalidReceiptNoteItem)
)

// ReceiptNote is a receipt note (prijemni list): fruit received from one
// supplier at one purchase point on one day. Suppliers are stored by their
// internal id and passed in and out by code, so a changed code follows.
type ReceiptNote struct {
	ID int64 `json:"id"`
	// Number ("Broj dokumenta"), unique, e.g. "9525/1" or "99".
	Number          string `json:"number"`
	PurchasePointID int64  `json:"purchasePointId"`
	// PurchasePointName is read-only (joined).
	PurchasePointName string `json:"purchasePointName"`
	// Date is YYYY-MM-DD.
	Date         string `json:"date"`
	SupplierCode string `json:"supplierCode"`
	// SupplierName is read-only (joined).
	SupplierName string `json:"supplierName"`
	// PaymentDays ("Rok isplate") in days.
	PaymentDays int `json:"paymentDays"`
	// PaymentType ("Tip isplate"): "transfer", "goods" or "cash".
	PaymentType string `json:"paymentType"`
	Note        string `json:"note"`
}

// ReceiptNoteItem is one line of a receipt note: a fruit in one packaging.
type ReceiptNoteItem struct {
	ID            int64 `json:"id"`
	ReceiptNoteID int64 `json:"receiptNoteId"`
	FruitID       int64 `json:"fruitId"`
	// FruitName is read-only (joined).
	FruitName   string `json:"fruitName"`
	PackagingID int64  `json:"packagingId"`
	// PackagingName is read-only (joined).
	PackagingName string `json:"packagingName"`
	// PackagingWeight ("Tezina") of one empty packaging in grams.
	PackagingWeight float64 `json:"packagingWeight"`
	Price           float64 `json:"price"`
	Gross           float64 `json:"gross"`
	Net             float64 `json:"net"`
	// VATRate is read-only: copied from the fruit when the item is saved.
	VATRate     float64 `json:"vatRate"`
	NewReceived int     `json:"newReceived"`
	NewIssued   int     `json:"newIssued"`
	OldReceived int     `json:"oldReceived"`
	OldIssued   int     `json:"oldIssued"`
}

// DailyReceiptRow is one receipt note in the daily report.
type DailyReceiptRow struct {
	ID     int64  `json:"id"`
	Number string `json:"number"`
	Date   string `json:"date"`
	// Base is the value without VAT, VAT the tax, Total both.
	Base float64 `json:"base"`
	// VATRate is the highest item rate of the note (0 without items).
	VATRate float64 `json:"vatRate"`
	VAT     float64 `json:"vat"`
	Total   float64 `json:"total"`
}

// SupplierBalance sums a supplier's receipt notes and payments.
type SupplierBalance struct {
	// GoodsValue is the value of all received goods, with VAT.
	GoodsValue    float64 `json:"goodsValue"`
	FinancialPaid float64 `json:"financialPaid"`
	GoodsPaid     float64 `json:"goodsPaid"`
	// Balance = GoodsValue - FinancialPaid - GoodsPaid.
	Balance              float64 `json:"balance"`
	PackagingReceivedNew int     `json:"packagingReceivedNew"`
	PackagingReceivedOld int     `json:"packagingReceivedOld"`
	PackagingIssuedNew   int     `json:"packagingIssuedNew"`
	PackagingIssuedOld   int     `json:"packagingIssuedOld"`
}

// ReceiptNoteSeed is a receipt note with its items, for SeedReceiptNotes.
type ReceiptNoteSeed struct {
	Note  ReceiptNote
	Items []ReceiptNoteItem
}

// querier is what *sql.DB and *sql.Tx have in common.
type querier interface {
	ExecContext(ctx context.Context, query string, args ...any) (sql.Result, error)
	QueryContext(ctx context.Context, query string, args ...any) (*sql.Rows, error)
	QueryRowContext(ctx context.Context, query string, args ...any) *sql.Row
}

// itemAmounts returns the value without VAT, the VAT and the total of an item.
func itemAmounts(net, price, vatRate float64) (base, vat, total float64) {
	base = round2(net * price)
	vat = round2(base * vatRate / 100)
	return base, vat, round2(base + vat)
}

func validDate(s string) bool {
	_, err := time.Parse(time.DateOnly, s)
	return err == nil
}

// exists reports whether query (SELECT 1 ... ) returns a row.
func exists(ctx context.Context, q querier, query string, args ...any) (bool, error) {
	var one int
	err := q.QueryRowContext(ctx, query, args...).Scan(&one)
	if errors.Is(err, sql.ErrNoRows) {
		return false, nil
	}
	return err == nil, err
}

// validateNote trims n and checks it in the order the screen reports errors.
// It returns the supplier's internal id.
func validateNote(ctx context.Context, q querier, n ReceiptNote) (ReceiptNote, int64, error) {
	n.Number = strings.TrimSpace(n.Number)
	n.Date = strings.TrimSpace(n.Date)
	n.SupplierCode = strings.TrimSpace(n.SupplierCode)
	n.PaymentType = strings.TrimSpace(n.PaymentType)
	n.Note = strings.TrimSpace(n.Note)

	if n.PurchasePointID <= 0 {
		return n, 0, ErrNotePurchasePoint
	}
	if ok, err := exists(ctx, q, "SELECT 1 FROM purchase_points WHERE id = ?", n.PurchasePointID); err != nil {
		return n, 0, fmt.Errorf("checking purchase point %d: %w", n.PurchasePointID, err)
	} else if !ok {
		return n, 0, fmt.Errorf("purchase point %d: %w", n.PurchasePointID, ErrNotePurchasePoint)
	}
	if n.Number == "" {
		return n, 0, ErrNoteNumberEmpty
	}
	if ok, err := exists(ctx, q, "SELECT 1 FROM receipt_notes WHERE number = ? AND id <> ?", n.Number, n.ID); err != nil {
		return n, 0, fmt.Errorf("checking receipt note number %q: %w", n.Number, err)
	} else if ok {
		return n, 0, fmt.Errorf("receipt note %q: %w", n.Number, ErrDuplicateNoteNumber)
	}
	if !validDate(n.Date) {
		return n, 0, fmt.Errorf("receipt note date %q: %w", n.Date, ErrNoteDate)
	}
	supplierID, err := supplierID(ctx, q, n.SupplierCode)
	if err != nil {
		return n, 0, err
	}
	if n.PaymentDays < 0 {
		return n, 0, ErrNotePaymentDays
	}
	switch n.PaymentType {
	case PaymentTypeTransfer, PaymentTypeGoods, PaymentTypeCash:
	default:
		return n, 0, fmt.Errorf("payment type %q: %w", n.PaymentType, ErrNotePaymentType)
	}
	return n, supplierID, nil
}

// supplierID returns the internal id of the supplier with code
// (ErrNoteSupplierEmpty or ErrUnknownSupplier otherwise).
func supplierID(ctx context.Context, q querier, code string) (int64, error) {
	if code == "" {
		return 0, ErrNoteSupplierEmpty
	}
	var id int64
	err := q.QueryRowContext(ctx, "SELECT id FROM suppliers WHERE code = ?", code).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		return 0, fmt.Errorf("supplier %q: %w", code, ErrUnknownSupplier)
	}
	if err != nil {
		return 0, fmt.Errorf("finding supplier %q: %w", code, err)
	}
	return id, nil
}

// validateItem rounds it and checks it in the order the screen reports
// errors. It returns the fruit's VAT rate.
func validateItem(ctx context.Context, q querier, it ReceiptNoteItem) (ReceiptNoteItem, float64, error) {
	if ok, err := exists(ctx, q, "SELECT 1 FROM receipt_notes WHERE id = ?", it.ReceiptNoteID); err != nil {
		return it, 0, fmt.Errorf("checking receipt note %d: %w", it.ReceiptNoteID, err)
	} else if !ok {
		return it, 0, fmt.Errorf("receipt note %d: %w", it.ReceiptNoteID, ErrItemNoteMissing)
	}
	var vatRate float64
	err := q.QueryRowContext(ctx, "SELECT vat_rate FROM fruits WHERE id = ?", it.FruitID).Scan(&vatRate)
	if errors.Is(err, sql.ErrNoRows) {
		return it, 0, fmt.Errorf("fruit %d: %w", it.FruitID, ErrItemFruit)
	}
	if err != nil {
		return it, 0, fmt.Errorf("finding fruit %d: %w", it.FruitID, err)
	}
	if ok, err := exists(ctx, q, "SELECT 1 FROM packaging WHERE id = ?", it.PackagingID); err != nil {
		return it, 0, fmt.Errorf("checking packaging %d: %w", it.PackagingID, err)
	} else if !ok {
		return it, 0, fmt.Errorf("packaging %d: %w", it.PackagingID, ErrItemPackaging)
	}
	for _, f := range []struct {
		v   *float64
		err error
	}{
		{&it.PackagingWeight, ErrItemPackagingWeight},
		{&it.Price, ErrItemPrice},
		{&it.Gross, ErrItemGross},
		{&it.Net, ErrItemNet},
	} {
		if !validAmount(*f.v) {
			return it, 0, f.err
		}
		*f.v = round2(*f.v)
	}
	if it.NewReceived < 0 || it.NewIssued < 0 || it.OldReceived < 0 || it.OldIssued < 0 {
		return it, 0, ErrItemCount
	}
	return it, vatRate, nil
}

const receiptNoteSelect = `SELECT n.id, n.number, n.purchase_point_id, p.name, n.date,
	s.code, s.name, n.payment_days, n.payment_type, n.note
	FROM receipt_notes n
	JOIN purchase_points p ON p.id = n.purchase_point_id
	JOIN suppliers s ON s.id = n.supplier_id`

func (n *ReceiptNote) scanArgs() []any {
	return []any{&n.ID, &n.Number, &n.PurchasePointID, &n.PurchasePointName, &n.Date,
		&n.SupplierCode, &n.SupplierName, &n.PaymentDays, &n.PaymentType, &n.Note}
}

const receiptNoteItemSelect = `SELECT i.id, i.receipt_note_id, i.fruit_id, f.name,
	i.packaging_id, k.name, i.packaging_weight, i.price, i.gross, i.net, i.vat_rate,
	i.new_received, i.new_issued, i.old_received, i.old_issued
	FROM receipt_note_items i
	JOIN fruits f ON f.id = i.fruit_id
	JOIN packaging k ON k.id = i.packaging_id`

func (it *ReceiptNoteItem) scanArgs() []any {
	return []any{&it.ID, &it.ReceiptNoteID, &it.FruitID, &it.FruitName,
		&it.PackagingID, &it.PackagingName, &it.PackagingWeight, &it.Price, &it.Gross, &it.Net, &it.VATRate,
		&it.NewReceived, &it.NewIssued, &it.OldReceived, &it.OldIssued}
}

func getReceiptNote(ctx context.Context, q querier, id int64) (ReceiptNote, error) {
	var n ReceiptNote
	err := q.QueryRowContext(ctx, receiptNoteSelect+" WHERE n.id = ?", id).Scan(n.scanArgs()...)
	if errors.Is(err, sql.ErrNoRows) {
		return ReceiptNote{}, fmt.Errorf("receipt note %d: %w", id, ErrNotFound)
	}
	if err != nil {
		return ReceiptNote{}, fmt.Errorf("reading receipt note %d: %w", id, err)
	}
	return n, nil
}

func getReceiptNoteItem(ctx context.Context, q querier, id int64) (ReceiptNoteItem, error) {
	var it ReceiptNoteItem
	err := q.QueryRowContext(ctx, receiptNoteItemSelect+" WHERE i.id = ?", id).Scan(it.scanArgs()...)
	if errors.Is(err, sql.ErrNoRows) {
		return ReceiptNoteItem{}, fmt.Errorf("receipt note item %d: %w", id, ErrNotFound)
	}
	if err != nil {
		return ReceiptNoteItem{}, fmt.Errorf("reading receipt note item %d: %w", id, err)
	}
	return it, nil
}

// ListReceiptNotes returns all receipt notes, newest first.
func (db *DB) ListReceiptNotes(ctx context.Context) ([]ReceiptNote, error) {
	rows, err := db.sql.QueryContext(ctx, receiptNoteSelect+" ORDER BY n.id DESC")
	if err != nil {
		return nil, fmt.Errorf("listing receipt notes: %w", err)
	}
	defer rows.Close()

	list := []ReceiptNote{}
	for rows.Next() {
		var n ReceiptNote
		if err := rows.Scan(n.scanArgs()...); err != nil {
			return nil, fmt.Errorf("scanning receipt note: %w", err)
		}
		list = append(list, n)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing receipt notes: %w", err)
	}
	return list, nil
}

// ListReceiptNoteItems returns the items of the receipt note noteID ordered
// by id (empty if the note has none or does not exist).
func (db *DB) ListReceiptNoteItems(ctx context.Context, noteID int64) ([]ReceiptNoteItem, error) {
	rows, err := db.sql.QueryContext(ctx, receiptNoteItemSelect+" WHERE i.receipt_note_id = ? ORDER BY i.id", noteID)
	if err != nil {
		return nil, fmt.Errorf("listing receipt note items: %w", err)
	}
	defer rows.Close()

	list := []ReceiptNoteItem{}
	for rows.Next() {
		var it ReceiptNoteItem
		if err := rows.Scan(it.scanArgs()...); err != nil {
			return nil, fmt.Errorf("scanning receipt note item: %w", err)
		}
		list = append(list, it)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing receipt note items: %w", err)
	}
	return list, nil
}

// NextReceiptNoteNumber suggests the number for a new receipt note: the
// largest leading number of all existing numbers + 1 ("9536/2" counts as
// 9536, "99" as 99), e.g. "9537". The user adds "/<purchase point>" by hand.
func (db *DB) NextReceiptNoteNumber(ctx context.Context) (string, error) {
	return nextLeadingNumber(ctx, db.sql, "SELECT number FROM receipt_notes", "receipt note numbers")
}

// nextLeadingNumber returns the largest leading number of the text values
// query returns, + 1 ("9536/2" counts as 9536, "99" as 99; "1" if none).
// Values without leading digits, or too long for int64, are ignored. what
// names the values in errors.
func nextLeadingNumber(ctx context.Context, q querier, query, what string) (string, error) {
	rows, err := q.QueryContext(ctx, query)
	if err != nil {
		return "", fmt.Errorf("reading %s: %w", what, err)
	}
	defer rows.Close()

	var highest int64
	for rows.Next() {
		var number string
		if err := rows.Scan(&number); err != nil {
			return "", fmt.Errorf("scanning %s: %w", what, err)
		}
		end := 0
		for end < len(number) && number[end] >= '0' && number[end] <= '9' {
			end++
		}
		if n, err := strconv.ParseInt(number[:end], 10, 64); err == nil && n > highest {
			highest = n
		}
	}
	if err := rows.Err(); err != nil {
		return "", fmt.Errorf("reading %s: %w", what, err)
	}
	return strconv.FormatInt(highest+1, 10), nil
}

func insertReceiptNote(ctx context.Context, q querier, n ReceiptNote) (int64, error) {
	n, supplierID, err := validateNote(ctx, q, n)
	if err != nil {
		return 0, err
	}
	var id int64
	err = q.QueryRowContext(ctx, `
		INSERT INTO receipt_notes (number, purchase_point_id, date, supplier_id, payment_days, payment_type, note)
		VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id`,
		n.Number, n.PurchasePointID, n.Date, supplierID, n.PaymentDays, n.PaymentType, n.Note).Scan(&id)
	if err != nil {
		return 0, fmt.Errorf("creating receipt note %q: %w", n.Number, err)
	}
	return id, nil
}

// CreateReceiptNote validates and inserts n (n.ID is ignored) and returns it
// as stored, with the joined names. It returns an ErrInvalidReceiptNote error
// on bad input.
func (db *DB) CreateReceiptNote(ctx context.Context, n ReceiptNote) (ReceiptNote, error) {
	// The transaction starts with BEGIN IMMEDIATE, so checks and insert can't race.
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return ReceiptNote{}, fmt.Errorf("creating receipt note: %w", err)
	}
	defer tx.Rollback()

	n.ID = 0
	id, err := insertReceiptNote(ctx, tx, n)
	if err != nil {
		return ReceiptNote{}, err
	}
	saved, err := getReceiptNote(ctx, tx, id)
	if err != nil {
		return ReceiptNote{}, err
	}
	if err := tx.Commit(); err != nil {
		return ReceiptNote{}, fmt.Errorf("creating receipt note: %w", err)
	}
	return saved, nil
}

// UpdateReceiptNote replaces the receipt note with n.ID. It returns
// ErrNotFound or an ErrInvalidReceiptNote error (wrapped).
func (db *DB) UpdateReceiptNote(ctx context.Context, n ReceiptNote) (ReceiptNote, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return ReceiptNote{}, fmt.Errorf("updating receipt note: %w", err)
	}
	defer tx.Rollback()

	if ok, err := exists(ctx, tx, "SELECT 1 FROM receipt_notes WHERE id = ?", n.ID); err != nil {
		return ReceiptNote{}, fmt.Errorf("checking receipt note %d: %w", n.ID, err)
	} else if !ok {
		return ReceiptNote{}, fmt.Errorf("receipt note %d: %w", n.ID, ErrNotFound)
	}
	n, supplierID, err := validateNote(ctx, tx, n)
	if err != nil {
		return ReceiptNote{}, err
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE receipt_notes SET
			number = ?, purchase_point_id = ?, date = ?, supplier_id = ?,
			payment_days = ?, payment_type = ?, note = ?,
			updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		WHERE id = ?`,
		n.Number, n.PurchasePointID, n.Date, supplierID, n.PaymentDays, n.PaymentType, n.Note, n.ID); err != nil {
		return ReceiptNote{}, fmt.Errorf("updating receipt note %d: %w", n.ID, err)
	}
	saved, err := getReceiptNote(ctx, tx, n.ID)
	if err != nil {
		return ReceiptNote{}, err
	}
	if err := tx.Commit(); err != nil {
		return ReceiptNote{}, fmt.Errorf("updating receipt note %d: %w", n.ID, err)
	}
	return saved, nil
}

// DeleteReceiptNote removes the receipt note with id and its items. It
// returns ErrNotFound, or an *ItemOnPalletError (the first such item's
// pallet) if one of its items is on a pallet.
func (db *DB) DeleteReceiptNote(ctx context.Context, id int64) error {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("deleting receipt note %d: %w", id, err)
	}
	defer tx.Rollback()

	var (
		itemID int64
		pallet string
	)
	err = tx.QueryRowContext(ctx, `
		SELECT i.id, p.number
		FROM receipt_note_items i
		JOIN pallet_items pi ON pi.receipt_note_item_id = i.id
		JOIN pallets p ON p.id = pi.pallet_id
		WHERE i.receipt_note_id = ?
		ORDER BY i.id LIMIT 1`, id).Scan(&itemID, &pallet)
	switch {
	case err == nil:
		return &ItemOnPalletError{ItemID: itemID, PalletNumber: pallet}
	case !errors.Is(err, sql.ErrNoRows):
		return fmt.Errorf("checking pallets of receipt note %d: %w", id, err)
	}
	res, err := tx.ExecContext(ctx, "DELETE FROM receipt_notes WHERE id = ?", id)
	if err != nil {
		return fmt.Errorf("deleting receipt note %d: %w", id, err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return fmt.Errorf("deleting receipt note %d: %w", id, err)
	}
	if n == 0 {
		return fmt.Errorf("receipt note %d: %w", id, ErrNotFound)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("deleting receipt note %d: %w", id, err)
	}
	return nil
}

func insertReceiptNoteItem(ctx context.Context, q querier, it ReceiptNoteItem) (int64, error) {
	it, vatRate, err := validateItem(ctx, q, it)
	if err != nil {
		return 0, err
	}
	var id int64
	err = q.QueryRowContext(ctx, `
		INSERT INTO receipt_note_items (receipt_note_id, fruit_id, packaging_id, packaging_weight,
			price, gross, net, vat_rate, new_received, new_issued, old_received, old_issued)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
		it.ReceiptNoteID, it.FruitID, it.PackagingID, it.PackagingWeight,
		it.Price, it.Gross, it.Net, vatRate, it.NewReceived, it.NewIssued, it.OldReceived, it.OldIssued).Scan(&id)
	if err != nil {
		return 0, fmt.Errorf("creating item of receipt note %d: %w", it.ReceiptNoteID, err)
	}
	return id, nil
}

// CreateReceiptNoteItem validates and inserts it (it.ID and it.VATRate are
// ignored; the rate comes from the fruit) and returns it as stored. It
// returns an ErrInvalidReceiptNoteItem error on bad input.
func (db *DB) CreateReceiptNoteItem(ctx context.Context, it ReceiptNoteItem) (ReceiptNoteItem, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return ReceiptNoteItem{}, fmt.Errorf("creating receipt note item: %w", err)
	}
	defer tx.Rollback()

	id, err := insertReceiptNoteItem(ctx, tx, it)
	if err != nil {
		return ReceiptNoteItem{}, err
	}
	saved, err := getReceiptNoteItem(ctx, tx, id)
	if err != nil {
		return ReceiptNoteItem{}, err
	}
	if err := tx.Commit(); err != nil {
		return ReceiptNoteItem{}, fmt.Errorf("creating receipt note item: %w", err)
	}
	return saved, nil
}

// UpdateReceiptNoteItem replaces the item with it.ID; the item stays on its
// receipt note (it.ReceiptNoteID is ignored) and its VAT rate is taken from
// the fruit again. It returns ErrNotFound or an ErrInvalidReceiptNoteItem
// error (wrapped). An item on a pallet is returned as an *ItemOnPalletError
// together with ErrItemOnFrozenPallet (any change, checked right after
// ErrNotFound) if the pallet is on a freezing, or with ErrItemFruitOnPallet
// if its fruit changes.
func (db *DB) UpdateReceiptNoteItem(ctx context.Context, it ReceiptNoteItem) (ReceiptNoteItem, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return ReceiptNoteItem{}, fmt.Errorf("updating receipt note item: %w", err)
	}
	defer tx.Rollback()

	var oldFruitID int64
	err = tx.QueryRowContext(ctx, "SELECT receipt_note_id, fruit_id FROM receipt_note_items WHERE id = ?", it.ID).Scan(&it.ReceiptNoteID, &oldFruitID)
	if errors.Is(err, sql.ErrNoRows) {
		return ReceiptNoteItem{}, fmt.Errorf("receipt note item %d: %w", it.ID, ErrNotFound)
	}
	if err != nil {
		return ReceiptNoteItem{}, fmt.Errorf("finding receipt note item %d: %w", it.ID, err)
	}
	// An item on a pallet that is on a freezing is read-only.
	var pallet string
	err = tx.QueryRowContext(ctx, `SELECT p.number FROM pallet_items pi JOIN pallets p ON p.id = pi.pallet_id
		WHERE pi.receipt_note_item_id = ? AND p.freezing_id IS NOT NULL`, it.ID).Scan(&pallet)
	switch {
	case err == nil:
		return ReceiptNoteItem{}, fmt.Errorf("%w: %w", ErrItemOnFrozenPallet, &ItemOnPalletError{ItemID: it.ID, PalletNumber: pallet})
	case !errors.Is(err, sql.ErrNoRows):
		return ReceiptNoteItem{}, fmt.Errorf("checking the pallet of receipt note item %d: %w", it.ID, err)
	}
	it, vatRate, err := validateItem(ctx, tx, it)
	if err != nil {
		return ReceiptNoteItem{}, err
	}
	// A pallet holds one fruit, so an item on a pallet keeps its fruit.
	if it.FruitID != oldFruitID {
		if pallet, on, err := itemPallet(ctx, tx, it.ID); err != nil {
			return ReceiptNoteItem{}, err
		} else if on {
			return ReceiptNoteItem{}, fmt.Errorf("%w: %w", ErrItemFruitOnPallet, &ItemOnPalletError{ItemID: it.ID, PalletNumber: pallet})
		}
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE receipt_note_items SET
			fruit_id = ?, packaging_id = ?, packaging_weight = ?, price = ?, gross = ?, net = ?,
			vat_rate = ?, new_received = ?, new_issued = ?, old_received = ?, old_issued = ?,
			updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		WHERE id = ?`,
		it.FruitID, it.PackagingID, it.PackagingWeight, it.Price, it.Gross, it.Net,
		vatRate, it.NewReceived, it.NewIssued, it.OldReceived, it.OldIssued, it.ID); err != nil {
		return ReceiptNoteItem{}, fmt.Errorf("updating receipt note item %d: %w", it.ID, err)
	}
	saved, err := getReceiptNoteItem(ctx, tx, it.ID)
	if err != nil {
		return ReceiptNoteItem{}, err
	}
	if err := tx.Commit(); err != nil {
		return ReceiptNoteItem{}, fmt.Errorf("updating receipt note item %d: %w", it.ID, err)
	}
	return saved, nil
}

// DeleteReceiptNoteItem removes the item with id. It returns ErrNotFound, or
// an *ItemOnPalletError if the item is on a pallet.
func (db *DB) DeleteReceiptNoteItem(ctx context.Context, id int64) error {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("deleting receipt note item %d: %w", id, err)
	}
	defer tx.Rollback()

	if pallet, on, err := itemPallet(ctx, tx, id); err != nil {
		return err
	} else if on {
		return &ItemOnPalletError{ItemID: id, PalletNumber: pallet}
	}
	res, err := tx.ExecContext(ctx, "DELETE FROM receipt_note_items WHERE id = ?", id)
	if err != nil {
		return fmt.Errorf("deleting receipt note item %d: %w", id, err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return fmt.Errorf("deleting receipt note item %d: %w", id, err)
	}
	if n == 0 {
		return fmt.Errorf("receipt note item %d: %w", id, ErrNotFound)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("deleting receipt note item %d: %w", id, err)
	}
	return nil
}

// DailyReceiptReport returns one row per receipt note dated date
// (YYYY-MM-DD, any purchase point), ordered by id. It returns ErrNoteDate
// for a bad date.
func (db *DB) DailyReceiptReport(ctx context.Context, date string) ([]DailyReceiptRow, error) {
	date = strings.TrimSpace(date)
	if !validDate(date) {
		return nil, fmt.Errorf("report date %q: %w", date, ErrNoteDate)
	}
	rows, err := db.sql.QueryContext(ctx, `
		SELECT n.id, n.number, n.date, i.net, i.price, i.vat_rate
		FROM receipt_notes n
		LEFT JOIN receipt_note_items i ON i.receipt_note_id = n.id
		WHERE n.date = ?
		ORDER BY n.id, i.id`, date)
	if err != nil {
		return nil, fmt.Errorf("reading daily receipt report: %w", err)
	}
	defer rows.Close()

	list := []DailyReceiptRow{}
	for rows.Next() {
		var (
			id                  int64
			number, noteDate    string
			net, price, vatRate sql.NullFloat64
		)
		if err := rows.Scan(&id, &number, &noteDate, &net, &price, &vatRate); err != nil {
			return nil, fmt.Errorf("scanning daily receipt row: %w", err)
		}
		if len(list) == 0 || list[len(list)-1].ID != id {
			list = append(list, DailyReceiptRow{ID: id, Number: number, Date: noteDate})
		}
		if !net.Valid { // a note without items
			continue
		}
		row := &list[len(list)-1]
		base, vat, total := itemAmounts(net.Float64, price.Float64, vatRate.Float64)
		row.Base = round2(row.Base + base)
		row.VAT = round2(row.VAT + vat)
		row.Total = round2(row.Total + total)
		row.VATRate = max(row.VATRate, vatRate.Float64)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("reading daily receipt report: %w", err)
	}
	return list, nil
}

// SupplierBalance sums all receipt notes and payments of the supplier with
// code. Žiralno and Gotovina payments count as financial, Robno and Razlika
// u ceni as paid in goods. It returns ErrNoteSupplierEmpty or ErrUnknownSupplier (wrapped).
func (db *DB) SupplierBalance(ctx context.Context, code string) (SupplierBalance, error) {
	// One transaction, so the sums are consistent with each other.
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return SupplierBalance{}, fmt.Errorf("reading supplier balance: %w", err)
	}
	defer tx.Rollback()

	id, err := supplierID(ctx, tx, strings.TrimSpace(code))
	if err != nil {
		return SupplierBalance{}, err
	}

	var b SupplierBalance
	rows, err := tx.QueryContext(ctx, `
		SELECT i.net, i.price, i.vat_rate, i.new_received, i.old_received, i.new_issued, i.old_issued
		FROM receipt_note_items i
		JOIN receipt_notes n ON n.id = i.receipt_note_id
		WHERE n.supplier_id = ?`, id)
	if err != nil {
		return SupplierBalance{}, fmt.Errorf("reading supplier %q items: %w", code, err)
	}
	defer rows.Close()
	for rows.Next() {
		var net, price, vatRate float64
		var newReceived, oldReceived, newIssued, oldIssued int
		if err := rows.Scan(&net, &price, &vatRate, &newReceived, &oldReceived, &newIssued, &oldIssued); err != nil {
			return SupplierBalance{}, fmt.Errorf("scanning supplier %q item: %w", code, err)
		}
		_, _, total := itemAmounts(net, price, vatRate)
		b.GoodsValue = round2(b.GoodsValue + total)
		b.PackagingReceivedNew += newReceived
		b.PackagingReceivedOld += oldReceived
		b.PackagingIssuedNew += newIssued
		b.PackagingIssuedOld += oldIssued
	}
	if err := rows.Err(); err != nil {
		return SupplierBalance{}, fmt.Errorf("reading supplier %q items: %w", code, err)
	}

	err = tx.QueryRowContext(ctx, `
		SELECT total(CASE WHEN kind IN ('transfer', 'cash') THEN amount END),
		       total(CASE WHEN kind IN ('goods', 'price_difference') THEN amount END)
		FROM supplier_payments WHERE supplier_id = ?`, id).Scan(&b.FinancialPaid, &b.GoodsPaid)
	if err != nil {
		return SupplierBalance{}, fmt.Errorf("reading supplier %q payments: %w", code, err)
	}
	b.FinancialPaid = round2(b.FinancialPaid)
	b.GoodsPaid = round2(b.GoodsPaid)
	b.Balance = round2(b.GoodsValue - b.FinancialPaid - b.GoodsPaid)
	return b, nil
}

// SeedReceiptNotes inserts list (notes with their items) in order if, and
// only if, the receipt_notes table is empty, in one transaction. It reports
// whether it inserted anything.
func (db *DB) SeedReceiptNotes(ctx context.Context, list []ReceiptNoteSeed) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding receipt notes: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM receipt_notes").Scan(&n); err != nil {
		return false, fmt.Errorf("counting receipt notes: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, s := range list {
		s.Note.ID = 0
		id, err := insertReceiptNote(ctx, tx, s.Note)
		if err != nil {
			return false, fmt.Errorf("seeding receipt note %q: %w", s.Note.Number, err)
		}
		for _, it := range s.Items {
			it.ReceiptNoteID = id
			if _, err := insertReceiptNoteItem(ctx, tx, it); err != nil {
				return false, fmt.Errorf("seeding item of receipt note %q: %w", s.Note.Number, err)
			}
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding receipt notes: %w", err)
	}
	return len(list) > 0, nil
}
