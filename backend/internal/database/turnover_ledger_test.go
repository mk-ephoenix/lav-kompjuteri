package database

import (
	"context"
	"errors"
	"math"
	"strings"
	"testing"
)

func (f receiptFixture) manualEntry(date, description string, debit, credit float64) LedgerEntry {
	return LedgerEntry{PurchasePointID: f.point.ID, Date: date, Description: description, Debit: debit, Credit: credit}
}

func TestLedgerEntryCRUD(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	db := f.db

	if list, err := db.ListLedgerEntries(ctx, f.point.ID); err != nil || list == nil || len(list) != 0 {
		t.Fatalf("ListLedgerEntries on empty table = %#v, %v", list, err)
	}
	in := f.manualEntry(" 2026-12-18 ", "  Prenos robe iz magacina ", 1200.456, 0)
	in.ID = 99
	in.PurchasePointName = "ignored"
	saved, err := db.CreateLedgerEntry(ctx, in)
	if err != nil {
		t.Fatalf("CreateLedgerEntry: %v", err)
	}
	want := LedgerEntry{ID: saved.ID, PurchasePointID: f.point.ID, PurchasePointName: "Subotica",
		Date: "2026-12-18", Description: "Prenos robe iz magacina", Debit: 1200.46}
	if saved != want || saved.ID == 99 {
		t.Errorf("CreateLedgerEntry = %+v, want %+v", saved, want)
	}
	// An older entry with a higher id is listed first (by date, then id).
	older, err := db.CreateLedgerEntry(ctx, f.manualEntry("2025-01-02", "Povrat robe dobavljaču", 0, 50))
	if err != nil {
		t.Fatal(err)
	}
	sameDay, err := db.CreateLedgerEntry(ctx, f.manualEntry("2026-12-18", "Prodaja robe – račun 15", 0, 10))
	if err != nil {
		t.Fatal(err)
	}
	list, err := db.ListLedgerEntries(ctx, f.point.ID)
	if err != nil || len(list) != 3 || list[0].ID != older.ID || list[1].ID != saved.ID || list[2].ID != sameDay.ID {
		t.Errorf("ListLedgerEntries = %+v, %v; want by date, then id", list, err)
	}
	other, err := db.CreatePurchasePoint(ctx, PurchasePoint{Name: "Caric"})
	if err != nil {
		t.Fatal(err)
	}
	if list, err := db.ListLedgerEntries(ctx, other.ID); err != nil || len(list) != 0 {
		t.Errorf("ListLedgerEntries(other point) = %+v, %v; want none", list, err)
	}

	saved.Credit = 5
	saved.PurchasePointID = other.ID
	updated, err := db.UpdateLedgerEntry(ctx, saved)
	if err != nil || updated.Credit != 5 || updated.PurchasePointName != "Caric" {
		t.Errorf("UpdateLedgerEntry = %+v, %v", updated, err)
	}
	if err := db.DeletePurchasePoint(ctx, other.ID); !errors.Is(err, ErrInUse) {
		t.Errorf("DeletePurchasePoint with ledger entries: err = %v, want ErrInUse", err)
	}
	if err := db.DeleteLedgerEntry(ctx, saved.ID); err != nil {
		t.Fatalf("DeleteLedgerEntry: %v", err)
	}
	if err := db.DeleteLedgerEntry(ctx, saved.ID); !errors.Is(err, ErrNotFound) {
		t.Errorf("second DeleteLedgerEntry: err = %v, want ErrNotFound", err)
	}
	if _, err := db.UpdateLedgerEntry(ctx, saved); !errors.Is(err, ErrNotFound) {
		t.Errorf("UpdateLedgerEntry of deleted: err = %v, want ErrNotFound", err)
	}
}

