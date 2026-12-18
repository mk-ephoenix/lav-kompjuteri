package database

import (
	"context"
	"database/sql"
	"errors"
	"math"
	"path/filepath"
	"testing"
)

func (f receiptFixture) payment() Payment {
	return Payment{Date: "2026-12-18", SupplierCode: f.supplier, Amount: 1000, Kind: PaymentKindTransfer}
}

// TestMigration10CopiesPayments builds a version 9 database with the old
// payment kinds and checks that opening it keeps the rows and maps the kinds.
func TestMigration10CopiesPayments(t *testing.T) {
	ctx := context.Background()
	path := filepath.Join(t.TempDir(), FileName)

	raw, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	for i, m := range migrations[:9] {
		if _, err := raw.ExecContext(ctx, m); err != nil {
			t.Fatalf("migration %d: %v", i+1, err)
		}
	}
	for _, q := range []string{
		"PRAGMA user_version = 9",
		"INSERT INTO suppliers (id, code, name) VALUES (1, '100', 'PETROVIC')",
		"INSERT INTO supplier_payments (id, supplier_id, date, kind, amount) VALUES (3, 1, '2021-06-20', 'financial', 500)",
		"INSERT INTO supplier_payments (id, supplier_id, date, kind, amount) VALUES (7, 1, '2021-06-21', 'goods', 19.5)",
	} {
		if _, err := raw.ExecContext(ctx, q); err != nil {
			t.Fatalf("%s: %v", q, err)
		}
	}
	if err := raw.Close(); err != nil {
		t.Fatal(err)
	}

	db, err := OpenPath(ctx, path)
	if err != nil {
		t.Fatalf("OpenPath: %v", err)
	}
	defer db.Close()
	list, err := db.ListPayments(ctx)
	if err != nil {
		t.Fatal(err)
	}
	want := []Payment{
		{ID: 7, Date: "2021-06-21", SupplierCode: "100", SupplierName: "PETROVIC", Amount: 19.5, Kind: PaymentKindGoods},
		{ID: 3, Date: "2021-06-20", SupplierCode: "100", SupplierName: "PETROVIC", Amount: 500, Kind: PaymentKindTransfer},
	}
	if len(list) != len(want) || list[0] != want[0] || list[1] != want[1] {
		t.Fatalf("payments after migration = %+v, want %+v", list, want)
	}
	// AUTOINCREMENT continues after the copied ids.
	p, err := db.CreatePayment(ctx, Payment{Date: "2021-06-22", SupplierCode: "100", Amount: 1, Kind: PaymentKindCash})
	if err != nil || p.ID != 8 {
		t.Errorf("CreatePayment after migration = %+v, %v; want id 8", p, err)
	}
	// The supplier is still protected by the foreign key.
	if err := db.DeleteSupplier(ctx, "100"); !errors.Is(err, ErrInUse) {
		t.Errorf("DeleteSupplier with payments: err = %v, want ErrInUse", err)
	}
}

func TestPaymentCRUD(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	db := f.db

	if list, err := db.ListPayments(ctx); err != nil || list == nil || len(list) != 0 {
		t.Fatalf("ListPayments on empty table = %#v, %v", list, err)
	}
	in := Payment{ID: 99, Date: " 2026-12-18 ", SupplierCode: " 100 ", SupplierName: "ignored",
		Amount: 1200.555, Kind: " cash ", ReceiptNumber: " 28 ", BankAccount: " 160-1-11 ", Note: " avans "}
	saved, err := db.CreatePayment(ctx, in)
	if err != nil {
		t.Fatalf("CreatePayment: %v", err)
	}
	want := Payment{ID: saved.ID, Date: "2026-12-18", SupplierCode: "100", SupplierName: "PETROVIC",
		Amount: 1200.56, Kind: PaymentKindCash, ReceiptNumber: "28", BankAccount: "160-1-11", Note: "avans"}
	if saved != want || saved.ID == 99 {
		t.Errorf("CreatePayment = %+v, want %+v", saved, want)
	}

	saved.SupplierCode = f.otherCode
	saved.Kind = PaymentKindPriceDifference
	updated, err := db.UpdatePayment(ctx, saved)
	if err != nil || updated.SupplierName != "JOVIC" || updated.Kind != PaymentKindPriceDifference {
		t.Fatalf("UpdatePayment = %+v, %v", updated, err)
	}
	if _, err := db.UpdatePayment(ctx, Payment{ID: 12345}); !errors.Is(err, ErrNotFound) {
		t.Errorf("UpdatePayment missing (and invalid): err = %v, want ErrNotFound first", err)
	}

	if err := db.DeletePayment(ctx, saved.ID); err != nil {
		t.Fatalf("DeletePayment: %v", err)
	}
	if err := db.DeletePayment(ctx, saved.ID); !errors.Is(err, ErrNotFound) {
		t.Errorf("second DeletePayment: err = %v, want ErrNotFound", err)
	}
}

