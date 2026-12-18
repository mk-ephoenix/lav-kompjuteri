package database

import (
	"context"
	"database/sql"
	"errors"
	"fmt"
	"math"
	"strings"
	"unicode/utf8"
)

// Freezing validation errors; each wraps ErrInvalidFreezing.
var (
	ErrInvalidFreezing          = errors.New("invalid freezing")
	ErrFreezingTunnel           = fmt.Errorf("%w: tunnel is empty", ErrInvalidFreezing)
	ErrFreezingTunnelLength     = fmt.Errorf("%w: tunnel is too long", ErrInvalidFreezing)
	ErrFreezingNumber           = fmt.Errorf("%w: number is not greater than zero", ErrInvalidFreezing)
	ErrFreezingNumberTaken      = fmt.Errorf("%w: number is taken", ErrInvalidFreezing)
	ErrFreezingOnDate           = fmt.Errorf("%w: switch-on date is not YYYY-MM-DD", ErrInvalidFreezing)
	ErrFreezingOffDate          = fmt.Errorf("%w: switch-off date is not YYYY-MM-DD", ErrInvalidFreezing)
	ErrFreezingDateOrder        = fmt.Errorf("%w: switch-off date is before the switch-on date", ErrInvalidFreezing)
	ErrFreezingOnTime           = fmt.Errorf("%w: switch-on time is not HH:MM", ErrInvalidFreezing)
	ErrFreezingOffTime          = fmt.Errorf("%w: switch-off time is not HH:MM", ErrInvalidFreezing)
	ErrFreezingThawStart        = fmt.Errorf("%w: thawing start is not HH:MM", ErrInvalidFreezing)
	ErrFreezingThawEnd          = fmt.Errorf("%w: thawing end is not HH:MM", ErrInvalidFreezing)
	ErrFreezingTemperature      = fmt.Errorf("%w: temperature is not a number", ErrInvalidFreezing)
	ErrFreezingOnPerson         = fmt.Errorf("%w: switch-on person is too long", ErrInvalidFreezing)
	ErrFreezingOffPerson        = fmt.Errorf("%w: switch-off person is too long", ErrInvalidFreezing)
	ErrFreezingThawOnPerson     = fmt.Errorf("%w: thawing switch-on person is too long", ErrInvalidFreezing)
	ErrFreezingThawOffPerson    = fmt.Errorf("%w: thawing switch-off person is too long", ErrInvalidFreezing)
	ErrPalletNotFound           = fmt.Errorf("pallet: %w", ErrNotFound)
	ErrPalletFrozen             = errors.New("pallet is on a freezing")
	ErrPalletNotOnFreezing      = errors.New("pallet is not on this freezing")
	ErrInvalidPallet            = errors.New("invalid pallet")
	errPalletSeedFrozenOrAbsent = errors.New("pallet does not exist or is already on a freezing")
)

// MaxFreezingTunnel and MaxFreezingPerson are the longest tunnel ("Broj
// tunela") and person name ("Ime i prezime", "Uključio", "Isključio") in
// characters (runes).
const (
	MaxFreezingTunnel = 10
	MaxFreezingPerson = 50
)

// PalletFrozenError is returned when a pallet that is already on a freezing
// is added to one; FreezingNumber is that freezing's number. It wraps
// ErrPalletFrozen.
type PalletFrozenError struct {
	PalletID       int64
	FreezingNumber int64
}

func (e *PalletFrozenError) Error() string {
	return fmt.Sprintf("pallet %d is on freezing %d", e.PalletID, e.FreezingNumber)
}

func (e *PalletFrozenError) Unwrap() error { return ErrPalletFrozen }

