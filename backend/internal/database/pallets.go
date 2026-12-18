package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"unicode/utf8"
)

// Pallet validation errors; each wraps ErrInvalidPallet.
var (
	ErrPalletFruit         = fmt.Errorf("%w: fruit is missing", ErrInvalidPallet)
	ErrPalletUnknownFruit  = fmt.Errorf("%w: fruit does not exist", ErrInvalidPallet)
	ErrPalletNumberEmpty   = fmt.Errorf("%w: number is empty", ErrInvalidPallet)
	ErrPalletNumberLength  = fmt.Errorf("%w: number is too long", ErrInvalidPallet)
	ErrPalletNumberTaken   = fmt.Errorf("%w: number is taken", ErrInvalidPallet)
	ErrPalletDate          = fmt.Errorf("%w: date is not YYYY-MM-DD", ErrInvalidPallet)
	ErrPalletWeight        = fmt.Errorf("%w: pallet weight is negative or not a number", ErrInvalidPallet)
	ErrPalletFruitHasItems = fmt.Errorf("%w: the fruit of a pallet with items can't change", ErrInvalidPallet)
	ErrPalletPrefix        = fmt.Errorf("%w: number prefix is empty", ErrInvalidPallet)
)

// Pallet item errors.
var (
	// ErrPalletItemNotFound: the receipt note item to put on a pallet
	// doesn't exist.
	ErrPalletItemNotFound = fmt.Errorf("receipt note item: %w", ErrNotFound)
	// ErrPalletItemNotOnPallet: the pallet item to take off doesn't exist.
	ErrPalletItemNotOnPallet = errors.New("item is not on a pallet")
	// ErrPalletItemFruit: the item is of another fruit than the pallet.
	ErrPalletItemFruit = errors.New("item is of another fruit than the pallet")
	// ErrItemOnPallet: the receipt note item is on a pallet (see
	// ItemOnPalletError). It wraps ErrInUse.
	ErrItemOnPallet = fmt.Errorf("receipt note item is on a pallet: %w", ErrInUse)
	// ErrItemFruitOnPallet: the fruit of a receipt note item on a pallet
	// can't change; returned together with an *ItemOnPalletError.
	ErrItemFruitOnPallet = errors.New("the fruit of an item on a pallet can't change")
	// ErrItemOnFrozenPallet: a receipt note item on a pallet that is on a
	// freezing can't change at all; returned together with an
	// *ItemOnPalletError.
	ErrItemOnFrozenPallet = errors.New("the item is on a pallet that is on a freezing")
)

// MaxPalletNumber is the longest pallet number ("Broj paletnog lista") in
// characters (runes).
const MaxPalletNumber = 20

// ItemOnPalletError is returned when a receipt note item (or a note with
// such an item) is on a pallet and can't be deleted, have its fruit changed
// or go on another pallet. PalletNumber is the pallet's number. It wraps
// ErrItemOnPallet.
type ItemOnPalletError struct {
	ItemID       int64
	PalletNumber string
}

func (e *ItemOnPalletError) Error() string {
	return fmt.Sprintf("receipt note item %d is on pallet %q", e.ItemID, e.PalletNumber)
}

func (e *ItemOnPalletError) Unwrap() error { return ErrItemOnPallet }

// Pallet is a pallet sheet (paletni list): one pallet of one fruit, filled
// with receipt note items. Its masses are computed from the items, so they
// follow later changes of the receipt notes.
type Pallet struct {
	ID int64 `json:"id"`
	// Number ("Broj paletnog lista") is unique (ignoring case, Unicode), at most
	// MaxPalletNumber characters.
	Number string `json:"number"`
	// Date is YYYY-MM-DD.
	Date    string `json:"date"`
	FruitID int64  `json:"fruitId"`
	// FruitName ("Artikl") is read-only (joined).
	FruitName string `json:"fruitName"`
	// PalletWeight ("Težina palete", "Masa palete"): the empty pallet in kg,
	// >= 0, 2 decimals.
	PalletWeight float64 `json:"palletWeight"`
	// The rest is read-only, computed from the items (kg, 2 decimals):
	// NetMass ("Masa robe") = Σ net, PackagingMass ("Masa ambalaze") =
	// Σ crates × packaging weight (g) / 1000, Gross ("Bruto", "UKUPNO") =
	// NetMass + PackagingMass + PalletWeight, Crates ("Gajbica") = Σ received
	// crates (new + old).
	NetMass       float64 `json:"netMass"`
	PackagingMass float64 `json:"packagingMass"`
	Gross         float64 `json:"gross"`
	Crates        int     `json:"crates"`
	// FreezingID and FreezingNumber are the freezing the pallet is on;
	// 0 = none. Read-only here: Zamrzavanje sets them.
	FreezingID     int64 `json:"freezingId"`
	FreezingNumber int64 `json:"freezingNumber"`
}

