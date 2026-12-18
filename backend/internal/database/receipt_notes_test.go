package database

import (
	"context"
	"errors"
	"math"
	"testing"
)

// receiptFixture is a database with one supplier ("100"), one purchase point,
// two packagings and two fruits (10 % and 20 % VAT).
type receiptFixture struct {
	db                  *DB
	point               PurchasePoint
	crate, box          Packaging
	raspberry, cherry   Fruit
	supplier, otherCode string
}

func newReceiptFixture(t *testing.T) receiptFixture {
	t.Helper()
	ctx := context.Background()
	f := receiptFixture{db: openTestDB(t), supplier: "100", otherCode: "200"}
	var err error
	must := func(err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	_, err = f.db.CreateSupplier(ctx, Supplier{Code: f.supplier, Name: "PETROVIC"})
	must(err)
	_, err = f.db.CreateSupplier(ctx, Supplier{Code: f.otherCode, Name: "JOVIC"})
	must(err)
	f.point, err = f.db.CreatePurchasePoint(ctx, PurchasePoint{Name: "Subotica"})
	must(err)
	f.crate, err = f.db.CreatePackaging(ctx, Packaging{Name: "Gajba 6/1", Weight: 500})
	must(err)
	f.box, err = f.db.CreatePackaging(ctx, Packaging{Name: "Kutija", Weight: 350})
	must(err)
	_, err = f.db.SeedFruits(ctx, []Fruit{{Name: "Sveza malina", VATRate: 10}, {Name: "Visnja", VATRate: 20}})
	must(err)
	fruits, err := f.db.ListFruits(ctx)
	must(err)
	f.raspberry, f.cherry = fruits[0], fruits[1]
	return f
}

func (f receiptFixture) note(number, date string) ReceiptNote {
	return ReceiptNote{Number: number, PurchasePointID: f.point.ID, Date: date,
		SupplierCode: f.supplier, PaymentDays: 60, PaymentType: PaymentTypeTransfer}
}

func TestListFruitsAndSeed(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	if list, err := db.ListFruits(ctx); err != nil || list == nil || len(list) != 0 {
		t.Fatalf("ListFruits on empty table = %#v, %v", list, err)
	}
	if _, err := db.SeedFruits(ctx, []Fruit{{Name: "A"}, {Name: " "}}); !errors.Is(err, ErrFruitName) {
		t.Fatalf("seed with bad row: err = %v, want ErrFruitName", err)
	}
	if seeded, err := db.SeedFruits(ctx, []Fruit{{Name: "visnja", VATRate: 10}, {Name: "Malina", VATRate: 20}}); err != nil || !seeded {
		t.Fatalf("SeedFruits = %v, %v", seeded, err)
	}
	if seeded, err := db.SeedFruits(ctx, []Fruit{{Name: "C"}}); err != nil || seeded {
		t.Errorf("second SeedFruits = %v, %v; want false, nil", seeded, err)
	}
	list, _ := db.ListFruits(ctx)
	if len(list) != 2 || list[0].Name != "visnja" || list[1].Name != "Malina" || list[1].VATRate != 20 {
		t.Errorf("ListFruits = %+v, want by id, with the seeded VAT rates", list)
	}
}

func TestReceiptNoteCRUD(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	db := f.db

	if list, err := db.ListReceiptNotes(ctx); err != nil || list == nil || len(list) != 0 {
		t.Fatalf("ListReceiptNotes on empty table = %#v, %v", list, err)
	}
	in := f.note(" 99 ", "2021-06-14")
	in.ID = 42
	in.Note = " napomena "
	first, err := db.CreateReceiptNote(ctx, in)
	if err != nil {
		t.Fatalf("CreateReceiptNote: %v", err)
	}
	want := ReceiptNote{ID: first.ID, Number: "99", PurchasePointID: f.point.ID, PurchasePointName: "Subotica",
		Date: "2021-06-14", SupplierCode: "100", SupplierName: "PETROVIC", PaymentDays: 60,
		PaymentType: PaymentTypeTransfer, Note: "napomena"}
	if first.ID == 42 || first != want {
		t.Errorf("CreateReceiptNote = %+v, want %+v", first, want)
	}
	second, err := db.CreateReceiptNote(ctx, f.note("9525/1", "2021-06-15"))
	if err != nil {
		t.Fatalf("CreateReceiptNote second: %v", err)
	}
	if list, _ := db.ListReceiptNotes(ctx); len(list) != 2 || list[0] != second || list[1] != first {
		t.Fatalf("ListReceiptNotes = %+v, want newest first", list)
	}

	// Update: another supplier, payment type and the same number again.
	second.SupplierCode = f.otherCode
	second.PaymentType = PaymentTypeCash
	updated, err := db.UpdateReceiptNote(ctx, second)
	if err != nil {
		t.Fatalf("UpdateReceiptNote: %v", err)
	}
	if updated.SupplierName != "JOVIC" || updated.PaymentType != PaymentTypeCash || updated.Number != "9525/1" {
		t.Errorf("UpdateReceiptNote = %+v", updated)
	}

	// The supplier's code changes; the note follows (it stores the id).
	if _, err := db.UpdateSupplier(ctx, f.otherCode, Supplier{Code: "201", Name: "JOVIC"}); err != nil {
		t.Fatal(err)
	}
	if list, _ := db.ListReceiptNotes(ctx); list[0].SupplierCode != "201" {
		t.Errorf("after supplier code change: %+v", list[0])
	}

	// Items are deleted with their note.
	if _, err := db.CreateReceiptNoteItem(ctx, ReceiptNoteItem{ReceiptNoteID: first.ID, FruitID: f.raspberry.ID, PackagingID: f.crate.ID}); err != nil {
		t.Fatal(err)
	}
	if err := db.DeleteReceiptNote(ctx, first.ID); err != nil {
		t.Fatalf("DeleteReceiptNote: %v", err)
	}
	if items, _ := db.ListReceiptNoteItems(ctx, first.ID); len(items) != 0 {
		t.Errorf("items after note delete = %+v, want none", items)
	}
	if list, _ := db.ListReceiptNotes(ctx); len(list) != 1 {
		t.Errorf("after delete: %d notes, want 1", len(list))
	}
}

func TestReceiptNoteErrors(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	db := f.db
	existing, err := db.CreateReceiptNote(ctx, f.note("1/1", "2021-06-14"))
	if err != nil {
		t.Fatal(err)
	}
	with := func(change func(*ReceiptNote)) ReceiptNote {
		n := f.note("2/1", "2021-06-14")
		change(&n)
		return n
	}

	tests := []struct {
		name string
		note ReceiptNote
		want error
	}{
		{"no purchase point", with(func(n *ReceiptNote) { n.PurchasePointID = 0; n.Number = "" }), ErrNotePurchasePoint},
		{"unknown purchase point", with(func(n *ReceiptNote) { n.PurchasePointID = 99 }), ErrNotePurchasePoint},
		{"empty number", with(func(n *ReceiptNote) { n.Number = "  "; n.Date = "" }), ErrNoteNumberEmpty},
		{"number taken", with(func(n *ReceiptNote) { n.Number = " 1/1 " }), ErrDuplicateNoteNumber},
		{"empty date", with(func(n *ReceiptNote) { n.Date = "" }), ErrNoteDate},
		{"bad date", with(func(n *ReceiptNote) { n.Date = "2021-02-30" }), ErrNoteDate},
		{"short date", with(func(n *ReceiptNote) { n.Date = "2021-6-14" }), ErrNoteDate},
		{"empty supplier", with(func(n *ReceiptNote) { n.SupplierCode = " "; n.PaymentDays = -1 }), ErrNoteSupplierEmpty},
		{"unknown supplier", with(func(n *ReceiptNote) { n.SupplierCode = "999" }), ErrUnknownSupplier},
		{"negative days", with(func(n *ReceiptNote) { n.PaymentDays = -1; n.PaymentType = "" }), ErrNotePaymentDays},
		{"bad payment type", with(func(n *ReceiptNote) { n.PaymentType = "card" }), ErrNotePaymentType},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := db.CreateReceiptNote(ctx, tt.note); !errors.Is(err, tt.want) {
				t.Errorf("CreateReceiptNote: err = %v, want %v", err, tt.want)
			}
		})
	}

	// Keeping its own number is not a duplicate; missing notes are ErrNotFound.
	if _, err := db.UpdateReceiptNote(ctx, existing); err != nil {
		t.Errorf("UpdateReceiptNote with own number: %v", err)
	}
	missing := f.note("5/1", "2021-06-14")
	missing.ID = 999
	if _, err := db.UpdateReceiptNote(ctx, missing); !errors.Is(err, ErrNotFound) {
		t.Errorf("UpdateReceiptNote missing: err = %v, want ErrNotFound", err)
	}
	if err := db.DeleteReceiptNote(ctx, 999); !errors.Is(err, ErrNotFound) {
		t.Errorf("DeleteReceiptNote missing: err = %v, want ErrNotFound", err)
	}
}