func TestLedgerEntryValidation(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	valid := f.manualEntry("2026-12-18", "Opis", 1, 0)
	with := func(change func(*LedgerEntry)) LedgerEntry {
		e := valid
		change(&e)
		return e
	}
	tests := []struct {
		name string
		in   LedgerEntry
		want error
	}{
		{"no purchase point", with(func(e *LedgerEntry) { e.PurchasePointID = 0; e.Date = "" }), ErrLedgerPurchasePoint},
		{"unknown purchase point", with(func(e *LedgerEntry) { e.PurchasePointID = 999; e.Date = "" }), ErrLedgerUnknownPurchasePoint},
		{"bad date", with(func(e *LedgerEntry) { e.Date = "2026-02-30"; e.Description = "" }), ErrLedgerDate},
		{"empty description", with(func(e *LedgerEntry) { e.Description = "  "; e.Debit = -1 }), ErrLedgerDescription},
		{"description too long", with(func(e *LedgerEntry) { e.Description = strings.Repeat("ž", 201); e.Debit = -1 }), ErrLedgerDescriptionLength},
		{"negative debit", with(func(e *LedgerEntry) { e.Debit = -1; e.Credit = -1 }), ErrLedgerDebit},
		{"NaN debit", with(func(e *LedgerEntry) { e.Debit = math.NaN() }), ErrLedgerDebit},
		{"infinite credit", with(func(e *LedgerEntry) { e.Credit = math.Inf(1) }), ErrLedgerCredit},
		{"both zero", with(func(e *LedgerEntry) { e.Debit = 0.001 }), ErrLedgerAmount},
		{"automatic without notes", with(func(e *LedgerEntry) { e.Automatic = true }), ErrLedgerNoReceiptNotes},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := f.db.CreateLedgerEntry(ctx, tt.in); !errors.Is(err, tt.want) {
				t.Errorf("err = %v, want %v", err, tt.want)
			}
		})
	}
	// 200 characters (runes, not bytes) are allowed.
	if e, err := f.db.CreateLedgerEntry(ctx, with(func(e *LedgerEntry) { e.Description = strings.Repeat("ž", 200) })); err != nil || len([]rune(e.Description)) != 200 {
		t.Errorf("200-character description = %q, %v; want saved", e.Description, err)
	}
	if _, err := f.db.ListLedgerEntries(ctx, 0); !errors.Is(err, ErrLedgerPurchasePoint) {
		t.Errorf("ListLedgerEntries(0): err = %v, want ErrLedgerPurchasePoint", err)
	}
	if _, err := f.db.ListLedgerEntries(ctx, 999); !errors.Is(err, ErrLedgerUnknownPurchasePoint) {
		t.Errorf("ListLedgerEntries(999): err = %v, want ErrLedgerUnknownPurchasePoint", err)
	}
}