// PalletItem is a receipt note item on a pallet. Everything but ID and
// PalletID is read from the receipt note item and its note.
type PalletItem struct {
	ID                int64  `json:"id"`
	PalletID          int64  `json:"palletId"`
	ReceiptNoteItemID int64  `json:"receiptNoteItemId"`
	ReceiptNoteID     int64  `json:"receiptNoteId"`
	ReceiptNoteNumber string `json:"receiptNoteNumber"`
	// ReceiptNoteDate is YYYY-MM-DD.
	ReceiptNoteDate string  `json:"receiptNoteDate"`
	SupplierCode    string  `json:"supplierCode"`
	SupplierName    string  `json:"supplierName"`
	FruitID         int64   `json:"fruitId"`
	FruitName       string  `json:"fruitName"`
	PackagingName   string  `json:"packagingName"`
	Price           float64 `json:"price"`
	Gross           float64 `json:"gross"`
	Net             float64 `json:"net"`
	// Crates are the received crates (new + old), Issued the issued ones.
	Crates int `json:"crates"`
	Issued int `json:"issued"`
	// PackagingMass = Crates × packaging weight (g) / 1000, 2 decimals.
	PackagingMass float64 `json:"packagingMass"`
}

// FreeReceiptNote is a receipt note that still has an item of a fruit that
// is on no pallet.
type FreeReceiptNote struct {
	ID     int64  `json:"id"`
	Number string `json:"number"`
	// Date is YYYY-MM-DD.
	Date         string `json:"date"`
	SupplierCode string `json:"supplierCode"`
	SupplierName string `json:"supplierName"`
}

// FreeReceiptNoteItem is a receipt note item that is on no pallet. ID is
// the receipt note item's id.
type FreeReceiptNoteItem struct {
	ID                int64  `json:"id"`
	ReceiptNoteID     int64  `json:"receiptNoteId"`
	ReceiptNoteNumber string `json:"receiptNoteNumber"`
	// Date is the note's date, YYYY-MM-DD.
	Date          string  `json:"date"`
	SupplierCode  string  `json:"supplierCode"`
	SupplierName  string  `json:"supplierName"`
	FruitID       int64   `json:"fruitId"`
	FruitName     string  `json:"fruitName"`
	PackagingName string  `json:"packagingName"`
	Price         float64 `json:"price"`
	Gross         float64 `json:"gross"`
	Net           float64 `json:"net"`
	// Received ("Primljeno") = new + old received, Issued ("Izdato") = new +
	// old issued.
	Received int `json:"received"`
	Issued   int `json:"issued"`
	// PackagingMass = Received × packaging weight (g) / 1000, 2 decimals.
	PackagingMass float64 `json:"packagingMass"`
}

// PalletFill fills the pallet with Number when seeding pallet items: it sets
// its PalletWeight and puts up to Items free items of its fruit on it.
type PalletFill struct {
	Number       string
	PalletWeight float64
	Items        int
}

// packagingMass is the mass in kg of crates empty packagings of weight grams.
func packagingMass(crates int, grams float64) float64 {
	return round2(float64(crates) * grams / 1000)
}

// palletSelect reads pallets without their masses; addMasses computes them.
const palletSelect = `SELECT p.id, p.number, p.date, p.fruit_id, f.name, p.pallet_weight,
	coalesce(p.freezing_id, 0), coalesce(z.number, 0)
	FROM pallets p
	JOIN fruits f ON f.id = p.fruit_id
	LEFT JOIN freezings z ON z.id = p.freezing_id`

func scanPallet(s interface{ Scan(...any) error }) (Pallet, error) {
	var p Pallet
	err := s.Scan(&p.ID, &p.Number, &p.Date, &p.FruitID, &p.FruitName, &p.PalletWeight,
		&p.FreezingID, &p.FreezingNumber)
	return p, err
}