func TestReceiptNoteItemCRUD(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	db := f.db
	note, err := db.CreateReceiptNote(ctx, f.note("99", "2021-06-14"))
	if err != nil {
		t.Fatal(err)
	}

	if items, err := db.ListReceiptNoteItems(ctx, note.ID); err != nil || items == nil || len(items) != 0 {
		t.Fatalf("ListReceiptNoteItems on empty note = %#v, %v", items, err)
	}
	item, err := db.CreateReceiptNoteItem(ctx, ReceiptNoteItem{ID: 77, ReceiptNoteID: note.ID,
		FruitID: f.raspberry.ID, PackagingID: f.crate.ID, PackagingWeight: 500, Price: 277.781,
		Gross: 181.47, Net: 150.47, VATRate: 99, NewReceived: 62})
	if err != nil {
		t.Fatalf("CreateReceiptNoteItem: %v", err)
	}
	want := ReceiptNoteItem{ID: item.ID, ReceiptNoteID: note.ID, FruitID: f.raspberry.ID, FruitName: "Sveza malina",
		PackagingID: f.crate.ID, PackagingName: "Gajba 6/1", PackagingWeight: 500, Price: 277.78,
		Gross: 181.47, Net: 150.47, VATRate: 10, NewReceived: 62}
	if item.ID == 77 || item != want {
		t.Errorf("CreateReceiptNoteItem = %+v, want %+v (rate from the fruit, price rounded)", item, want)
	}

	item.FruitID = f.cherry.ID
	item.PackagingID = f.box.ID
	item.ReceiptNoteID = 12345 // ignored: the item stays on its note
	item.OldIssued = 3
	updated, err := db.UpdateReceiptNoteItem(ctx, item)
	if err != nil {
		t.Fatalf("UpdateReceiptNoteItem: %v", err)
	}
	if updated.VATRate != 20 || updated.FruitName != "Visnja" || updated.PackagingName != "Kutija" ||
		updated.ReceiptNoteID != note.ID || updated.OldIssued != 3 {
		t.Errorf("UpdateReceiptNoteItem = %+v", updated)
	}
	if items, _ := db.ListReceiptNoteItems(ctx, note.ID); len(items) != 1 || items[0] != updated {
		t.Errorf("ListReceiptNoteItems = %+v, want [%+v]", items, updated)
	}
	if err := db.DeleteReceiptNoteItem(ctx, item.ID); err != nil {
		t.Fatalf("DeleteReceiptNoteItem: %v", err)
	}
	if err := db.DeleteReceiptNoteItem(ctx, item.ID); !errors.Is(err, ErrNotFound) {
		t.Errorf("DeleteReceiptNoteItem again: err = %v, want ErrNotFound", err)
	}
}

