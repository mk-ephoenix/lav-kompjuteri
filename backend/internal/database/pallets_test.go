package database

import (
	"context"
	"database/sql"
	"errors"
	"math"
	"path/filepath"
	"strings"
	"testing"
)

// palletFixture is a receiptFixture with two notes: n1 (2026-06-14) with
// two raspberry items and a cherry item, n2 (2026-06-15) with one raspberry
// item. Items are by name: "r1", "r2", "c1" (n1), "r3" (n2).
type palletFixture struct {
	receiptFixture
	n1, n2 ReceiptNote
	items  map[string]ReceiptNoteItem
}

func newPalletFixture(t *testing.T) palletFixture {
	t.Helper()
	ctx := context.Background()
	f := palletFixture{receiptFixture: newReceiptFixture(t), items: map[string]ReceiptNoteItem{}}
	var err error
	if f.n1, err = f.db.CreateReceiptNote(ctx, f.note("95", "2026-06-14")); err != nil {
		t.Fatal(err)
	}
	n2 := f.note("166/1", "2026-06-15")
	n2.SupplierCode = f.otherCode
	if f.n2, err = f.db.CreateReceiptNote(ctx, n2); err != nil {
		t.Fatal(err)
	}
	for _, it := range []struct {
		name string
		item ReceiptNoteItem
	}{
		// 20 + 3 crates of 500 g = 11.5 kg packaging.
		{"r1", ReceiptNoteItem{ReceiptNoteID: f.n1.ID, FruitID: f.raspberry.ID, PackagingID: f.crate.ID, PackagingWeight: 500,
			Price: 277.78, Gross: 70.4, Net: 58.4, NewReceived: 20, OldReceived: 3, NewIssued: 5, OldIssued: 1}},
		// 7 crates of 350 g = 2.45 kg.
		{"r2", ReceiptNoteItem{ReceiptNoteID: f.n1.ID, FruitID: f.raspberry.ID, PackagingID: f.box.ID, PackagingWeight: 350,
			Price: 277.78, Gross: 30.333, Net: 25.555, NewReceived: 7}},
		{"c1", ReceiptNoteItem{ReceiptNoteID: f.n1.ID, FruitID: f.cherry.ID, PackagingID: f.crate.ID, PackagingWeight: 500,
			Price: 90, Gross: 150, Net: 140, NewReceived: 20}},
		// 1 crate of 1234.5 g = 1.2345 -> 1.23 kg.
		{"r3", ReceiptNoteItem{ReceiptNoteID: f.n2.ID, FruitID: f.raspberry.ID, PackagingID: f.crate.ID, PackagingWeight: 1234.5,
			Price: 277.78, Gross: 12, Net: 10, OldReceived: 1}},
	} {
		saved, err := f.db.CreateReceiptNoteItem(ctx, it.item)
		if err != nil {
			t.Fatal(err)
		}
		f.items[it.name] = saved
	}
	return f
}

func (f palletFixture) pallet(number string) Pallet {
	return Pallet{Number: number, Date: "2026-06-16", FruitID: f.raspberry.ID, PalletWeight: 25}
}

func near(a, b float64) bool { return math.Abs(a-b) < 0.005 }