// addMasses computes the masses of list from their items in Go, with the
// same per-item packagingMass PalletItem shows, so a pallet's packaging mass
// is always the sum of its items' (rounding happens in one place). With one
// pallet only its items are read.
func addMasses(ctx context.Context, q querier, list []Pallet) error {
	if len(list) == 0 {
		return nil
	}
	query := `SELECT pi.pallet_id, i.net, i.new_received + i.old_received, i.packaging_weight
		FROM pallet_items pi
		JOIN receipt_note_items i ON i.id = pi.receipt_note_item_id`
	var args []any
	if len(list) == 1 {
		query += " WHERE pi.pallet_id = ?"
		args = append(args, list[0].ID)
	}
	rows, err := q.QueryContext(ctx, query, args...)
	if err != nil {
		return fmt.Errorf("reading pallet items: %w", err)
	}
	defer rows.Close()

	index := make(map[int64]int, len(list))
	for i, p := range list {
		index[p.ID] = i
	}
	for rows.Next() {
		var (
			palletID   int64
			net, grams float64
			crates     int
		)
		if err := rows.Scan(&palletID, &net, &crates, &grams); err != nil {
			return fmt.Errorf("scanning pallet item: %w", err)
		}
		i, ok := index[palletID]
		if !ok {
			continue
		}
		p := &list[i]
		p.NetMass += net
		p.PackagingMass += packagingMass(crates, grams)
		p.Crates += crates
	}
	if err := rows.Err(); err != nil {
		return fmt.Errorf("reading pallet items: %w", err)
	}
	for i := range list {
		p := &list[i]
		p.NetMass = round2(p.NetMass)
		p.PackagingMass = round2(p.PackagingMass)
		p.Gross = round2(p.NetMass + p.PackagingMass + p.PalletWeight)
	}
	return nil
}

func getPallet(ctx context.Context, q querier, id int64) (Pallet, error) {
	p, err := scanPallet(q.QueryRowContext(ctx, palletSelect+" WHERE p.id = ?", id))
	if errors.Is(err, sql.ErrNoRows) {
		return Pallet{}, fmt.Errorf("pallet %d: %w", id, ErrPalletNotFound)
	}
	if err != nil {
		return Pallet{}, fmt.Errorf("reading pallet %d: %w", id, err)
	}
	one := []Pallet{p}
	if err := addMasses(ctx, q, one); err != nil {
		return Pallet{}, err
	}
	return one[0], nil
}

func listPallets(ctx context.Context, q querier, where string, args ...any) ([]Pallet, error) {
	rows, err := q.QueryContext(ctx, palletSelect+" "+where, args...)
	if err != nil {
		return nil, fmt.Errorf("listing pallets: %w", err)
	}
	list := []Pallet{}
	for rows.Next() {
		p, err := scanPallet(rows)
		if err != nil {
			rows.Close()
			return nil, fmt.Errorf("scanning pallet: %w", err)
		}
		list = append(list, p)
	}
	err = rows.Err()
	rows.Close() // before addMasses, which may run on the same transaction
	if err != nil {
		return nil, fmt.Errorf("listing pallets: %w", err)
	}
	if err := addMasses(ctx, q, list); err != nil {
		return nil, err
	}
	return list, nil
}

// ListPallets returns all pallets, newest first (date, then id, descending).
func (db *DB) ListPallets(ctx context.Context) ([]Pallet, error) {
	return listPallets(ctx, db.sql, "ORDER BY p.date DESC, p.id DESC")
}

// NextPalletNumber suggests a pallet number for prefix: prefix + (the
// highest number that directly follows prefix, ignoring case, among all
// pallet numbers + 1), e.g. "SJ4" after "SJ3", "SJ13" after "SJ12" and
// "SJ9"; prefix + "1" if there is none. Numbers of other prefixes ("SJA3" for
// "SJ") are ignored. It returns ErrPalletPrefix for an empty prefix.
func (db *DB) NextPalletNumber(ctx context.Context, prefix string) (string, error) {
	prefix = strings.TrimSpace(prefix)
	if prefix == "" {
		return "", ErrPalletPrefix
	}
	upper := strings.ToUpper(prefix)
	rows, err := db.sql.QueryContext(ctx, "SELECT number FROM pallets")
	if err != nil {
		return "", fmt.Errorf("reading pallet numbers: %w", err)
	}
	defer rows.Close()

	var highest int64
	for rows.Next() {
		var number string
		if err := rows.Scan(&number); err != nil {
			return "", fmt.Errorf("scanning pallet number: %w", err)
		}
		rest, ok := strings.CutPrefix(strings.ToUpper(number), upper)
		if !ok {
			continue
		}
		end := 0
		for end < len(rest) && rest[end] >= '0' && rest[end] <= '9' {
			end++
		}
		if n, err := strconv.ParseInt(rest[:end], 10, 64); err == nil && n > highest {
			highest = n
		}
	}
	if err := rows.Err(); err != nil {
		return "", fmt.Errorf("reading pallet numbers: %w", err)
	}
	return prefix + strconv.FormatInt(highest+1, 10), nil
}