func TestAutomaticLedgerEntry(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	db := f.db
	other, err := db.CreatePurchasePoint(ctx, PurchasePoint{Name: "Caric"})
	if err != nil {
		t.Fatal(err)
	}
	// 2026-06-15: two notes at the point (one without items) and one elsewhere.
	f.addNote(t, f.note("99", "2026-06-15"),
		ReceiptNoteItem{FruitID: f.raspberry.ID, Price: 277.78, Net: 150.47}, // 41797.56 + 4179.76
		ReceiptNoteItem{FruitID: f.cherry.ID, Price: 90, Net: 10.5})          // 945 + 189
	f.addNote(t, f.note("9536/2", "2026-06-15"))
	elsewhere := f.note("100", "2026-06-15")
	elsewhere.PurchasePointID = other.ID
	f.addNote(t, elsewhere, ReceiptNoteItem{FruitID: f.raspberry.ID, Price: 1, Net: 1})
	// 2026-06-16: one note.
	single := f.addNote(t, f.note("101", "2026-06-16"), ReceiptNoteItem{FruitID: f.raspberry.ID, Price: 100, Net: 2})

	auto := LedgerEntry{PurchasePointID: f.point.ID, Date: "2026-06-15", Automatic: true,
		Description: "ignored", Debit: 1, Credit: 7}
	saved, err := db.CreateLedgerEntry(ctx, auto)
	if err != nil {
		t.Fatalf("CreateLedgerEntry(automatic): %v", err)
	}
	want := LedgerEntry{ID: saved.ID, PurchasePointID: f.point.ID, PurchasePointName: "Subotica", Date: "2026-06-15",
		Description: "Otkup po prijemnim listovima 99 – 9536/2", Debit: 47111.32, Automatic: true}
	if saved != want {
		t.Errorf("automatic entry = %+v, want %+v", saved, want)
	}
	// The debit matches the daily report's totals for the point's notes.
	report, err := db.DailyReceiptReport(ctx, "2026-06-15")
	if err != nil || len(report) != 3 || round2(report[0].Total+report[1].Total) != saved.Debit {
		t.Errorf("DailyReceiptReport = %+v, %v; want totals summing to %v", report, err, saved.Debit)
	}

	if _, err := db.CreateLedgerEntry(ctx, auto); !errors.Is(err, ErrLedgerAutomaticExists) {
		t.Errorf("second automatic entry: err = %v, want ErrLedgerAutomaticExists", err)
	}
	// A manual entry on the same day, and an automatic one at another point, are fine.
	if _, err := db.CreateLedgerEntry(ctx, f.manualEntry("2026-06-15", "Prodaja robe", 0, 100)); err != nil {
		t.Errorf("manual entry on an automatic day: %v", err)
	}
	if e, err := db.CreateLedgerEntry(ctx, LedgerEntry{PurchasePointID: other.ID, Date: "2026-06-15", Automatic: true}); err != nil ||
		e.Description != "Otkup po prijemnom listu 100" || e.Debit != 1.1 {
		t.Errorf("automatic entry at the other point = %+v, %v", e, err)
	}

	// Re-saving recomputes from the notes; moving it to a day with one note too.
	if _, err := db.CreateReceiptNoteItem(ctx, ReceiptNoteItem{ReceiptNoteID: single.ID, FruitID: f.raspberry.ID,
		PackagingID: f.crate.ID, Price: 10, Net: 1}); err != nil {
		t.Fatal(err)
	}
	saved.Date = "2026-06-16"
	saved.Description, saved.Debit = "x", 5
	moved, err := db.UpdateLedgerEntry(ctx, saved)
	if err != nil || moved.Description != "Otkup po prijemnom listu 101" || moved.Debit != 231 || moved.Credit != 0 {
		t.Errorf("UpdateLedgerEntry(automatic) = %+v, %v; want note 101, 231.00", moved, err)
	}
	if again, err := db.UpdateLedgerEntry(ctx, moved); err != nil || again != moved {
		t.Errorf("re-saving the automatic entry = %+v, %v; want unchanged (no duplicate with itself)", again, err)
	}
	// Another automatic entry can't move onto its day.
	second, err := db.CreateLedgerEntry(ctx, auto)
	if err != nil {
		t.Fatalf("automatic entry on the freed day: %v", err)
	}
	second.Date = "2026-06-16"
	if _, err := db.UpdateLedgerEntry(ctx, second); !errors.Is(err, ErrLedgerAutomaticExists) {
		t.Errorf("moving onto an automatic day: err = %v, want ErrLedgerAutomaticExists", err)
	}
	// Switching automatic off keeps the passed manual values.
	moved.Automatic = false
	moved.Description, moved.Debit, moved.Credit = "Ručno", 0, 12
	if manual, err := db.UpdateLedgerEntry(ctx, moved); err != nil || manual.Automatic || manual.Description != "Ručno" || manual.Credit != 12 || manual.Debit != 0 {
		t.Errorf("switching automatic off = %+v, %v", manual, err)
	}
	if _, err := db.CreateLedgerEntry(ctx, LedgerEntry{PurchasePointID: f.point.ID, Date: "2026-06-17", Automatic: true}); !errors.Is(err, ErrLedgerNoReceiptNotes) {
		t.Errorf("automatic entry without notes: err = %v, want ErrLedgerNoReceiptNotes", err)
	}
	// Notes without items are reported before an existing automatic entry:
	// the day of the "second" entry loses its only items.
	f.addNote(t, f.note("102", "2026-06-17"))
	if _, err := db.CreateLedgerEntry(ctx, LedgerEntry{PurchasePointID: f.point.ID, Date: "2026-06-17", Automatic: true}); !errors.Is(err, ErrLedgerNoReceiptItems) {
		t.Errorf("automatic entry for notes without items: err = %v, want ErrLedgerNoReceiptItems", err)
	}
	items, err := db.ListReceiptNoteItems(ctx, f.addNote(t, f.note("103", "2026-06-18"),
		ReceiptNoteItem{FruitID: f.raspberry.ID, Price: 1, Net: 1}).ID)
	if err != nil {
		t.Fatal(err)
	}
	day18 := LedgerEntry{PurchasePointID: f.point.ID, Date: "2026-06-18", Automatic: true}
	if _, err := db.CreateLedgerEntry(ctx, day18); err != nil {
		t.Fatal(err)
	}
	if err := db.DeleteReceiptNoteItem(ctx, items[0].ID); err != nil {
		t.Fatal(err)
	}
	if _, err := db.CreateLedgerEntry(ctx, day18); !errors.Is(err, ErrLedgerNoReceiptItems) {
		t.Errorf("second automatic entry for notes without items: err = %v, want ErrLedgerNoReceiptItems first", err)
	}
}

func TestSeedLedgerEntries(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	f.addNote(t, f.note("1", "2021-06-14"), ReceiptNoteItem{FruitID: f.raspberry.ID, Price: 10, Net: 10})

	bad := []LedgerEntry{f.manualEntry("2021-06-14", "A", 1, 0), f.manualEntry("2021-06-14", "", 1, 0)}
	if _, err := f.db.SeedLedgerEntries(ctx, bad); !errors.Is(err, ErrLedgerDescription) {
		t.Fatalf("seed with bad row: err = %v, want ErrLedgerDescription", err)
	}
	seed := []LedgerEntry{
		{PurchasePointID: f.point.ID, Date: "2021-06-14", Automatic: true},
		f.manualEntry("2021-06-14", "Prodaja robe", 0, 20),
	}
	if seeded, err := f.db.SeedLedgerEntries(ctx, seed); err != nil || !seeded {
		t.Fatalf("SeedLedgerEntries = %v, %v", seeded, err)
	}
	if seeded, err := f.db.SeedLedgerEntries(ctx, seed); err != nil || seeded {
		t.Errorf("second SeedLedgerEntries = %v, %v; want false, nil", seeded, err)
	}
	list, _ := f.db.ListLedgerEntries(ctx, f.point.ID)
	if len(list) != 2 || list[0].Description != "Otkup po prijemnom listu 1" || list[0].Debit != 110 {
		t.Errorf("seeded entries = %+v, want the automatic one computed from note 1", list)
	}
}