// Freezing (zamrzavanje) is one run of a freezing tunnel: switching it on and
// off, the temperatures, who did it and the thawing. Dates are YYYY-MM-DD,
// times HH:MM; an empty OffDate or time is "". Temperatures are °C with two
// decimals and may be negative.
type Freezing struct {
	ID int64 `json:"id"`
	// Number ("Broj zamrzavanja") is unique and > 0.
	Number int64 `json:"number"`
	// Tunnel ("Broj tunela"), at most MaxFreezingTunnel characters.
	Tunnel string `json:"tunnel"`
	// UKLJUČENJE.
	OnDate        string  `json:"onDate"`
	OnTime        string  `json:"onTime"`
	OnTemperature float64 `json:"onTemperature"`
	OnPerson      string  `json:"onPerson"`
	// ISKLJUČENJE.
	OffDate        string  `json:"offDate"`
	OffTime        string  `json:"offTime"`
	OffTemperature float64 `json:"offTemperature"`
	OffPerson      string  `json:"offPerson"`
	// "Temperatura robe C°", three measurements.
	GoodsTemperature1 float64 `json:"goodsTemperature1"`
	GoodsTemperature2 float64 `json:"goodsTemperature2"`
	GoodsTemperature3 float64 `json:"goodsTemperature3"`
	// OTAPANJE: start and end time, temperature, who switched it on and off.
	ThawStart       string  `json:"thawStart"`
	ThawEnd         string  `json:"thawEnd"`
	ThawTemperature float64 `json:"thawTemperature"`
	ThawOnPerson    string  `json:"thawOnPerson"`
	ThawOffPerson   string  `json:"thawOffPerson"`
}

// Pallet is a formed pallet (paleta). TEMPORARY: the table belongs to the
// future Formiranje paleta screen; only the dev seed creates pallets.
type Pallet struct {
	ID int64 `json:"id"`
	// Number ("Broj paletnog lista") is unique.
	Number string `json:"number"`
	// Date is YYYY-MM-DD.
	Date    string `json:"date"`
	FruitID int64  `json:"fruitId"`
	// FruitName ("Artikli") is read-only (joined).
	FruitName string `json:"fruitName"`
	// Gross ("Bruto") in kg, 2 decimals; Crates ("Gajbica").
	Gross  float64 `json:"gross"`
	Crates int     `json:"crates"`
	// FreezingID is the freezing the pallet is on; 0 = none (NULL).
	FreezingID int64 `json:"freezingId"`
}

// FreezingSeed is a sample freezing and the numbers of its pallets.
type FreezingSeed struct {
	Freezing Freezing
	Pallets  []string
}

// validTime reports whether s is HH:MM with 00 <= HH <= 23, 00 <= MM <= 59.
func validTime(s string) bool {
	if len(s) != 5 || s[2] != ':' {
		return false
	}
	for _, i := range []int{0, 1, 3, 4} {
		if s[i] < '0' || s[i] > '9' {
			return false
		}
	}
	h := int(s[0]-'0')*10 + int(s[1]-'0')
	m := int(s[3]-'0')*10 + int(s[4]-'0')
	return h <= 23 && m <= 59
}

func finite(x float64) bool {
	return !math.IsNaN(x) && !math.IsInf(x, 0)
}

const freezingColumns = `number, tunnel, on_date, on_time, on_temperature, on_person,
	off_date, off_time, off_temperature, off_person,
	goods_temperature1, goods_temperature2, goods_temperature3,
	thaw_start, thaw_end, thaw_temperature, thaw_on_person, thaw_off_person`

const freezingSelect = "SELECT id, " + freezingColumns + " FROM freezings"

func (f *Freezing) scanArgs() []any {
	return []any{&f.ID, &f.Number, &f.Tunnel, &f.OnDate, &f.OnTime, &f.OnTemperature, &f.OnPerson,
		&f.OffDate, &f.OffTime, &f.OffTemperature, &f.OffPerson,
		&f.GoodsTemperature1, &f.GoodsTemperature2, &f.GoodsTemperature3,
		&f.ThawStart, &f.ThawEnd, &f.ThawTemperature, &f.ThawOnPerson, &f.ThawOffPerson}
}

// values returns the column values in freezingColumns order.
func (f Freezing) values() []any {
	return []any{f.Number, f.Tunnel, f.OnDate, f.OnTime, f.OnTemperature, f.OnPerson,
		f.OffDate, f.OffTime, f.OffTemperature, f.OffPerson,
		f.GoodsTemperature1, f.GoodsTemperature2, f.GoodsTemperature3,
		f.ThawStart, f.ThawEnd, f.ThawTemperature, f.ThawOnPerson, f.ThawOffPerson}
}