func TestReceiptNoteItemErrors(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	note, err := f.db.CreateReceiptNote(ctx, f.note("99", "2021-06-14"))
	if err != nil {
		t.Fatal(err)
	}
	with := func(change func(*ReceiptNoteItem)) ReceiptNoteItem {
		it := ReceiptNoteItem{ReceiptNoteID: note.ID, FruitID: f.raspberry.ID, PackagingID: f.crate.ID}
		change(&it)
		return it
	}

	tests := []struct {
		name string
		item ReceiptNoteItem
		want error
	}{
		{"no note", with(func(it *ReceiptNoteItem) { it.ReceiptNoteID = 0; it.FruitID = 0 }), ErrItemNoteMissing},
		{"no fruit", with(func(it *ReceiptNoteItem) { it.FruitID = 0; it.PackagingID = 0 }), ErrItemFruit},
		{"unknown fruit", with(func(it *ReceiptNoteItem) { it.FruitID = 99 }), ErrItemFruit},
		{"no packaging", with(func(it *ReceiptNoteItem) { it.PackagingID = 0; it.Price = -1 }), ErrItemPackaging},
		{"negative weight", with(func(it *ReceiptNoteItem) { it.PackagingWeight = -1; it.Price = -1 }), ErrItemPackagingWeight},
		{"NaN price", with(func(it *ReceiptNoteItem) { it.Price = math.NaN() }), ErrItemPrice},
		{"infinite gross", with(func(it *ReceiptNoteItem) { it.Gross = math.Inf(1) }), ErrItemGross},
		{"negative net", with(func(it *ReceiptNoteItem) { it.Net = -0.5; it.NewIssued = -1 }), ErrItemNet},
		{"negative counter", with(func(it *ReceiptNoteItem) { it.OldReceived = -1 }), ErrItemCount},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := f.db.CreateReceiptNoteItem(ctx, tt.item); !errors.Is(err, tt.want) {
				t.Errorf("CreateReceiptNoteItem: err = %v, want %v", err, tt.want)
			}
		})
	}
	if _, err := f.db.UpdateReceiptNoteItem(ctx, with(func(it *ReceiptNoteItem) { it.ID = 999 })); !errors.Is(err, ErrNotFound) {
		t.Errorf("UpdateReceiptNoteItem missing: err = %v, want ErrNotFound", err)
	}
}