// TestMigration13KeepsPallets builds a version 12 database with a frozen
// pallet and checks that opening it keeps the pallet with weight 0, drops
// the stored gross and crates, and adds pallet_items.
func TestMigration13KeepsPallets(t *testing.T) {
	ctx := context.Background()
	path := filepath.Join(t.TempDir(), FileName)

	raw, err := sql.Open("sqlite", path)
	if err != nil {
		t.Fatal(err)
	}
	for i, m := range migrations[:12] {
		if _, err := raw.ExecContext(ctx, m); err != nil {
			t.Fatalf("migration %d: %v", i+1, err)
		}
	}
	for _, q := range []string{
		"PRAGMA user_version = 12",
		"INSERT INTO fruits (id, name) VALUES (4, 'Sveza kupina')",
		"INSERT INTO freezings (id, number, tunnel, on_date) VALUES (2, 3, '1', '2025-07-05')",
		"INSERT INTO pallets (id, number, date, fruit_id, gross, crates, freezing_id) VALUES (5, 'KU1', '2025-07-02', 4, 880, 110, 2)",
		"INSERT INTO pallets (id, number, date, fruit_id, gross, crates) VALUES (6, 'KU5', '2025-07-20', 4, 240, 30)",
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
	list, err := db.ListPallets(ctx)
	want := []Pallet{
		{ID: 6, Number: "KU5", Date: "2025-07-20", FruitID: 4, FruitName: "Sveza kupina"},
		{ID: 5, Number: "KU1", Date: "2025-07-02", FruitID: 4, FruitName: "Sveza kupina", FreezingID: 2, FreezingNumber: 3},
	}
	if err != nil || len(list) != 2 || list[0] != want[0] || list[1] != want[1] {
		t.Fatalf("pallets after migration = %+v, %v; want %+v", list, err, want)
	}
	var n int
	if err := db.sql.QueryRowContext(ctx, "SELECT count(*) FROM pragma_table_info('pallets') WHERE name IN ('gross', 'crates')").Scan(&n); err != nil || n != 0 {
		t.Errorf("pallets still has %d of gross / crates (%v)", n, err)
	}
	if items, err := db.ListPalletItems(ctx, 6); err != nil || len(items) != 0 {
		t.Errorf("ListPalletItems after migration = %+v, %v", items, err)
	}
}

func TestPalletCRUDAndMasses(t *testing.T) {
	ctx := context.Background()
	f := newPalletFixture(t)
	db := f.db

	if list, err := db.ListPallets(ctx); err != nil || list == nil || len(list) != 0 {
		t.Fatalf("ListPallets on empty table = %#v, %v", list, err)
	}
	in := Pallet{ID: 99, Number: " MA1 ", Date: " 2026-06-16 ", FruitID: f.raspberry.ID, PalletWeight: 20.255,
		NetMass: 5, Gross: 7, Crates: 3, FreezingID: 4, FreezingNumber: 4}
	saved, err := db.CreatePallet(ctx, in)
	if err != nil {
		t.Fatalf("CreatePallet: %v", err)
	}
	want := Pallet{ID: saved.ID, Number: "MA1", Date: "2026-06-16", FruitID: f.raspberry.ID, FruitName: "Sveza malina",
		PalletWeight: 20.26, Gross: 20.26}
	if saved != want || saved.ID == 99 {
		t.Errorf("CreatePallet = %+v, want %+v (new id, trimmed, rounded, empty, on no freezing)", saved, want)
	}

	// Masses are the sums of the items.
	for _, name := range []string{"r1", "r2", "r3"} {
		if _, err := db.AddPalletItem(ctx, saved.ID, f.items[name].ID); err != nil {
			t.Fatalf("AddPalletItem(%s): %v", name, err)
		}
	}
	p, err := getPallet(ctx, db.sql, saved.ID)
	if err != nil {
		t.Fatal(err)
	}
	// net 58.4 + 25.56 + 10; packaging 11.5 + 2.45 + 1.23; crates 23 + 7 + 1.
	if !near(p.NetMass, 93.96) || !near(p.PackagingMass, 15.18) || p.Crates != 31 || !near(p.Gross, 93.96+15.18+20.26) {
		t.Errorf("pallet masses = %+v, want net 93.96, packaging 15.18, 31 crates, gross 129.40", p)
	}

	// They follow later changes of a receipt note item.
	r1 := f.items["r1"]
	r1.Net, r1.NewReceived = 60, 30
	if _, err := db.UpdateReceiptNoteItem(ctx, r1); err != nil {
		t.Fatal(err)
	}
	list, err := db.ListPallets(ctx)
	if err != nil || len(list) != 1 {
		t.Fatalf("ListPallets = %+v, %v", list, err)
	}
	p = list[0]
	// r1: 30 + 3 crates = 16.5 kg packaging.
	if !near(p.NetMass, 95.56) || !near(p.PackagingMass, 20.18) || p.Crates != 41 || !near(p.Gross, 95.56+20.18+20.26) {
		t.Errorf("pallet masses after the item changed = %+v, want net 95.56, packaging 20.18, 41 crates", p)
	}

	// Newest first: date, then id, descending.
	older, err := db.CreatePallet(ctx, Pallet{Number: "MA2", Date: "2026-06-15", FruitID: f.raspberry.ID})
	if err != nil {
		t.Fatal(err)
	}
	same, err := db.CreatePallet(ctx, Pallet{Number: "MA3", Date: "2026-06-16", FruitID: f.cherry.ID})
	if err != nil {
		t.Fatal(err)
	}
	list, err = db.ListPallets(ctx)
	if err != nil || len(list) != 3 || list[0].ID != same.ID || list[1].ID != saved.ID || list[2].ID != older.ID {
		t.Errorf("ListPallets = %+v, %v; want MA3, MA1, MA2", list, err)
	}

	// Update: number, date, weight; its own number is not a duplicate.
	upd := p
	upd.Number, upd.Date, upd.PalletWeight = "ma1", "2026-06-17", 0
	got, err := db.UpdatePallet(ctx, upd)
	if err != nil || got.Number != "ma1" || got.Date != "2026-06-17" || got.PalletWeight != 0 || !near(got.Gross, 95.56+20.18) {
		t.Errorf("UpdatePallet = %+v, %v", got, err)
	}
	// The fruit of a pallet with items can't change; of an empty one it can.
	upd.FruitID = f.cherry.ID
	if _, err := db.UpdatePallet(ctx, upd); !errors.Is(err, ErrPalletFruitHasItems) {
		t.Errorf("UpdatePallet changing the fruit of a filled pallet: err = %v, want ErrPalletFruitHasItems", err)
	}
	older.FruitID = f.cherry.ID
	if got, err := db.UpdatePallet(ctx, older); err != nil || got.FruitName != "Visnja" {
		t.Errorf("UpdatePallet changing the fruit of an empty pallet = %+v, %v", got, err)
	}
	if _, err := db.UpdatePallet(ctx, Pallet{ID: 999}); !errors.Is(err, ErrPalletNotFound) {
		t.Errorf("UpdatePallet(missing) err = %v, want ErrPalletNotFound first", err)
	}

	// Deleting releases the items.
	if err := db.DeletePallet(ctx, saved.ID); err != nil {
		t.Fatalf("DeletePallet: %v", err)
	}
	if items, err := db.ListFreeReceiptNoteItems(ctx, f.n1.ID, f.raspberry.ID); err != nil || len(items) != 2 {
		t.Errorf("free items after DeletePallet = %+v, %v; want r1, r2", items, err)
	}
	if err := db.DeletePallet(ctx, saved.ID); !errors.Is(err, ErrPalletNotFound) {
		t.Errorf("DeletePallet twice: err = %v, want ErrPalletNotFound", err)
	}
	if _, err := db.ListPalletItems(ctx, saved.ID); !errors.Is(err, ErrPalletNotFound) {
		t.Errorf("ListPalletItems(deleted) err = %v, want ErrPalletNotFound", err)
	}
}

func TestPalletValidation(t *testing.T) {
	ctx := context.Background()
	f := newPalletFixture(t)
	if _, err := f.db.CreatePallet(ctx, f.pallet("SJ4")); err != nil {
		t.Fatal(err)
	}
	with := func(change func(*Pallet)) Pallet {
		p := f.pallet("SJ5")
		change(&p)
		return p
	}
	tests := []struct {
		name string
		in   Pallet
		want error
	}{
		{"no fruit", with(func(p *Pallet) { p.FruitID = 0; p.Number = "" }), ErrPalletFruit},
		{"unknown fruit", with(func(p *Pallet) { p.FruitID = 999; p.Number = "" }), ErrPalletUnknownFruit},
		{"empty number", with(func(p *Pallet) { p.Number = "  "; p.Date = "" }), ErrPalletNumberEmpty},
		{"long number", with(func(p *Pallet) { p.Number = strings.Repeat("Š", MaxPalletNumber+1); p.Date = "" }), ErrPalletNumberLength},
		{"taken number", with(func(p *Pallet) { p.Number = " SJ4 "; p.Date = "" }), ErrPalletNumberTaken},
		{"taken number, other case", with(func(p *Pallet) { p.Number = "sj4"; p.Date = "" }), ErrPalletNumberTaken},
		{"empty date", with(func(p *Pallet) { p.Date = ""; p.PalletWeight = -1 }), ErrPalletDate},
		{"bad date", with(func(p *Pallet) { p.Date = "16.06.2026" }), ErrPalletDate},
		{"negative weight", with(func(p *Pallet) { p.PalletWeight = -0.01 }), ErrPalletWeight},
		{"NaN weight", with(func(p *Pallet) { p.PalletWeight = math.NaN() }), ErrPalletWeight},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := f.db.CreatePallet(ctx, tt.in)
			if !errors.Is(err, tt.want) || !errors.Is(err, ErrInvalidPallet) {
				t.Errorf("CreatePallet err = %v, want %v", err, tt.want)
			}
		})
	}
	// The length limit is inclusive and counts characters, not bytes.
	if _, err := f.db.CreatePallet(ctx, with(func(p *Pallet) { p.Number = strings.Repeat("Š", MaxPalletNumber) })); err != nil {
		t.Errorf("CreatePallet at the limit: %v", err)
	}
}