func TestPaymentValidationOrder(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	with := func(change func(*Payment)) Payment {
		p := f.payment()
		change(&p)
		return p
	}
	tests := []struct {
		name string
		p    Payment
		want error
	}{
		// Each case also breaks every later field, to check the order.
		{"empty supplier", with(func(p *Payment) { p.SupplierCode = " "; p.Amount = 0; p.Date = ""; p.Kind = "" }), ErrNoteSupplierEmpty},
		{"unknown supplier", with(func(p *Payment) { p.SupplierCode = "999"; p.Amount = 0; p.Date = "" }), ErrUnknownSupplier},
		{"zero amount", with(func(p *Payment) { p.Amount = 0; p.Date = "18.12.2026"; p.Kind = "x" }), ErrPaymentAmount},
		{"negative amount", with(func(p *Payment) { p.Amount = -5 }), ErrPaymentAmount},
		{"rounds to zero", with(func(p *Payment) { p.Amount = 0.004 }), ErrPaymentAmount},
		{"NaN amount", with(func(p *Payment) { p.Amount = math.NaN() }), ErrPaymentAmount},
		{"infinite amount", with(func(p *Payment) { p.Amount = math.Inf(1) }), ErrPaymentAmount},
		{"bad date", with(func(p *Payment) { p.Date = "18.12.2026"; p.Kind = "" }), ErrPaymentDate},
		{"empty kind", with(func(p *Payment) { p.Kind = "" }), ErrPaymentKind},
		{"old kind", with(func(p *Payment) { p.Kind = "financial" }), ErrPaymentKind},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := f.db.CreatePayment(ctx, tt.p); !errors.Is(err, tt.want) {
				t.Errorf("err = %v, want %v", err, tt.want)
			}
		})
	}
	for _, kind := range []string{PaymentKindTransfer, PaymentKindGoods, PaymentKindCash, PaymentKindPriceDifference} {
		if _, err := f.db.CreatePayment(ctx, with(func(p *Payment) { p.Kind = kind })); err != nil {
			t.Errorf("kind %q: %v", kind, err)
		}
	}
}

func TestListPaymentsFilters(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	add := func(date, code string) int64 {
		t.Helper()
		p := f.payment()
		p.Date, p.SupplierCode = date, code
		saved, err := f.db.CreatePayment(ctx, p)
		if err != nil {
			t.Fatal(err)
		}
		return saved.ID
	}
	a := add("2026-12-17", f.supplier)
	b := add("2026-12-18", f.otherCode)
	c := add("2026-12-18", f.supplier)
	d := add("2026-11-30", f.supplier)

	ids := func(list []Payment) []int64 {
		out := []int64{}
		for _, p := range list {
			out = append(out, p.ID)
		}
		return out
	}
	equal := func(got, want []int64) bool {
		if len(got) != len(want) {
			return false
		}
		for i := range got {
			if got[i] != want[i] {
				return false
			}
		}
		return true
	}

	all, err := f.db.ListPayments(ctx)
	if got, want := ids(all), []int64{c, b, a, d}; err != nil || !equal(got, want) {
		t.Errorf("ListPayments = %v, %v; want %v (date desc, id desc)", got, err, want)
	}
	day, err := f.db.ListPaymentsByDate(ctx, " 2026-12-18 ")
	if got, want := ids(day), []int64{c, b}; err != nil || !equal(got, want) {
		t.Errorf("ListPaymentsByDate = %v, %v; want %v", got, err, want)
	}
	if list, err := f.db.ListPaymentsByDate(ctx, "2000-01-01"); err != nil || list == nil || len(list) != 0 {
		t.Errorf("ListPaymentsByDate empty day = %#v, %v", list, err)
	}
	if _, err := f.db.ListPaymentsByDate(ctx, "18.12.2026"); !errors.Is(err, ErrPaymentDate) {
		t.Errorf("ListPaymentsByDate bad date: err = %v", err)
	}
	supplier, err := f.db.ListPaymentsBySupplier(ctx, " 100 ")
	if got, want := ids(supplier), []int64{c, a, d}; err != nil || !equal(got, want) {
		t.Errorf("ListPaymentsBySupplier = %v, %v; want %v", got, err, want)
	}
	if _, err := f.db.ListPaymentsBySupplier(ctx, ""); !errors.Is(err, ErrNoteSupplierEmpty) {
		t.Errorf("ListPaymentsBySupplier empty: err = %v", err)
	}
	if _, err := f.db.ListPaymentsBySupplier(ctx, "999"); !errors.Is(err, ErrUnknownSupplier) {
		t.Errorf("ListPaymentsBySupplier unknown: err = %v", err)
	}
}