func TestNextReceiptNoteNumber(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)

	tests := []struct {
		name string
		add  string // number of a note created before the call ("" = none)
		want string
	}{
		{"empty table", "", "1"},
		{"plain number", "99", "100"},
		{"number with point", "9525/1", "9526"},
		{"lower number does not win", "120/3", "9526"},
		{"no leading digits ignored", "A-77777", "9526"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if tt.add != "" {
				if _, err := f.db.CreateReceiptNote(ctx, f.note(tt.add, "2021-06-14")); err != nil {
					t.Fatal(err)
				}
			}
			if got, err := f.db.NextReceiptNoteNumber(ctx); err != nil || got != tt.want {
				t.Errorf("NextReceiptNoteNumber() = %q, %v; want %q", got, err, tt.want)
			}
		})
	}
}

// addNote creates n with items (crate packaging unless set).
func (f receiptFixture) addNote(t *testing.T, n ReceiptNote, items ...ReceiptNoteItem) ReceiptNote {
	t.Helper()
	ctx := context.Background()
	saved, err := f.db.CreateReceiptNote(ctx, n)
	if err != nil {
		t.Fatal(err)
	}
	for _, it := range items {
		it.ReceiptNoteID = saved.ID
		if it.PackagingID == 0 {
			it.PackagingID = f.crate.ID
		}
		if _, err := f.db.CreateReceiptNoteItem(ctx, it); err != nil {
			t.Fatal(err)
		}
	}
	return saved
}