// validatePallet trims and rounds p and checks it in the order the screen
// reports errors; p.ID is excluded from the unique number check.
func validatePallet(ctx context.Context, q querier, p Pallet) (Pallet, error) {
	p.Number = strings.TrimSpace(p.Number)
	p.Date = strings.TrimSpace(p.Date)
	if p.FruitID <= 0 {
		return p, ErrPalletFruit
	}
	if ok, err := exists(ctx, q, "SELECT 1 FROM fruits WHERE id = ?", p.FruitID); err != nil {
		return p, fmt.Errorf("checking fruit %d: %w", p.FruitID, err)
	} else if !ok {
		return p, fmt.Errorf("fruit %d: %w", p.FruitID, ErrPalletUnknownFruit)
	}
	if p.Number == "" {
		return p, ErrPalletNumberEmpty
	}
	if utf8.RuneCountInString(p.Number) > MaxPalletNumber {
		return p, ErrPalletNumberLength
	}
	if taken, err := palletNumberTaken(ctx, q, p.Number, p.ID); err != nil {
		return p, err
	} else if taken {
		return p, fmt.Errorf("pallet %q: %w", p.Number, ErrPalletNumberTaken)
	}
	if !validDate(p.Date) {
		return p, fmt.Errorf("pallet date %q: %w", p.Date, ErrPalletDate)
	}
	if !validAmount(p.PalletWeight) {
		return p, ErrPalletWeight
	}
	p.PalletWeight = round2(p.PalletWeight)
	return p, nil
}

// palletNumberTaken reports whether another pallet than id has number,
// ignoring case the way NextPalletNumber does (Unicode upper case, so
// "šk1" = "ŠK1", not only ASCII as SQLite's NOCASE).
func palletNumberTaken(ctx context.Context, q querier, number string, id int64) (bool, error) {
	rows, err := q.QueryContext(ctx, "SELECT number FROM pallets WHERE id <> ?", id)
	if err != nil {
		return false, fmt.Errorf("checking pallet number %q: %w", number, err)
	}
	defer rows.Close()
	upper := strings.ToUpper(number)
	for rows.Next() {
		var other string
		if err := rows.Scan(&other); err != nil {
			return false, fmt.Errorf("checking pallet number %q: %w", number, err)
		}
		if strings.ToUpper(other) == upper {
			return true, nil
		}
	}
	if err := rows.Err(); err != nil {
		return false, fmt.Errorf("checking pallet number %q: %w", number, err)
	}
	return false, nil
}

func insertPallet(ctx context.Context, q querier, p Pallet) (int64, error) {
	p.ID = 0
	p, err := validatePallet(ctx, q, p)
	if err != nil {
		return 0, err
	}
	var id int64
	err = q.QueryRowContext(ctx, `INSERT INTO pallets (number, date, fruit_id, pallet_weight)
		VALUES (?, ?, ?, ?) RETURNING id`, p.Number, p.Date, p.FruitID, p.PalletWeight).Scan(&id)
	if err != nil {
		return 0, fmt.Errorf("creating pallet %q: %w", p.Number, err)
	}
	return id, nil
}

// CreatePallet validates and inserts p (only Number, Date, FruitID and
// PalletWeight are used) and returns it as stored, empty and on no freezing.
// It returns an ErrInvalidPallet error on bad input.
func (db *DB) CreatePallet(ctx context.Context, p Pallet) (Pallet, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Pallet{}, fmt.Errorf("creating pallet: %w", err)
	}
	defer tx.Rollback()

	id, err := insertPallet(ctx, tx, p)
	if err != nil {
		return Pallet{}, err
	}
	saved, err := getPallet(ctx, tx, id)
	if err != nil {
		return Pallet{}, err
	}
	if err := tx.Commit(); err != nil {
		return Pallet{}, fmt.Errorf("creating pallet: %w", err)
	}
	return saved, nil
}

