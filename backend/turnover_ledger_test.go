package backend

import (
	"context"
	"math"
	"strings"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// ledgerTestApp returns receiptTestApp with its note saved (2021-06-14,
// 45977.32 with VAT) and a valid manual entry at the note's purchase point.
func ledgerTestApp(t *testing.T) (*App, database.ReceiptNote, database.LedgerEntry) {
	t.Helper()
	a, note, item := receiptTestApp(t)
	saved, err := a.CreateReceiptNote(note)
	if err != nil {
		t.Fatal(err)
	}
	item.ReceiptNoteID = saved.ID
	if _, err := a.CreateReceiptNoteItem(item); err != nil {
		t.Fatal(err)
	}
	return a, saved, database.LedgerEntry{PurchasePointID: saved.PurchasePointID, Date: "2026-12-18",
		Description: "Prenos robe iz magacina", Debit: 1000}
}

func TestLedgerBindings(t *testing.T) {
	a, note, manual := ledgerTestApp(t)

	saved, err := a.CreateLedgerEntry(manual)
	if err != nil || saved.ID == 0 || saved.PurchasePointName != "Subotica" {
		t.Fatalf("CreateLedgerEntry = %+v, %v", saved, err)
	}
	saved.Credit = 250.255
	if saved, err = a.UpdateLedgerEntry(saved); err != nil || saved.Credit != 250.26 {
		t.Fatalf("UpdateLedgerEntry = %+v, %v", saved, err)
	}

	// One note that day: debit = its total with VAT, the passed values are ignored.
	auto, err := a.CreateLedgerEntry(database.LedgerEntry{PurchasePointID: note.PurchasePointID, Date: note.Date,
		Automatic: true, Description: "x", Debit: 1, Credit: 2})
	if err != nil || auto.Description != "Otkup po prijemnom listu 1/1" || auto.Debit != 45977.32 || auto.Credit != 0 || !auto.Automatic {
		t.Fatalf("CreateLedgerEntry(automatic) = %+v, %v", auto, err)
	}
	// Several notes: re-saving recomputes the description and debit.
	second := note
	second.Number = "1/2"
	if _, err := a.CreateReceiptNote(second); err != nil {
		t.Fatal(err)
	}
	if auto, err = a.UpdateLedgerEntry(auto); err != nil || auto.Description != "Otkup po prijemnim listovima 1/1 – 1/2" || auto.Debit != 45977.32 {
		t.Errorf("UpdateLedgerEntry(automatic) = %+v, %v; want both notes", auto, err)
	}

	list, err := a.ListLedgerEntries(note.PurchasePointID)
	if err != nil || len(list) != 2 || list[0] != auto || list[1] != saved {
		t.Errorf("ListLedgerEntries = %+v, %v; want oldest first", list, err)
	}
	if err := a.DeleteLedgerEntry(saved.ID); err != nil {
		t.Fatalf("DeleteLedgerEntry: %v", err)
	}
}

func TestLedgerBindingMessages(t *testing.T) {
	a, note, manual := ledgerTestApp(t)
	existing, err := a.CreateLedgerEntry(manual)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := a.CreateLedgerEntry(database.LedgerEntry{PurchasePointID: note.PurchasePointID, Date: note.Date, Automatic: true}); err != nil {
		t.Fatal(err)
	}
	with := func(change func(*database.LedgerEntry)) database.LedgerEntry {
		e := manual
		change(&e)
		return e
	}
	create := func(e database.LedgerEntry) func() error {
		return func() error { _, err := a.CreateLedgerEntry(e); return err }
	}
	tests := []struct {
		name string
		call func() error
		want string
	}{
		{"no purchase point", create(with(func(e *database.LedgerEntry) { e.PurchasePointID = 0; e.Date = "" })), "Izaberite otkupno mesto."},
		{"unknown purchase point", create(with(func(e *database.LedgerEntry) { e.PurchasePointID = 77; e.Date = "" })), "Otkupno mesto sa šifrom 77 ne postoji."},
		{"bad date", create(with(func(e *database.LedgerEntry) { e.Date = "18.12.2026"; e.Description = "" })), "Unesite ispravan datum."},
		{"empty description", create(with(func(e *database.LedgerEntry) { e.Description = " "; e.Debit = -1 })), "Unesite opis knjiženja."},
		{"description too long", create(with(func(e *database.LedgerEntry) { e.Description = strings.Repeat("Š", 201); e.Debit = -1 })), "Opis knjiženja može imati najviše 200 znakova."},
		{"negative debit", create(with(func(e *database.LedgerEntry) { e.Debit = -0.01; e.Credit = -1 })), "Zaduženje mora biti broj veći ili jednak nuli."},
		{"NaN credit", create(with(func(e *database.LedgerEntry) { e.Credit = math.NaN() })), "Razduženje mora biti broj veći ili jednak nuli."},
		{"no amount", create(with(func(e *database.LedgerEntry) { e.Debit = 0 })), "Unesite zaduženje ili razduženje."},
		{"automatic without notes", create(with(func(e *database.LedgerEntry) { e.Automatic = true; e.Description = "" })), "Nema prijemnih listova za taj datum i otkupno mesto."},
		{"automatic without items", func() error {
			empty := note
			empty.ID, empty.Number, empty.Date = 0, "2/1", "2021-06-20"
			if _, err := a.CreateReceiptNote(empty); err != nil {
				return err
			}
			return create(with(func(e *database.LedgerEntry) { e.Automatic = true; e.Date = "2021-06-20" }))()
		}, "Prijemni listovi za taj datum nemaju stavke."},
		{"automatic duplicate", create(with(func(e *database.LedgerEntry) { e.Automatic = true; e.Date = note.Date })), "Knjiženje za taj datum je već automatski obrađeno."},
		{"automatic duplicate on update", func() error {
			e := existing
			e.Automatic, e.Date = true, note.Date
			_, err := a.UpdateLedgerEntry(e)
			return err
		}, "Knjiženje za taj datum je već automatski obrađeno."},
		{"update missing", func() error {
			_, err := a.UpdateLedgerEntry(with(func(e *database.LedgerEntry) { e.ID = 999; e.PurchasePointID = 0 }))
			return err
		}, "Knjiženje ne postoji."},
		{"delete missing", func() error { return a.DeleteLedgerEntry(999) }, "Knjiženje ne postoji."},
		{"list no purchase point", func() error { _, err := a.ListLedgerEntries(0); return err }, "Izaberite otkupno mesto."},
		{"list unknown purchase point", func() error { _, err := a.ListLedgerEntries(55); return err }, "Otkupno mesto sa šifrom 55 ne postoji."},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.call(); err == nil || err.Error() != tt.want {
				t.Errorf("err = %v, want %q", err, tt.want)
			}
		})
	}

	// A purchase point with KEP entries (and no receipt notes) is in use.
	point, err := a.CreatePurchasePoint(database.PurchasePoint{Name: "Caric"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := a.CreateLedgerEntry(with(func(e *database.LedgerEntry) { e.PurchasePointID = point.ID })); err != nil {
		t.Fatal(err)
	}
	want := "Otkupno mesto ima prijemne listove ili knjiženja u KEP-u i ne može se obrisati."
	if err := a.DeletePurchasePoint(point.ID); err == nil || err.Error() != want {
		t.Errorf("DeletePurchasePoint with KEP entries: err = %v, want %q", err, want)
	}

	broken := newTestApp(t, context.DeadlineExceeded)
	if _, err := broken.CreateLedgerEntry(manual); err == nil || err.Error() != saveFailed {
		t.Errorf("CreateLedgerEntry without database: err = %v, want %q", err, saveFailed)
	}
	if _, err := broken.UpdateLedgerEntry(manual); err == nil || err.Error() != saveFailed {
		t.Errorf("UpdateLedgerEntry without database: err = %v, want %q", err, saveFailed)
	}
	if err := broken.DeleteLedgerEntry(1); err == nil || err.Error() != deleteFailed {
		t.Errorf("DeleteLedgerEntry without database: err = %v, want %q", err, deleteFailed)
	}
	if _, err := broken.ListLedgerEntries(1); err == nil {
		t.Error("ListLedgerEntries without database: want an error")
	}
}