// validateFreezing trims, rounds and checks f in the order the screen
// reports errors; f.ID is excluded from the unique number check.
func validateFreezing(ctx context.Context, q querier, f Freezing) (Freezing, error) {
	for _, s := range []*string{&f.Tunnel, &f.OnDate, &f.OnTime, &f.OnPerson, &f.OffDate, &f.OffTime,
		&f.OffPerson, &f.ThawStart, &f.ThawEnd, &f.ThawOnPerson, &f.ThawOffPerson} {
		*s = strings.TrimSpace(*s)
	}

	if f.Tunnel == "" {
		return f, ErrFreezingTunnel
	}
	if utf8.RuneCountInString(f.Tunnel) > MaxFreezingTunnel {
		return f, ErrFreezingTunnelLength
	}
	if f.Number <= 0 {
		return f, ErrFreezingNumber
	}
	if ok, err := exists(ctx, q, "SELECT 1 FROM freezings WHERE number = ? AND id <> ?", f.Number, f.ID); err != nil {
		return f, fmt.Errorf("checking freezing number %d: %w", f.Number, err)
	} else if ok {
		return f, fmt.Errorf("freezing number %d: %w", f.Number, ErrFreezingNumberTaken)
	}
	if !validDate(f.OnDate) {
		return f, fmt.Errorf("freezing on date %q: %w", f.OnDate, ErrFreezingOnDate)
	}
	if f.OffDate != "" && !validDate(f.OffDate) {
		return f, fmt.Errorf("freezing off date %q: %w", f.OffDate, ErrFreezingOffDate)
	}
	if f.OffDate != "" && f.OffDate < f.OnDate {
		return f, ErrFreezingDateOrder
	}
	for _, t := range []struct {
		value string
		err   error
	}{
		{f.OnTime, ErrFreezingOnTime},
		{f.OffTime, ErrFreezingOffTime},
		{f.ThawStart, ErrFreezingThawStart},
		{f.ThawEnd, ErrFreezingThawEnd},
	} {
		if t.value != "" && !validTime(t.value) {
			return f, fmt.Errorf("freezing time %q: %w", t.value, t.err)
		}
	}
	for _, x := range []*float64{&f.OnTemperature, &f.OffTemperature,
		&f.GoodsTemperature1, &f.GoodsTemperature2, &f.GoodsTemperature3, &f.ThawTemperature} {
		if !finite(*x) {
			return f, ErrFreezingTemperature
		}
		*x = round2(*x)
	}
	for _, p := range []struct {
		value string
		err   error
	}{
		{f.OnPerson, ErrFreezingOnPerson},
		{f.OffPerson, ErrFreezingOffPerson},
		{f.ThawOnPerson, ErrFreezingThawOnPerson},
		{f.ThawOffPerson, ErrFreezingThawOffPerson},
	} {
		if utf8.RuneCountInString(p.value) > MaxFreezingPerson {
			return f, p.err
		}
	}
	return f, nil
}

func getFreezing(ctx context.Context, q querier, id int64) (Freezing, error) {
	var f Freezing
	err := q.QueryRowContext(ctx, freezingSelect+" WHERE id = ?", id).Scan(f.scanArgs()...)
	if errors.Is(err, sql.ErrNoRows) {
		return Freezing{}, fmt.Errorf("freezing %d: %w", id, ErrNotFound)
	}
	if err != nil {
		return Freezing{}, fmt.Errorf("reading freezing %d: %w", id, err)
	}
	return f, nil
}

// ListFreezings returns all freezings, newest first (number descending).
func (db *DB) ListFreezings(ctx context.Context) ([]Freezing, error) {
	rows, err := db.sql.QueryContext(ctx, freezingSelect+" ORDER BY number DESC")
	if err != nil {
		return nil, fmt.Errorf("listing freezings: %w", err)
	}
	defer rows.Close()

	list := []Freezing{}
	for rows.Next() {
		var f Freezing
		if err := rows.Scan(f.scanArgs()...); err != nil {
			return nil, fmt.Errorf("scanning freezing: %w", err)
		}
		list = append(list, f)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing freezings: %w", err)
	}
	return list, nil
}

// NextFreezingNumber returns the highest freezing number + 1, or 1.
func (db *DB) NextFreezingNumber(ctx context.Context) (int64, error) {
	var n int64
	if err := db.sql.QueryRowContext(ctx, "SELECT coalesce(max(number), 0) + 1 FROM freezings").Scan(&n); err != nil {
		return 0, fmt.Errorf("reading the next freezing number: %w", err)
	}
	return n, nil
}