// unfrozenPallet returns the pallet with id, ErrPalletNotFound, or a
// *PalletFrozenError if it is on a freezing.
func unfrozenPallet(ctx context.Context, q querier, id int64) (Pallet, error) {
	p, err := getPallet(ctx, q, id)
	if err != nil {
		return Pallet{}, err
	}
	if p.FreezingID != 0 {
		return Pallet{}, &PalletFrozenError{PalletID: id, FreezingNumber: p.FreezingNumber}
	}
	return p, nil
}

// UpdatePallet replaces the number, date, fruit and pallet weight of the
// pallet with p.ID. It returns ErrPalletNotFound, then a *PalletFrozenError
// if the pallet is on a freezing, then the errors of CreatePallet, and
// ErrPalletFruitHasItems if the fruit changes while the pallet has items.
func (db *DB) UpdatePallet(ctx context.Context, p Pallet) (Pallet, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Pallet{}, fmt.Errorf("updating pallet %d: %w", p.ID, err)
	}
	defer tx.Rollback()

	old, err := unfrozenPallet(ctx, tx, p.ID)
	if err != nil {
		return Pallet{}, err
	}
	p, err = validatePallet(ctx, tx, p)
	if err != nil {
		return Pallet{}, err
	}
	if p.FruitID != old.FruitID {
		if ok, err := exists(ctx, tx, "SELECT 1 FROM pallet_items WHERE pallet_id = ?", p.ID); err != nil {
			return Pallet{}, fmt.Errorf("checking items of pallet %d: %w", p.ID, err)
		} else if ok {
			return Pallet{}, ErrPalletFruitHasItems
		}
	}
	if _, err := tx.ExecContext(ctx, `UPDATE pallets SET number = ?, date = ?, fruit_id = ?, pallet_weight = ?,
		updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`,
		p.Number, p.Date, p.FruitID, p.PalletWeight, p.ID); err != nil {
		return Pallet{}, fmt.Errorf("updating pallet %d: %w", p.ID, err)
	}
	saved, err := getPallet(ctx, tx, p.ID)
	if err != nil {
		return Pallet{}, err
	}
	if err := tx.Commit(); err != nil {
		return Pallet{}, fmt.Errorf("updating pallet %d: %w", p.ID, err)
	}
	return saved, nil
}

// DeletePallet removes the pallet with id; its items become free again
// (CASCADE). It returns ErrPalletNotFound or a *PalletFrozenError.
func (db *DB) DeletePallet(ctx context.Context, id int64) error {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("deleting pallet %d: %w", id, err)
	}
	defer tx.Rollback()

	if _, err := unfrozenPallet(ctx, tx, id); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, "DELETE FROM pallets WHERE id = ?", id); err != nil {
		return fmt.Errorf("deleting pallet %d: %w", id, err)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("deleting pallet %d: %w", id, err)
	}
	return nil
}

// receiptItemColumns are the columns PalletItem and FreeReceiptNoteItem
// share, from receipt_note_items i, receipt_notes n, suppliers s, fruits f
// and packaging k.
const receiptItemColumns = `i.receipt_note_id, n.number, n.date, s.code, s.name,
	i.fruit_id, f.name, k.name, i.price, i.gross, i.net,
	i.new_received + i.old_received, i.new_issued + i.old_issued, i.packaging_weight`

const receiptItemJoins = `JOIN receipt_notes n ON n.id = i.receipt_note_id
	JOIN suppliers s ON s.id = n.supplier_id
	JOIN fruits f ON f.id = i.fruit_id
	JOIN packaging k ON k.id = i.packaging_id`

const palletItemSelect = `SELECT pi.id, pi.pallet_id, pi.receipt_note_item_id, ` + receiptItemColumns + `
	FROM pallet_items pi
	JOIN receipt_note_items i ON i.id = pi.receipt_note_item_id
	` + receiptItemJoins