func TestNextPalletNumber(t *testing.T) {
	ctx := context.Background()
	f := newPalletFixture(t)
	for _, n := range []string{"SJ3", "sj9", "SJ12x", "SJA40", "MA7", "B_2", "SK"} {
		if _, err := f.db.CreatePallet(ctx, f.pallet(n)); err != nil {
			t.Fatal(err)
		}
	}
	tests := []struct {
		prefix, want string
	}{
		{"SJ", "SJ13"},   // 12 (from SJ12x) beats 9 and 3, as numbers
		{"sj", "sj13"},   // case-insensitive; the prefix is kept as typed
		{" MA ", "MA8"},  // trimmed
		{"KU", "KU1"},    // none yet
		{"B_", "B_3"},    // one-word fruit prefix
		{"SK", "SK1"},    // "SK" alone has no number
		{"SJA", "SJA41"}, // SJA40 counts for SJA, not for SJ
	}
	for _, tt := range tests {
		if got, err := f.db.NextPalletNumber(ctx, tt.prefix); err != nil || got != tt.want {
			t.Errorf("NextPalletNumber(%q) = %q, %v; want %q", tt.prefix, got, err, tt.want)
		}
	}
	if _, err := f.db.NextPalletNumber(ctx, " "); !errors.Is(err, ErrPalletPrefix) {
		t.Errorf("NextPalletNumber(empty) err = %v, want ErrPalletPrefix", err)
	}
}