func TestDailyReceiptReport(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	// 150.47 * 277.78 = 41797.5566 -> 41797.56, VAT 10 % 4179.76
	// 298.33 * 277.78 = 82870.1074 -> 82870.11, VAT 10 % 8287.01
	// 10 * 100 = 1000, VAT 20 % 200
	a := f.addNote(t, f.note("99", "2021-06-14"),
		ReceiptNoteItem{FruitID: f.raspberry.ID, Price: 277.78, Net: 150.47},
		ReceiptNoteItem{FruitID: f.raspberry.ID, Price: 277.78, Net: 298.33},
		ReceiptNoteItem{FruitID: f.cherry.ID, Price: 100, Net: 10})
	other := f.note("98", "2021-06-14")
	other.SupplierCode = f.otherCode
	empty := f.addNote(t, other)
	f.addNote(t, f.note("97", "2021-06-13"), ReceiptNoteItem{FruitID: f.cherry.ID, Price: 1, Net: 1})

	rows, err := f.db.DailyReceiptReport(ctx, "2021-06-14")
	if err != nil {
		t.Fatalf("DailyReceiptReport: %v", err)
	}
	want := []DailyReceiptRow{
		{ID: a.ID, Number: "99", Date: "2021-06-14", Base: 125667.67, VATRate: 20, VAT: 12666.77, Total: 138334.44},
		{ID: empty.ID, Number: "98", Date: "2021-06-14"},
	}
	if len(rows) != len(want) {
		t.Fatalf("DailyReceiptReport = %+v, want %+v", rows, want)
	}
	for i := range want {
		if rows[i] != want[i] {
			t.Errorf("row %d = %+v, want %+v", i, rows[i], want[i])
		}
	}
	if rows, err := f.db.DailyReceiptReport(ctx, "2000-01-01"); err != nil || rows == nil || len(rows) != 0 {
		t.Errorf("DailyReceiptReport on a day without notes = %#v, %v", rows, err)
	}
	if _, err := f.db.DailyReceiptReport(ctx, "14.06.2021"); !errors.Is(err, ErrNoteDate) {
		t.Errorf("DailyReceiptReport bad date: err = %v, want ErrNoteDate", err)
	}
}

func TestSupplierBalance(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	f.addNote(t, f.note("1", "2021-06-14"),
		ReceiptNoteItem{FruitID: f.raspberry.ID, Price: 100, Net: 10, NewReceived: 5, OldIssued: 2}) // 1000 + 100
	f.addNote(t, f.note("2", "2021-06-15"),
		ReceiptNoteItem{FruitID: f.cherry.ID, Price: 50, Net: 2, NewIssued: 1, OldReceived: 4}) // 100 + 20
	other := f.note("3", "2021-06-15")
	other.SupplierCode = f.otherCode
	f.addNote(t, other, ReceiptNoteItem{FruitID: f.cherry.ID, Price: 1000, Net: 1})

	if _, err := f.db.SeedSupplierPayments(ctx, []SupplierPayment{
		{SupplierCode: f.supplier, Date: "2021-06-20", Kind: PaymentFinancial, Amount: 500},
		{SupplierCode: f.supplier, Date: "2021-06-21", Kind: PaymentFinancial, Amount: 100.5},
		{SupplierCode: f.supplier, Date: "2021-06-21", Kind: PaymentGoods, Amount: 19.5},
		{SupplierCode: f.otherCode, Date: "2021-06-21", Kind: PaymentGoods, Amount: 1},
	}); err != nil {
		t.Fatal(err)
	}

	got, err := f.db.SupplierBalance(ctx, " 100 ")
	if err != nil {
		t.Fatalf("SupplierBalance: %v", err)
	}
	want := SupplierBalance{GoodsValue: 1220, FinancialPaid: 600.5, GoodsPaid: 19.5, Balance: 600,
		PackagingReceivedNew: 5, PackagingReceivedOld: 4, PackagingIssuedNew: 1, PackagingIssuedOld: 2}
	if got != want {
		t.Errorf("SupplierBalance = %+v, want %+v", got, want)
	}

	if _, err := f.db.CreateSupplier(ctx, Supplier{Code: "300", Name: "NEW"}); err != nil {
		t.Fatal(err)
	}
	if got, err := f.db.SupplierBalance(ctx, "300"); err != nil || got != (SupplierBalance{}) {
		t.Errorf("SupplierBalance without notes = %+v, %v; want zeros", got, err)
	}
	if _, err := f.db.SupplierBalance(ctx, ""); !errors.Is(err, ErrNoteSupplierEmpty) {
		t.Errorf("SupplierBalance empty code: err = %v", err)
	}
	if _, err := f.db.SupplierBalance(ctx, "999"); !errors.Is(err, ErrUnknownSupplier) {
		t.Errorf("SupplierBalance unknown code: err = %v", err)
	}
}