func scanPalletItem(s interface{ Scan(...any) error }) (PalletItem, error) {
	var it PalletItem
	var grams float64
	err := s.Scan(&it.ID, &it.PalletID, &it.ReceiptNoteItemID, &it.ReceiptNoteID, &it.ReceiptNoteNumber,
		&it.ReceiptNoteDate, &it.SupplierCode, &it.SupplierName, &it.FruitID, &it.FruitName, &it.PackagingName,
		&it.Price, &it.Gross, &it.Net, &it.Crates, &it.Issued, &grams)
	it.PackagingMass = packagingMass(it.Crates, grams)
	return it, err
}

const freeItemSelect = `SELECT i.id, ` + receiptItemColumns + `
	FROM receipt_note_items i
	` + receiptItemJoins + `
	WHERE NOT EXISTS (SELECT 1 FROM pallet_items pi WHERE pi.receipt_note_item_id = i.id)`

func scanFreeItem(s interface{ Scan(...any) error }) (FreeReceiptNoteItem, error) {
	var it FreeReceiptNoteItem
	var grams float64
	err := s.Scan(&it.ID, &it.ReceiptNoteID, &it.ReceiptNoteNumber, &it.Date, &it.SupplierCode,
		&it.SupplierName, &it.FruitID, &it.FruitName, &it.PackagingName, &it.Price, &it.Gross, &it.Net,
		&it.Received, &it.Issued, &grams)
	it.PackagingMass = packagingMass(it.Received, grams)
	return it, err
}

// ListPalletItems returns the items of the pallet with palletID in the order
// they were added, or ErrPalletNotFound.
func (db *DB) ListPalletItems(ctx context.Context, palletID int64) ([]PalletItem, error) {
	if ok, err := exists(ctx, db.sql, "SELECT 1 FROM pallets WHERE id = ?", palletID); err != nil {
		return nil, fmt.Errorf("checking pallet %d: %w", palletID, err)
	} else if !ok {
		return nil, fmt.Errorf("pallet %d: %w", palletID, ErrPalletNotFound)
	}
	rows, err := db.sql.QueryContext(ctx, palletItemSelect+" WHERE pi.pallet_id = ? ORDER BY pi.id", palletID)
	if err != nil {
		return nil, fmt.Errorf("listing items of pallet %d: %w", palletID, err)
	}
	defer rows.Close()

	list := []PalletItem{}
	for rows.Next() {
		it, err := scanPalletItem(rows)
		if err != nil {
			return nil, fmt.Errorf("scanning pallet item: %w", err)
		}
		list = append(list, it)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing items of pallet %d: %w", palletID, err)
	}
	return list, nil
}

// ListFreeReceiptNotes returns the receipt notes with at least one item of
// the fruit with fruitID that is on no pallet, newest first: by date, then
// by the number's leading number, the number and id, all descending. An
// unknown fruit gives an empty list.
func (db *DB) ListFreeReceiptNotes(ctx context.Context, fruitID int64) ([]FreeReceiptNote, error) {
	rows, err := db.sql.QueryContext(ctx, `
		SELECT n.id, n.number, n.date, s.code, s.name
		FROM receipt_notes n
		JOIN suppliers s ON s.id = n.supplier_id
		WHERE EXISTS (
			SELECT 1 FROM receipt_note_items i
			WHERE i.receipt_note_id = n.id AND i.fruit_id = ?
			  AND NOT EXISTS (SELECT 1 FROM pallet_items pi WHERE pi.receipt_note_item_id = i.id))
		ORDER BY n.date DESC, CAST(n.number AS INTEGER) DESC, n.number DESC, n.id DESC`, fruitID)
	if err != nil {
		return nil, fmt.Errorf("listing free receipt notes: %w", err)
	}
	defer rows.Close()

	list := []FreeReceiptNote{}
	for rows.Next() {
		var n FreeReceiptNote
		if err := rows.Scan(&n.ID, &n.Number, &n.Date, &n.SupplierCode, &n.SupplierName); err != nil {
			return nil, fmt.Errorf("scanning free receipt note: %w", err)
		}
		list = append(list, n)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing free receipt notes: %w", err)
	}
	return list, nil
}