func TestPalletItems(t *testing.T) {
	ctx := context.Background()
	f := newPalletFixture(t)
	db := f.db
	p, err := db.CreatePallet(ctx, f.pallet("MA1"))
	if err != nil {
		t.Fatal(err)
	}
	other, err := db.CreatePallet(ctx, f.pallet("MA2"))
	if err != nil {
		t.Fatal(err)
	}

	// Free notes of the fruit, newest first; the cherry note is the same note.
	notes, err := db.ListFreeReceiptNotes(ctx, f.raspberry.ID)
	if err != nil || len(notes) != 2 || notes[0].ID != f.n2.ID || notes[1].ID != f.n1.ID {
		t.Fatalf("ListFreeReceiptNotes = %+v, %v; want 166/1, 95", notes, err)
	}
	if notes[0] != (FreeReceiptNote{ID: f.n2.ID, Number: "166/1", Date: "2026-06-15", SupplierCode: "200", SupplierName: "JOVIC"}) {
		t.Errorf("free note = %+v", notes[0])
	}
	if list, err := db.ListFreeReceiptNotes(ctx, 999); err != nil || list == nil || len(list) != 0 {
		t.Errorf("ListFreeReceiptNotes(unknown fruit) = %#v, %v; want empty", list, err)
	}
	free, err := db.ListFreeReceiptNoteItems(ctx, f.n1.ID, f.raspberry.ID)
	if err != nil || len(free) != 2 || free[0].ID != f.items["r1"].ID || free[1].ID != f.items["r2"].ID {
		t.Fatalf("ListFreeReceiptNoteItems = %+v, %v; want r1, r2", free, err)
	}
	wantFree := FreeReceiptNoteItem{ID: f.items["r1"].ID, ReceiptNoteID: f.n1.ID, ReceiptNoteNumber: "95", Date: "2026-06-14",
		SupplierCode: "100", SupplierName: "PETROVIC", FruitID: f.raspberry.ID, FruitName: "Sveza malina",
		PackagingName: "Gajba 6/1", Price: 277.78, Gross: 70.4, Net: 58.4, Received: 23, Issued: 6, PackagingMass: 11.5}
	if free[0] != wantFree {
		t.Errorf("free item = %+v, want %+v", free[0], wantFree)
	}

	// Add: returns the item; it leaves the free lists.
	it, err := db.AddPalletItem(ctx, p.ID, f.items["r3"].ID)
	if err != nil {
		t.Fatalf("AddPalletItem: %v", err)
	}
	wantItem := PalletItem{ID: it.ID, PalletID: p.ID, ReceiptNoteItemID: f.items["r3"].ID, ReceiptNoteID: f.n2.ID,
		ReceiptNoteNumber: "166/1", ReceiptNoteDate: "2026-06-15", SupplierCode: "200", SupplierName: "JOVIC",
		FruitID: f.raspberry.ID, FruitName: "Sveza malina", PackagingName: "Gajba 6/1", Price: 277.78, Gross: 12, Net: 10,
		Crates: 1, PackagingMass: 1.23}
	if it != wantItem {
		t.Errorf("AddPalletItem = %+v, want %+v", it, wantItem)
	}
	if notes, err := db.ListFreeReceiptNotes(ctx, f.raspberry.ID); err != nil || len(notes) != 1 || notes[0].ID != f.n1.ID {
		t.Errorf("ListFreeReceiptNotes after adding r3 = %+v, %v; want only 95", notes, err)
	}
	if _, err := db.AddPalletItem(ctx, p.ID, f.items["r1"].ID); err != nil {
		t.Fatal(err)
	}
	items, err := db.ListPalletItems(ctx, p.ID)
	if err != nil || len(items) != 2 || items[0] != wantItem || items[1].ReceiptNoteItemID != f.items["r1"].ID {
		t.Errorf("ListPalletItems = %+v, %v; want r3, r1 (in the order added)", items, err)
	}

	// Add errors, in order.
	var onOne *ItemOnPalletError
	for _, id := range []int64{p.ID, other.ID} { // this pallet or another one
		_, err := db.AddPalletItem(ctx, id, f.items["r3"].ID)
		if !errors.As(err, &onOne) || onOne.PalletNumber != "MA1" || !errors.Is(err, ErrItemOnPallet) {
			t.Errorf("AddPalletItem of an item on MA1 to %d: err = %v, want ItemOnPalletError(MA1)", id, err)
		}
	}
	if _, err := db.AddPalletItem(ctx, p.ID, f.items["c1"].ID); !errors.Is(err, ErrPalletItemFruit) {
		t.Errorf("AddPalletItem of another fruit: err = %v, want ErrPalletItemFruit", err)
	}
	if _, err := db.AddPalletItem(ctx, 999, 999); !errors.Is(err, ErrPalletNotFound) {
		t.Errorf("AddPalletItem(missing pallet) err = %v, want ErrPalletNotFound first", err)
	}
	if _, err := db.AddPalletItem(ctx, p.ID, 999); !errors.Is(err, ErrPalletItemNotFound) || errors.Is(err, ErrPalletNotFound) {
		t.Errorf("AddPalletItem(missing item) err = %v, want ErrPalletItemNotFound", err)
	}

	// Remove.
	if err := db.RemovePalletItem(ctx, it.ID); err != nil {
		t.Fatalf("RemovePalletItem: %v", err)
	}
	if err := db.RemovePalletItem(ctx, it.ID); !errors.Is(err, ErrPalletItemNotOnPallet) {
		t.Errorf("RemovePalletItem twice: err = %v, want ErrPalletItemNotOnPallet", err)
	}
	if _, err := db.AddPalletItem(ctx, other.ID, f.items["r3"].ID); err != nil {
		t.Errorf("AddPalletItem of a removed item to another pallet: %v", err)
	}

	// A pallet on a freezing is locked.
	fr, err := db.CreateFreezing(ctx, validFreezing())
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.AddFreezingPallet(ctx, fr.ID, p.ID); err != nil {
		t.Fatal(err)
	}
	var frozen *PalletFrozenError
	isFrozen := func(err error) bool {
		return errors.As(err, &frozen) && frozen.FreezingNumber == fr.Number && errors.Is(err, ErrPalletFrozen)
	}
	if _, err := db.AddPalletItem(ctx, p.ID, f.items["r2"].ID); !isFrozen(err) {
		t.Errorf("AddPalletItem to a frozen pallet: err = %v, want PalletFrozenError", err)
	}
	if err := db.RemovePalletItem(ctx, items[1].ID); !isFrozen(err) {
		t.Errorf("RemovePalletItem from a frozen pallet: err = %v, want PalletFrozenError", err)
	}
	frozenPallet := p
	frozenPallet.PalletWeight = 30
	if _, err := db.UpdatePallet(ctx, frozenPallet); !isFrozen(err) {
		t.Errorf("UpdatePallet of a frozen pallet: err = %v, want PalletFrozenError", err)
	}
	if err := db.DeletePallet(ctx, p.ID); !isFrozen(err) {
		t.Errorf("DeletePallet of a frozen pallet: err = %v, want PalletFrozenError", err)
	}
	if list, err := db.ListFreezingPallets(ctx, fr.ID); err != nil || len(list) != 1 || !near(list[0].NetMass, 58.4) || list[0].Crates != 23 {
		t.Errorf("ListFreezingPallets = %+v, %v; want MA1 with r1's masses", list, err)
	}
	// Released again, it can be changed.
	if _, err := db.RemoveFreezingPallet(ctx, fr.ID, p.ID); err != nil {
		t.Fatal(err)
	}
	if err := db.RemovePalletItem(ctx, items[1].ID); err != nil {
		t.Errorf("RemovePalletItem after the freezing released the pallet: %v", err)
	}
}