func insertFreezing(ctx context.Context, q querier, f Freezing) (int64, error) {
	f.ID = 0
	f, err := validateFreezing(ctx, q, f)
	if err != nil {
		return 0, err
	}
	var id int64
	err = q.QueryRowContext(ctx, "INSERT INTO freezings ("+freezingColumns+`)
		VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`, f.values()...).Scan(&id)
	if err != nil {
		return 0, fmt.Errorf("creating freezing %d: %w", f.Number, err)
	}
	return id, nil
}

// CreateFreezing validates and inserts f (f.ID is ignored) and returns it as
// stored. It returns an ErrInvalidFreezing error on bad input.
func (db *DB) CreateFreezing(ctx context.Context, f Freezing) (Freezing, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Freezing{}, fmt.Errorf("creating freezing: %w", err)
	}
	defer tx.Rollback()

	id, err := insertFreezing(ctx, tx, f)
	if err != nil {
		return Freezing{}, err
	}
	saved, err := getFreezing(ctx, tx, id)
	if err != nil {
		return Freezing{}, err
	}
	if err := tx.Commit(); err != nil {
		return Freezing{}, fmt.Errorf("creating freezing: %w", err)
	}
	return saved, nil
}

// UpdateFreezing replaces the freezing with f.ID. It returns ErrNotFound
// first, then the same errors as CreateFreezing.
func (db *DB) UpdateFreezing(ctx context.Context, f Freezing) (Freezing, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Freezing{}, fmt.Errorf("updating freezing %d: %w", f.ID, err)
	}
	defer tx.Rollback()

	if ok, err := exists(ctx, tx, "SELECT 1 FROM freezings WHERE id = ?", f.ID); err != nil {
		return Freezing{}, fmt.Errorf("checking freezing %d: %w", f.ID, err)
	} else if !ok {
		return Freezing{}, fmt.Errorf("freezing %d: %w", f.ID, ErrNotFound)
	}
	f, err = validateFreezing(ctx, tx, f)
	if err != nil {
		return Freezing{}, err
	}
	if _, err := tx.ExecContext(ctx, `
		UPDATE freezings SET
			number = ?, tunnel = ?, on_date = ?, on_time = ?, on_temperature = ?, on_person = ?,
			off_date = ?, off_time = ?, off_temperature = ?, off_person = ?,
			goods_temperature1 = ?, goods_temperature2 = ?, goods_temperature3 = ?,
			thaw_start = ?, thaw_end = ?, thaw_temperature = ?, thaw_on_person = ?, thaw_off_person = ?,
			updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
		WHERE id = ?`, append(f.values(), f.ID)...); err != nil {
		return Freezing{}, fmt.Errorf("updating freezing %d: %w", f.ID, err)
	}
	saved, err := getFreezing(ctx, tx, f.ID)
	if err != nil {
		return Freezing{}, err
	}
	if err := tx.Commit(); err != nil {
		return Freezing{}, fmt.Errorf("updating freezing %d: %w", f.ID, err)
	}
	return saved, nil
}

// DeleteFreezing removes the freezing with id, or returns ErrNotFound. Its
// pallets are released (freezing_id ON DELETE SET NULL).
func (db *DB) DeleteFreezing(ctx context.Context, id int64) error {
	res, err := db.sql.ExecContext(ctx, "DELETE FROM freezings WHERE id = ?", id)
	if err != nil {
		return fmt.Errorf("deleting freezing %d: %w", id, err)
	}
	n, err := res.RowsAffected()
	if err != nil {
		return fmt.Errorf("deleting freezing %d: %w", id, err)
	}
	if n == 0 {
		return fmt.Errorf("freezing %d: %w", id, ErrNotFound)
	}
	return nil
}

const palletSelect = `SELECT p.id, p.number, p.date, p.fruit_id, f.name, p.gross, p.crates,
	coalesce(p.freezing_id, 0)
	FROM pallets p
	JOIN fruits f ON f.id = p.fruit_id`

func (p *Pallet) scanArgs() []any {
	return []any{&p.ID, &p.Number, &p.Date, &p.FruitID, &p.FruitName, &p.Gross, &p.Crates, &p.FreezingID}
}