// ListFreeReceiptNoteItems returns the items of the receipt note noteID of
// the fruit fruitID that are on no pallet, by id (empty if there are none,
// or the note or fruit doesn't exist).
func (db *DB) ListFreeReceiptNoteItems(ctx context.Context, noteID, fruitID int64) ([]FreeReceiptNoteItem, error) {
	rows, err := db.sql.QueryContext(ctx, freeItemSelect+" AND i.receipt_note_id = ? AND i.fruit_id = ? ORDER BY i.id", noteID, fruitID)
	if err != nil {
		return nil, fmt.Errorf("listing free receipt note items: %w", err)
	}
	defer rows.Close()

	list := []FreeReceiptNoteItem{}
	for rows.Next() {
		it, err := scanFreeItem(rows)
		if err != nil {
			return nil, fmt.Errorf("scanning free receipt note item: %w", err)
		}
		list = append(list, it)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing free receipt note items: %w", err)
	}
	return list, nil
}

// itemPallet returns the number of the pallet the receipt note item itemID
// is on, and whether it is on one.
func itemPallet(ctx context.Context, q querier, itemID int64) (string, bool, error) {
	var number string
	err := q.QueryRowContext(ctx, `SELECT p.number FROM pallet_items pi JOIN pallets p ON p.id = pi.pallet_id
		WHERE pi.receipt_note_item_id = ?`, itemID).Scan(&number)
	if errors.Is(err, sql.ErrNoRows) {
		return "", false, nil
	}
	if err != nil {
		return "", false, fmt.Errorf("finding the pallet of receipt note item %d: %w", itemID, err)
	}
	return number, true, nil
}

// AddPalletItem puts the receipt note item itemID on the pallet palletID and
// returns it. Errors, in this order: ErrPalletNotFound, ErrPalletItemNotFound,
// a *PalletFrozenError, ErrPalletItemFruit, and an *ItemOnPalletError if the
// item is already on a pallet (this one included).
func (db *DB) AddPalletItem(ctx context.Context, palletID, itemID int64) (PalletItem, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return PalletItem{}, fmt.Errorf("adding item to pallet %d: %w", palletID, err)
	}
	defer tx.Rollback()

	p, err := getPallet(ctx, tx, palletID)
	if err != nil {
		return PalletItem{}, err
	}
	var fruitID int64
	err = tx.QueryRowContext(ctx, "SELECT fruit_id FROM receipt_note_items WHERE id = ?", itemID).Scan(&fruitID)
	if errors.Is(err, sql.ErrNoRows) {
		return PalletItem{}, fmt.Errorf("receipt note item %d: %w", itemID, ErrPalletItemNotFound)
	}
	if err != nil {
		return PalletItem{}, fmt.Errorf("reading receipt note item %d: %w", itemID, err)
	}
	if p.FreezingID != 0 {
		return PalletItem{}, &PalletFrozenError{PalletID: palletID, FreezingNumber: p.FreezingNumber}
	}
	if fruitID != p.FruitID {
		return PalletItem{}, fmt.Errorf("receipt note item %d, pallet %d: %w", itemID, palletID, ErrPalletItemFruit)
	}
	if number, on, err := itemPallet(ctx, tx, itemID); err != nil {
		return PalletItem{}, err
	} else if on {
		return PalletItem{}, &ItemOnPalletError{ItemID: itemID, PalletNumber: number}
	}
	var id int64
	if err := tx.QueryRowContext(ctx, "INSERT INTO pallet_items (pallet_id, receipt_note_item_id) VALUES (?, ?) RETURNING id",
		palletID, itemID).Scan(&id); err != nil {
		return PalletItem{}, fmt.Errorf("adding item %d to pallet %d: %w", itemID, palletID, err)
	}
	it, err := scanPalletItem(tx.QueryRowContext(ctx, palletItemSelect+" WHERE pi.id = ?", id))
	if err != nil {
		return PalletItem{}, fmt.Errorf("reading pallet item %d: %w", id, err)
	}
	if err := tx.Commit(); err != nil {
		return PalletItem{}, fmt.Errorf("adding item to pallet %d: %w", palletID, err)
	}
	return it, nil
}