// A receipt note item on a pallet, or its note, can't be deleted, and the
// item keeps its fruit; other changes are fine.
func TestReceiptItemOnPallet(t *testing.T) {
	ctx := context.Background()
	f := newPalletFixture(t)
	db := f.db
	p, err := db.CreatePallet(ctx, f.pallet("MA4"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.AddPalletItem(ctx, p.ID, f.items["r2"].ID); err != nil {
		t.Fatal(err)
	}

	var onOne *ItemOnPalletError
	if err := db.DeleteReceiptNoteItem(ctx, f.items["r2"].ID); !errors.As(err, &onOne) || onOne.PalletNumber != "MA4" || !errors.Is(err, ErrInUse) {
		t.Errorf("DeleteReceiptNoteItem on a pallet: err = %v, want ItemOnPalletError(MA4)", err)
	}
	if err := db.DeleteReceiptNote(ctx, f.n1.ID); !errors.As(err, &onOne) || onOne.PalletNumber != "MA4" {
		t.Errorf("DeleteReceiptNote with an item on a pallet: err = %v, want ItemOnPalletError(MA4)", err)
	}
	if items, err := db.ListReceiptNoteItems(ctx, f.n1.ID); err != nil || len(items) != 3 {
		t.Errorf("items after the refused deletes = %d, %v; want 3", len(items), err)
	}
	r2 := f.items["r2"]
	r2.FruitID = f.cherry.ID
	if _, err := db.UpdateReceiptNoteItem(ctx, r2); !errors.Is(err, ErrItemFruitOnPallet) || !errors.As(err, &onOne) {
		t.Errorf("UpdateReceiptNoteItem changing the fruit: err = %v, want ErrItemFruitOnPallet", err)
	}
	r2.FruitID, r2.Net = f.raspberry.ID, 20
	if _, err := db.UpdateReceiptNoteItem(ctx, r2); err != nil {
		t.Errorf("UpdateReceiptNoteItem keeping the fruit: %v", err)
	}
	// Other items and notes are deleted as before.
	if err := db.DeleteReceiptNoteItem(ctx, f.items["r1"].ID); err != nil {
		t.Errorf("DeleteReceiptNoteItem of a free item: %v", err)
	}
	if err := db.DeleteReceiptNote(ctx, f.n2.ID); err != nil {
		t.Errorf("DeleteReceiptNote without pallet items: %v", err)
	}
	if err := db.DeleteReceiptNoteItem(ctx, 999); !errors.Is(err, ErrNotFound) {
		t.Errorf("DeleteReceiptNoteItem(missing) err = %v, want ErrNotFound", err)
	}
	if err := db.DeleteReceiptNote(ctx, 999); !errors.Is(err, ErrNotFound) {
		t.Errorf("DeleteReceiptNote(missing) err = %v, want ErrNotFound", err)
	}
	// Once the pallet is gone, the note can be deleted.
	if err := db.DeletePallet(ctx, p.ID); err != nil {
		t.Fatal(err)
	}
	if err := db.DeleteReceiptNote(ctx, f.n1.ID); err != nil {
		t.Errorf("DeleteReceiptNote after the pallet was deleted: %v", err)
	}
}

func TestSeedPalletItems(t *testing.T) {
	ctx := context.Background()
	f := newPalletFixture(t)
	db := f.db
	if _, err := db.SeedPallets(ctx, []Pallet{
		{Number: "MA1", Date: "2026-06-14", FruitID: f.raspberry.ID},
		{Number: "MA2", Date: "2026-06-20", FruitID: f.raspberry.ID},
		{Number: "VI1", Date: "2026-06-20", FruitID: f.cherry.ID},
	}); err != nil {
		t.Fatal(err)
	}
	extra := ReceiptNoteSeed{Note: f.note("200", "2026-06-13"), Items: []ReceiptNoteItem{
		{FruitID: f.raspberry.ID, PackagingID: f.crate.ID, PackagingWeight: 500, Net: 5, NewReceived: 2},
	}}
	again := ReceiptNoteSeed{Note: f.note("95", "2026-06-13")} // exists: skipped
	ok, err := db.SeedPalletItems(ctx, []ReceiptNoteSeed{extra, again}, []PalletFill{
		{Number: "MA1", PalletWeight: 20.555, Items: 5}, // only items dated on or before 2026-06-14
		{Number: "MA2", PalletWeight: 25, Items: 1},
		{Number: "NOPE", Items: 3},
		{Number: "VI1", Items: 0},
	})
	if !ok || err != nil {
		t.Fatalf("SeedPalletItems = %v, %v", ok, err)
	}
	list, err := db.ListPallets(ctx)
	if err != nil {
		t.Fatal(err)
	}
	counts := map[string]int{}
	weights := map[string]float64{}
	for _, p := range list {
		items, err := db.ListPalletItems(ctx, p.ID)
		if err != nil {
			t.Fatal(err)
		}
		counts[p.Number] = len(items)
		weights[p.Number] = p.PalletWeight
		if p.Number == "MA1" && (len(items) != 3 || items[0].ReceiptNoteNumber != "200") {
			t.Errorf("MA1 items = %+v; want 200's, r1, r2 (oldest first)", items)
		}
	}
	if counts["MA1"] != 3 || counts["MA2"] != 1 || counts["VI1"] != 0 || weights["MA1"] != 20.56 || weights["MA2"] != 25 {
		t.Errorf("seeded counts %v, weights %v", counts, weights)
	}
	if notes, err := db.ListReceiptNotes(ctx); err != nil || len(notes) != 3 {
		t.Errorf("receipt notes = %d, %v; want 200 added, 95 not again", len(notes), err)
	}
	if ok, err := db.SeedPalletItems(ctx, nil, []PalletFill{{Number: "VI1", Items: 1}}); ok || err != nil {
		t.Errorf("SeedPalletItems on a filled table = %v, %v; want false, nil", ok, err)
	}
}

// Pallet masses are the sums of what the items show: packaging is rounded
// per item in one place (Go), also where SQLite's round() would differ
// (1 crate × 245 g, 3 × 105 g), in every list that returns pallets.
func TestPalletMassesMatchItems(t *testing.T) {
	ctx := context.Background()
	f := newPalletFixture(t)
	db := f.db
	p, err := db.CreatePallet(ctx, f.pallet("MA9"))
	if err != nil {
		t.Fatal(err)
	}
	for _, it := range []ReceiptNoteItem{
		{ReceiptNoteID: f.n1.ID, FruitID: f.raspberry.ID, PackagingID: f.crate.ID, PackagingWeight: 245, Net: 1.11, NewReceived: 1},
		{ReceiptNoteID: f.n1.ID, FruitID: f.raspberry.ID, PackagingID: f.box.ID, PackagingWeight: 105, Net: 2.22, OldReceived: 3},
		{ReceiptNoteID: f.n2.ID, FruitID: f.raspberry.ID, PackagingID: f.crate.ID, PackagingWeight: 245, Net: 3.33, NewReceived: 1},
	} {
		saved, err := db.CreateReceiptNoteItem(ctx, it)
		if err != nil {
			t.Fatal(err)
		}
		if _, err := db.AddPalletItem(ctx, p.ID, saved.ID); err != nil {
			t.Fatal(err)
		}
	}
	items, err := db.ListPalletItems(ctx, p.ID)
	if err != nil || len(items) != 3 {
		t.Fatalf("ListPalletItems = %+v, %v", items, err)
	}
	var net, packaging float64
	crates := 0
	for _, it := range items {
		if it.PackagingMass != packagingMass(it.Crates, map[int]float64{1: 245, 3: 105}[it.Crates]) {
			t.Errorf("item packaging mass %v for %d crates", it.PackagingMass, it.Crates)
		}
		net += it.Net
		packaging += it.PackagingMass
		crates += it.Crates
	}
	check := func(where string, got Pallet) {
		t.Helper()
		if !near(got.NetMass, net) || !near(got.PackagingMass, packaging) || got.Crates != crates ||
			!near(got.Gross, round2(net+packaging+got.PalletWeight)) {
			t.Errorf("%s: pallet %+v, want net %.2f, packaging %.2f (sum of items), %d crates", where, got, net, packaging, crates)
		}
	}
	list, err := db.ListPallets(ctx)
	if err != nil || len(list) != 1 {
		t.Fatalf("ListPallets = %+v, %v", list, err)
	}
	check("ListPallets", list[0])
	formed, err := db.ListFormedPallets(ctx)
	if err != nil || len(formed) != 1 {
		t.Fatalf("ListFormedPallets = %+v, %v", formed, err)
	}
	check("ListFormedPallets", formed[0])
	fr, err := db.CreateFreezing(ctx, validFreezing())
	if err != nil {
		t.Fatal(err)
	}
	moved, err := db.AddFreezingPallet(ctx, fr.ID, p.ID)
	if err != nil {
		t.Fatal(err)
	}
	check("AddFreezingPallet", moved)
	on, err := db.ListFreezingPallets(ctx, fr.ID)
	if err != nil || len(on) != 1 {
		t.Fatalf("ListFreezingPallets = %+v, %v", on, err)
	}
	check("ListFreezingPallets", on[0])
}

// Pallet numbers are unique ignoring case like NextPalletNumber, also for
// letters outside ASCII (š / Š).
func TestPalletNumberUnicodeCase(t *testing.T) {
	ctx := context.Background()
	f := newPalletFixture(t)
	saved, err := f.db.CreatePallet(ctx, f.pallet("Šk1"))
	if err != nil {
		t.Fatal(err)
	}
	for _, n := range []string{"šk1", "ŠK1", " šK1 "} {
		if _, err := f.db.CreatePallet(ctx, f.pallet(n)); !errors.Is(err, ErrPalletNumberTaken) {
			t.Errorf("CreatePallet(%q) err = %v, want ErrPalletNumberTaken", n, err)
		}
	}
	if next, err := f.db.NextPalletNumber(ctx, "šk"); err != nil || next != "šk2" {
		t.Errorf("NextPalletNumber(šk) = %q, %v; want šk2", next, err)
	}
	// Its own number in another case is not a duplicate.
	saved.Number = "šk1"
	if got, err := f.db.UpdatePallet(ctx, saved); err != nil || got.Number != "šk1" {
		t.Errorf("UpdatePallet with its own number in another case = %+v, %v", got, err)
	}
}

// An item on a pallet that is on a freezing can't change at all; released
// from the freezing it can again.
func TestReceiptItemOnFrozenPallet(t *testing.T) {
	ctx := context.Background()
	f := newPalletFixture(t)
	db := f.db
	p, err := db.CreatePallet(ctx, f.pallet("MA4"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.AddPalletItem(ctx, p.ID, f.items["r1"].ID); err != nil {
		t.Fatal(err)
	}
	fr, err := db.CreateFreezing(ctx, validFreezing())
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.AddFreezingPallet(ctx, fr.ID, p.ID); err != nil {
		t.Fatal(err)
	}
	r1 := f.items["r1"]
	var onOne *ItemOnPalletError
	for _, change := range []func(*ReceiptNoteItem){
		func(it *ReceiptNoteItem) { it.Net = 1 },
		func(it *ReceiptNoteItem) { it.Price = -1 }, // before the item's own checks
		func(*ReceiptNoteItem) {},                   // even an unchanged save
	} {
		it := r1
		change(&it)
		if _, err := db.UpdateReceiptNoteItem(ctx, it); !errors.Is(err, ErrItemOnFrozenPallet) || !errors.As(err, &onOne) || onOne.PalletNumber != "MA4" {
			t.Errorf("UpdateReceiptNoteItem on a frozen pallet: err = %v, want ErrItemOnFrozenPallet (MA4)", err)
		}
	}
	if _, err := db.UpdateReceiptNoteItem(ctx, ReceiptNoteItem{ID: 999}); !errors.Is(err, ErrNotFound) {
		t.Errorf("UpdateReceiptNoteItem(missing) err = %v, want ErrNotFound first", err)
	}
	// Other items of the note stay editable.
	r2 := f.items["r2"]
	r2.Net = 30
	if _, err := db.UpdateReceiptNoteItem(ctx, r2); err != nil {
		t.Errorf("UpdateReceiptNoteItem of a free item: %v", err)
	}
	if _, err := db.RemoveFreezingPallet(ctx, fr.ID, p.ID); err != nil {
		t.Fatal(err)
	}
	r1.Net = 1
	if _, err := db.UpdateReceiptNoteItem(ctx, r1); err != nil {
		t.Errorf("UpdateReceiptNoteItem after the freezing released the pallet: %v", err)
	}
}

// A pallet with items may change its number, date and pallet weight (not
// its fruit) while it is on no freezing.
func TestUpdateFilledPallet(t *testing.T) {
	ctx := context.Background()
	f := newPalletFixture(t)
	db := f.db
	p, err := db.CreatePallet(ctx, f.pallet("MA4"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.AddPalletItem(ctx, p.ID, f.items["r1"].ID); err != nil {
		t.Fatal(err)
	}
	p.Number, p.Date, p.PalletWeight = "MA40", "2026-06-20", 100
	got, err := db.UpdatePallet(ctx, p)
	if err != nil || got.Number != "MA40" || got.Date != "2026-06-20" || got.PalletWeight != 100 ||
		!near(got.NetMass, 58.4) || !near(got.Gross, 58.4+11.5+100) {
		t.Errorf("UpdatePallet of a filled pallet = %+v, %v", got, err)
	}
	if items, err := db.ListPalletItems(ctx, p.ID); err != nil || len(items) != 1 {
		t.Errorf("items after UpdatePallet = %+v, %v; want kept", items, err)
	}
}