func TestSeedSupplierPayments(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)

	tests := []struct {
		name string
		p    SupplierPayment
		want error
	}{
		{"bad kind", SupplierPayment{SupplierCode: f.supplier, Date: "2021-06-14", Kind: "cash"}, ErrInvalidSupplierPayment},
		{"bad date", SupplierPayment{SupplierCode: f.supplier, Date: "x", Kind: PaymentGoods}, ErrInvalidSupplierPayment},
		{"negative amount", SupplierPayment{SupplierCode: f.supplier, Date: "2021-06-14", Kind: PaymentGoods, Amount: -1}, ErrInvalidSupplierPayment},
		{"unknown supplier", SupplierPayment{SupplierCode: "999", Date: "2021-06-14", Kind: PaymentGoods}, ErrUnknownSupplier},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := f.db.SeedSupplierPayments(ctx, []SupplierPayment{tt.p}); !errors.Is(err, tt.want) {
				t.Errorf("err = %v, want %v", err, tt.want)
			}
		})
	}
	ok := SupplierPayment{SupplierCode: f.supplier, Date: "2021-06-14", Kind: PaymentGoods, Amount: 1}
	if seeded, err := f.db.SeedSupplierPayments(ctx, []SupplierPayment{ok}); err != nil || !seeded {
		t.Fatalf("SeedSupplierPayments = %v, %v", seeded, err)
	}
	if seeded, err := f.db.SeedSupplierPayments(ctx, []SupplierPayment{ok}); err != nil || seeded {
		t.Errorf("second SeedSupplierPayments = %v, %v; want false, nil", seeded, err)
	}
}

func TestSeedReceiptNotes(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	item := ReceiptNoteItem{FruitID: f.raspberry.ID, PackagingID: f.crate.ID, Price: 1, Net: 1}

	bad := []ReceiptNoteSeed{
		{Note: f.note("1", "2021-06-14"), Items: []ReceiptNoteItem{item}},
		{Note: f.note("2", "2021-06-14"), Items: []ReceiptNoteItem{{FruitID: 999, PackagingID: f.crate.ID}}},
	}
	if _, err := f.db.SeedReceiptNotes(ctx, bad); !errors.Is(err, ErrItemFruit) {
		t.Fatalf("seed with bad item: err = %v, want ErrItemFruit", err)
	}
	if list, _ := f.db.ListReceiptNotes(ctx); len(list) != 0 {
		t.Fatalf("after failed seed: %d notes, want 0", len(list))
	}
	good := []ReceiptNoteSeed{{Note: f.note("1", "2021-06-14"), Items: []ReceiptNoteItem{item, item}}}
	if seeded, err := f.db.SeedReceiptNotes(ctx, good); err != nil || !seeded {
		t.Fatalf("SeedReceiptNotes = %v, %v", seeded, err)
	}
	if seeded, err := f.db.SeedReceiptNotes(ctx, good); err != nil || seeded {
		t.Errorf("second SeedReceiptNotes = %v, %v; want false, nil", seeded, err)
	}
	list, _ := f.db.ListReceiptNotes(ctx)
	if items, _ := f.db.ListReceiptNoteItems(ctx, list[0].ID); len(list) != 1 || len(items) != 2 {
		t.Errorf("after seed: %d notes, %d items; want 1, 2", len(list), len(items))
	}
}

// Deleting a supplier, packaging or purchase point that a receipt note uses
// fails with ErrInUse (foreign keys are on) and leaves the row in place.
func TestDeleteReferencedRowsIsInUse(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	f.addNote(t, f.note("1", "2021-06-14"), ReceiptNoteItem{FruitID: f.raspberry.ID, PackagingID: f.crate.ID})

	tests := []struct {
		name string
		run  func() error
	}{
		{"supplier", func() error { return f.db.DeleteSupplier(ctx, f.supplier) }},
		{"packaging", func() error { return f.db.DeletePackaging(ctx, f.crate.ID) }},
		{"purchase point", func() error { return f.db.DeletePurchasePoint(ctx, f.point.ID) }},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.run(); !errors.Is(err, ErrInUse) {
				t.Errorf("err = %v, want ErrInUse", err)
			}
		})
	}
	// Unused rows can still be deleted.
	if err := f.db.DeletePackaging(ctx, f.box.ID); err != nil {
		t.Errorf("DeletePackaging unused: %v", err)
	}
	if err := f.db.DeleteSupplier(ctx, f.otherCode); err != nil {
		t.Errorf("DeleteSupplier unused: %v", err)
	}
}