func getPallet(ctx context.Context, q querier, id int64) (Pallet, error) {
	var p Pallet
	err := q.QueryRowContext(ctx, palletSelect+" WHERE p.id = ?", id).Scan(p.scanArgs()...)
	if errors.Is(err, sql.ErrNoRows) {
		return Pallet{}, fmt.Errorf("pallet %d: %w", id, ErrPalletNotFound)
	}
	if err != nil {
		return Pallet{}, fmt.Errorf("reading pallet %d: %w", id, err)
	}
	return p, nil
}

func listPallets(ctx context.Context, q querier, where string, args ...any) ([]Pallet, error) {
	rows, err := q.QueryContext(ctx, palletSelect+" "+where, args...)
	if err != nil {
		return nil, fmt.Errorf("listing pallets: %w", err)
	}
	defer rows.Close()

	list := []Pallet{}
	for rows.Next() {
		var p Pallet
		if err := rows.Scan(p.scanArgs()...); err != nil {
			return nil, fmt.Errorf("scanning pallet: %w", err)
		}
		list = append(list, p)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("listing pallets: %w", err)
	}
	return list, nil
}

// ListFormedPallets returns the pallets that are on no freezing, by date,
// then id.
func (db *DB) ListFormedPallets(ctx context.Context) ([]Pallet, error) {
	return listPallets(ctx, db.sql, "WHERE p.freezing_id IS NULL ORDER BY p.date, p.id")
}

// ListFreezingPallets returns the pallets on the freezing with freezingID, by
// id, or ErrNotFound if the freezing doesn't exist.
func (db *DB) ListFreezingPallets(ctx context.Context, freezingID int64) ([]Pallet, error) {
	if ok, err := exists(ctx, db.sql, "SELECT 1 FROM freezings WHERE id = ?", freezingID); err != nil {
		return nil, fmt.Errorf("checking freezing %d: %w", freezingID, err)
	} else if !ok {
		return nil, fmt.Errorf("freezing %d: %w", freezingID, ErrNotFound)
	}
	return listPallets(ctx, db.sql, "WHERE p.freezing_id = ? ORDER BY p.id", freezingID)
}

// AddFreezingPallet puts the pallet with palletID on the freezing with
// freezingID and returns the pallet. It returns ErrNotFound (freezing),
// ErrPalletNotFound, or a *PalletFrozenError if the pallet is already on a
// freezing (this one included).
func (db *DB) AddFreezingPallet(ctx context.Context, freezingID, palletID int64) (Pallet, error) {
	return db.movePallet(ctx, freezingID, palletID, true)
}

// RemoveFreezingPallet takes the pallet with palletID off the freezing with
// freezingID and returns it. It returns ErrNotFound (freezing),
// ErrPalletNotFound, or ErrPalletNotOnFreezing.
func (db *DB) RemoveFreezingPallet(ctx context.Context, freezingID, palletID int64) (Pallet, error) {
	return db.movePallet(ctx, freezingID, palletID, false)
}

func (db *DB) movePallet(ctx context.Context, freezingID, palletID int64, add bool) (Pallet, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return Pallet{}, fmt.Errorf("moving pallet %d: %w", palletID, err)
	}
	defer tx.Rollback()

	if _, err := getFreezing(ctx, tx, freezingID); err != nil {
		return Pallet{}, err
	}
	p, err := getPallet(ctx, tx, palletID)
	if err != nil {
		return Pallet{}, err
	}
	newFreezing := sql.NullInt64{}
	if add {
		if p.FreezingID != 0 {
			var number int64
			if err := tx.QueryRowContext(ctx, "SELECT number FROM freezings WHERE id = ?", p.FreezingID).Scan(&number); err != nil {
				return Pallet{}, fmt.Errorf("reading freezing %d: %w", p.FreezingID, err)
			}
			return Pallet{}, &PalletFrozenError{PalletID: palletID, FreezingNumber: number}
		}
		newFreezing = nullID(freezingID)
	} else if p.FreezingID != freezingID {
		return Pallet{}, fmt.Errorf("pallet %d, freezing %d: %w", palletID, freezingID, ErrPalletNotOnFreezing)
	}
	if _, err := tx.ExecContext(ctx, `UPDATE pallets SET freezing_id = ?,
		updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`, newFreezing, palletID); err != nil {
		return Pallet{}, fmt.Errorf("moving pallet %d: %w", palletID, err)
	}
	saved, err := getPallet(ctx, tx, palletID)
	if err != nil {
		return Pallet{}, err
	}
	if err := tx.Commit(); err != nil {
		return Pallet{}, fmt.Errorf("moving pallet %d: %w", palletID, err)
	}
	return saved, nil
}