// RemovePalletItem takes the pallet item palletItemID (PalletItem.ID) off
// its pallet; the receipt note item becomes free again. It returns
// ErrPalletItemNotOnPallet or a *PalletFrozenError.
func (db *DB) RemovePalletItem(ctx context.Context, palletItemID int64) error {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("removing pallet item %d: %w", palletItemID, err)
	}
	defer tx.Rollback()

	var palletID int64
	err = tx.QueryRowContext(ctx, "SELECT pallet_id FROM pallet_items WHERE id = ?", palletItemID).Scan(&palletID)
	if errors.Is(err, sql.ErrNoRows) {
		return fmt.Errorf("pallet item %d: %w", palletItemID, ErrPalletItemNotOnPallet)
	}
	if err != nil {
		return fmt.Errorf("reading pallet item %d: %w", palletItemID, err)
	}
	if _, err := unfrozenPallet(ctx, tx, palletID); err != nil {
		return err
	}
	if _, err := tx.ExecContext(ctx, "DELETE FROM pallet_items WHERE id = ?", palletItemID); err != nil {
		return fmt.Errorf("removing pallet item %d: %w", palletItemID, err)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("removing pallet item %d: %w", palletItemID, err)
	}
	return nil
}

// SeedPallets inserts list in order (number, date, fruit and pallet weight;
// on no freezing) through the same checks as CreatePallet if, and only if,
// the pallets table is empty, in one transaction. It reports whether it
// inserted anything.
func (db *DB) SeedPallets(ctx context.Context, list []Pallet) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding pallets: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM pallets").Scan(&n); err != nil {
		return false, fmt.Errorf("counting pallets: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, p := range list {
		if _, err := insertPallet(ctx, tx, p); err != nil {
			return false, fmt.Errorf("seeding pallet %q: %w", p.Number, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding pallets: %w", err)
	}
	return len(list) > 0, nil
}

// SeedPalletItems fills pallets if, and only if, the pallet_items table is
// empty, in one transaction. First it inserts the receipt notes of notes
// whose number doesn't exist yet (with their items), then, for each fill in
// order, sets the pallet's weight and puts up to fill.Items free items of
// the pallet's fruit on it: the oldest first (note date, note id, item id),
// only from notes dated on or before the pallet. Fills of pallets that
// don't exist are skipped; the seed bypasses the freezing lock. It reports
// whether it added any pallet item.
func (db *DB) SeedPalletItems(ctx context.Context, notes []ReceiptNoteSeed, fills []PalletFill) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding pallet items: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM pallet_items").Scan(&n); err != nil {
		return false, fmt.Errorf("counting pallet items: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, s := range notes {
		if ok, err := exists(ctx, tx, "SELECT 1 FROM receipt_notes WHERE number = ?", strings.TrimSpace(s.Note.Number)); err != nil {
			return false, fmt.Errorf("checking receipt note %q: %w", s.Note.Number, err)
		} else if ok {
			continue
		}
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
	added := 0
	for _, f := range fills {
		var (
			palletID, fruitID int64
			date              string
		)
		err := tx.QueryRowContext(ctx, "SELECT id, fruit_id, date FROM pallets WHERE number = ?", f.Number).Scan(&palletID, &fruitID, &date)
		if errors.Is(err, sql.ErrNoRows) {
			continue
		}
		if err != nil {
			return false, fmt.Errorf("reading pallet %q: %w", f.Number, err)
		}
		if !validAmount(f.PalletWeight) {
			return false, fmt.Errorf("seeding pallet %q: %w", f.Number, ErrPalletWeight)
		}
		if _, err := tx.ExecContext(ctx, "UPDATE pallets SET pallet_weight = ? WHERE id = ?", round2(f.PalletWeight), palletID); err != nil {
			return false, fmt.Errorf("seeding pallet %q: %w", f.Number, err)
		}
		res, err := tx.ExecContext(ctx, `
			INSERT INTO pallet_items (pallet_id, receipt_note_item_id)
			SELECT ?, i.id
			FROM receipt_note_items i
			JOIN receipt_notes n ON n.id = i.receipt_note_id
			WHERE i.fruit_id = ? AND n.date <= ?
			  AND NOT EXISTS (SELECT 1 FROM pallet_items pi WHERE pi.receipt_note_item_id = i.id)
			ORDER BY n.date, n.id, i.id
			LIMIT ?`, palletID, fruitID, date, max(f.Items, 0))
		if err != nil {
			return false, fmt.Errorf("seeding items of pallet %q: %w", f.Number, err)
		}
		k, err := res.RowsAffected()
		if err != nil {
			return false, fmt.Errorf("seeding items of pallet %q: %w", f.Number, err)
		}
		added += int(k)
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding pallet items: %w", err)
	}
	return added > 0, nil
}