func TestNextPaymentReceiptNumber(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	tests := []struct {
		add  string // receipt number of one more payment
		want string
	}{
		{"", "1"}, // no number at all
		{"27", "28"},
		{"9/2", "28"},
		{"abc", "28"},
		{"28", "29"},
		{"28", "29"}, // duplicates are allowed
		{"130-a", "131"},
	}
	for _, tt := range tests {
		p := f.payment()
		p.ReceiptNumber = tt.add
		if _, err := f.db.CreatePayment(ctx, p); err != nil {
			t.Fatalf("CreatePayment %q: %v", tt.add, err)
		}
		if got, err := f.db.NextPaymentReceiptNumber(ctx); err != nil || got != tt.want {
			t.Errorf("after %q: NextPaymentReceiptNumber = %q, %v; want %q", tt.add, got, err, tt.want)
		}
	}
}

func TestImportPaymentsAllOrNothing(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	good := f.payment()
	bad := f.payment()
	bad.Kind = "card"

	n, err := f.db.ImportPayments(ctx, []Payment{good, good, bad, good})
	var ie *PaymentImportError
	if n != 0 || !errors.As(err, &ie) || ie.Row != 3 || !errors.Is(err, ErrPaymentKind) {
		t.Fatalf("ImportPayments with a bad row = %d, %v; want row 3, ErrPaymentKind", n, err)
	}
	if list, _ := f.db.ListPayments(ctx); len(list) != 0 {
		t.Fatalf("after a failed import %d payments were saved, want 0", len(list))
	}

	other := f.payment()
	other.SupplierCode, other.Amount = f.otherCode, 2.5
	if n, err := f.db.ImportPayments(ctx, []Payment{good, other}); err != nil || n != 2 {
		t.Fatalf("ImportPayments = %d, %v; want 2", n, err)
	}
	if list, _ := f.db.ListPayments(ctx); len(list) != 2 {
		t.Errorf("after import %d payments, want 2", len(list))
	}
	if n, err := f.db.ImportPayments(ctx, nil); err != nil || n != 0 {
		t.Errorf("ImportPayments(nil) = %d, %v", n, err)
	}
}

func TestSeedPayments(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	bad := f.payment()
	bad.SupplierCode = "999"
	if _, err := f.db.SeedPayments(ctx, []Payment{f.payment(), bad}); !errors.Is(err, ErrUnknownSupplier) {
		t.Fatalf("seed with bad row: err = %v, want ErrUnknownSupplier", err)
	}
	if seeded, err := f.db.SeedPayments(ctx, []Payment{f.payment()}); err != nil || !seeded {
		t.Fatalf("SeedPayments = %v, %v", seeded, err)
	}
	if seeded, err := f.db.SeedPayments(ctx, []Payment{f.payment()}); err != nil || seeded {
		t.Errorf("second SeedPayments = %v, %v; want false, nil", seeded, err)
	}
}