// validatePallet trims and rounds p and checks it; only seeding creates
// pallets until the Formiranje paleta screen exists.
func validatePallet(ctx context.Context, q querier, p Pallet) (Pallet, error) {
	p.Number = strings.TrimSpace(p.Number)
	p.Date = strings.TrimSpace(p.Date)
	if p.Number == "" {
		return p, fmt.Errorf("%w: number is empty", ErrInvalidPallet)
	}
	if !validDate(p.Date) {
		return p, fmt.Errorf("%w: date %q is not YYYY-MM-DD", ErrInvalidPallet, p.Date)
	}
	if ok, err := exists(ctx, q, "SELECT 1 FROM fruits WHERE id = ?", p.FruitID); err != nil {
		return p, fmt.Errorf("checking fruit %d: %w", p.FruitID, err)
	} else if !ok {
		return p, fmt.Errorf("%w: fruit %d does not exist", ErrInvalidPallet, p.FruitID)
	}
	if !validAmount(p.Gross) {
		return p, fmt.Errorf("%w: gross is negative or not a number", ErrInvalidPallet)
	}
	if p.Crates < 0 {
		return p, fmt.Errorf("%w: crates is negative", ErrInvalidPallet)
	}
	p.Gross = round2(p.Gross)
	return p, nil
}

// SeedPallets inserts list in order, not on any freezing (FreezingID is
// ignored), if, and only if, the pallets table is empty, in one transaction.
// It reports whether it inserted anything.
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
		p, err := validatePallet(ctx, tx, p)
		if err != nil {
			return false, fmt.Errorf("seeding pallet %q: %w", p.Number, err)
		}
		if _, err := tx.ExecContext(ctx, "INSERT INTO pallets (number, date, fruit_id, gross, crates) VALUES (?, ?, ?, ?, ?)",
			p.Number, p.Date, p.FruitID, p.Gross, p.Crates); err != nil {
			return false, fmt.Errorf("seeding pallet %q: %w", p.Number, err)
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding pallets: %w", err)
	}
	return len(list) > 0, nil
}

// SeedFreezings inserts list in order, through the same checks as
// CreateFreezing, and puts each freezing's pallets (by number) on it, if, and
// only if, the freezings table is empty, in one transaction. Every pallet
// must exist and be on no freezing. It reports whether it inserted anything.
func (db *DB) SeedFreezings(ctx context.Context, list []FreezingSeed) (bool, error) {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return false, fmt.Errorf("seeding freezings: %w", err)
	}
	defer tx.Rollback()

	var n int
	if err := tx.QueryRowContext(ctx, "SELECT count(*) FROM freezings").Scan(&n); err != nil {
		return false, fmt.Errorf("counting freezings: %w", err)
	}
	if n > 0 {
		return false, nil
	}
	for _, s := range list {
		id, err := insertFreezing(ctx, tx, s.Freezing)
		if err != nil {
			return false, fmt.Errorf("seeding freezing %d: %w", s.Freezing.Number, err)
		}
		for _, number := range s.Pallets {
			res, err := tx.ExecContext(ctx, "UPDATE pallets SET freezing_id = ? WHERE number = ? AND freezing_id IS NULL", id, number)
			if err != nil {
				return false, fmt.Errorf("seeding freezing %d, pallet %q: %w", s.Freezing.Number, number, err)
			}
			if n, err := res.RowsAffected(); err != nil {
				return false, fmt.Errorf("seeding freezing %d, pallet %q: %w", s.Freezing.Number, number, err)
			} else if n == 0 {
				return false, fmt.Errorf("seeding freezing %d, pallet %q: %w", s.Freezing.Number, number, errPalletSeedFrozenOrAbsent)
			}
		}
	}
	if err := tx.Commit(); err != nil {
		return false, fmt.Errorf("seeding freezings: %w", err)
	}
	return len(list) > 0, nil
}
