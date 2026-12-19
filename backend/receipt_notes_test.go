package backend

import (
	"context"
	"math"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// receiptTestApp returns an app with supplier "100", a purchase point, a
// packaging and a fruit, plus a valid note and item to change in tests.
func receiptTestApp(t *testing.T) (*App, database.ReceiptNote, database.ReceiptNoteItem) {
	t.Helper()
	a := newTestApp(t, nil)
	db, ctx, err := a.database()
	if err != nil {
		t.Fatal(err)
	}
	if _, err := a.CreateSupplier(database.Supplier{Code: "100", Name: "PETROVIC"}); err != nil {
		t.Fatal(err)
	}
	point, err := a.CreatePurchasePoint(database.PurchasePoint{Name: "Subotica"})
	if err != nil {
		t.Fatal(err)
	}
	crate, err := a.CreatePackaging(database.Packaging{Name: "Gajba 6/1", Weight: 500})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.SeedFruits(ctx, []database.Fruit{{Name: "Sveza malina Vilamet", VATRate: 10}}); err != nil {
		t.Fatal(err)
	}
	fruits, err := a.ListFruits()
	if err != nil || len(fruits) != 1 {
		t.Fatalf("ListFruits = %+v, %v", fruits, err)
	}
	note := database.ReceiptNote{Number: "1/1", PurchasePointID: point.ID, Date: "2021-06-14",
		SupplierCode: "100", PaymentDays: 60, PaymentType: database.PaymentTypeTransfer}
	item := database.ReceiptNoteItem{FruitID: fruits[0].ID, PackagingID: crate.ID, PackagingWeight: 500,
		Price: 277.78, Gross: 181.47, Net: 150.47, NewReceived: 62}
	return a, note, item
}

func TestReceiptNoteBindings(t *testing.T) {
	a, note, item := receiptTestApp(t)

	if got, err := a.NextReceiptNoteNumber(); err != nil || got != "1" {
		t.Errorf("NextReceiptNoteNumber on empty table = %q, %v; want 1", got, err)
	}
	saved, err := a.CreateReceiptNote(note)
	if err != nil {
		t.Fatalf("CreateReceiptNote: %v", err)
	}
	if saved.SupplierName != "PETROVIC" || saved.PurchasePointName != "Subotica" {
		t.Errorf("CreateReceiptNote = %+v, want joined names", saved)
	}
	saved.PaymentDays = 30
	if saved, err = a.UpdateReceiptNote(saved); err != nil || saved.PaymentDays != 30 {
		t.Fatalf("UpdateReceiptNote = %+v, %v", saved, err)
	}
	if got, _ := a.NextReceiptNoteNumber(); got != "2" {
		t.Errorf("NextReceiptNoteNumber = %q, want 2", got)
	}

	item.ReceiptNoteID = saved.ID
	it, err := a.CreateReceiptNoteItem(item)
	if err != nil || it.VATRate != 10 || it.FruitName != "Sveza malina Vilamet" {
		t.Fatalf("CreateReceiptNoteItem = %+v, %v", it, err)
	}
	it.OldIssued = 2
	if it, err = a.UpdateReceiptNoteItem(it); err != nil || it.OldIssued != 2 {
		t.Fatalf("UpdateReceiptNoteItem = %+v, %v", it, err)
	}
	if items, err := a.ListReceiptNoteItems(saved.ID); err != nil || len(items) != 1 {
		t.Fatalf("ListReceiptNoteItems = %+v, %v", items, err)
	}
	// 150.47 * 277.78 = 41797.56, VAT 10 % = 4179.76
	rows, err := a.DailyReceiptReport("2021-06-14")
	if err != nil || len(rows) != 1 || rows[0].Total != 45977.32 {
		t.Errorf("DailyReceiptReport = %+v, %v; want one row, total 45977.32", rows, err)
	}
	if b, err := a.GetSupplierBalance("100"); err != nil || b.GoodsValue != 45977.32 || b.Balance != 45977.32 || b.PackagingReceivedNew != 62 {
		t.Errorf("GetSupplierBalance = %+v, %v", b, err)
	}

	if err := a.DeleteReceiptNoteItem(it.ID); err != nil {
		t.Fatalf("DeleteReceiptNoteItem: %v", err)
	}
	if err := a.DeleteReceiptNote(saved.ID); err != nil {
		t.Fatalf("DeleteReceiptNote: %v", err)
	}
	if list, err := a.ListReceiptNotes(); err != nil || len(list) != 0 {
		t.Errorf("ListReceiptNotes after delete = %+v, %v", list, err)
	}
}

// The receipt note screen shows these messages as they are.
func TestReceiptNoteErrorMessages(t *testing.T) {
	a, note, item := receiptTestApp(t)
	existing, err := a.CreateReceiptNote(note)
	if err != nil {
		t.Fatal(err)
	}
	item.ReceiptNoteID = existing.ID
	saved, err := a.CreateReceiptNoteItem(item)
	if err != nil {
		t.Fatal(err)
	}
	createNote := func(change func(*database.ReceiptNote)) func() error {
		return func() error {
			n := note
			n.Number = "2/1"
			change(&n)
			_, err := a.CreateReceiptNote(n)
			return err
		}
	}
	createItem := func(change func(*database.ReceiptNoteItem)) func() error {
		return func() error {
			it := item
			change(&it)
			_, err := a.CreateReceiptNoteItem(it)
			return err
		}
	}

	tests := []struct {
		name string
		run  func() error
		want string
	}{
		{"no purchase point", createNote(func(n *database.ReceiptNote) { n.PurchasePointID = 0 }), "Izaberite otkupno mesto."},
		{"empty number", createNote(func(n *database.ReceiptNote) { n.Number = " " }), "Unesite broj dokumenta."},
		{"number taken", createNote(func(n *database.ReceiptNote) { n.Number = " 1/1 " }), "Prijemni list sa brojem 1/1 već postoji."},
		{"bad date", createNote(func(n *database.ReceiptNote) { n.Date = "14.06.2021" }), "Unesite ispravan datum."},
		{"no supplier", createNote(func(n *database.ReceiptNote) { n.SupplierCode = "" }), "Izaberite dobavljača."},
		{"unknown supplier", createNote(func(n *database.ReceiptNote) { n.SupplierCode = " 999 " }), "Dobavljač sa šifrom 999 ne postoji."},
		{"negative days", createNote(func(n *database.ReceiptNote) { n.PaymentDays = -1 }), "Rok isplate mora biti ceo broj veći ili jednak nuli."},
		{"bad payment type", createNote(func(n *database.ReceiptNote) { n.PaymentType = "" }), "Izaberite tip isplate."},
		{"note missing on update", func() error {
			n := existing
			n.ID = 999
			_, err := a.UpdateReceiptNote(n)
			return err
		}, "Prijemni list ne postoji."},
		{"note missing on delete", func() error { return a.DeleteReceiptNote(999) }, "Prijemni list ne postoji."},

		{"item without note", createItem(func(it *database.ReceiptNoteItem) { it.ReceiptNoteID = 999 }), "Prijemni list ne postoji."},
		{"no fruit", createItem(func(it *database.ReceiptNoteItem) { it.FruitID = 0 }), "Izaberite vrstu voća."},
		{"no packaging", createItem(func(it *database.ReceiptNoteItem) { it.PackagingID = 0 }), "Izaberite ambalažu."},
		{"negative weight", createItem(func(it *database.ReceiptNoteItem) { it.PackagingWeight = -1 }), "Tezina mora biti broj veći ili jednak nuli."},
		{"NaN price", createItem(func(it *database.ReceiptNoteItem) { it.Price = math.NaN() }), "Cena mora biti broj veći ili jednak nuli."},
		{"negative gross", createItem(func(it *database.ReceiptNoteItem) { it.Gross = -1 }), "Bruto mora biti broj veći ili jednak nuli."},
		{"infinite net", createItem(func(it *database.ReceiptNoteItem) { it.Net = math.Inf(-1) }), "Neto mora biti broj veći ili jednak nuli."},
		{"negative counter", createItem(func(it *database.ReceiptNoteItem) { it.NewIssued = -1 }), "Broj ambalaže mora biti ceo broj veći ili jednak nuli."},
		{"item missing on update", func() error {
			it := saved
			it.ID = 999
			_, err := a.UpdateReceiptNoteItem(it)
			return err
		}, "Stavka ne postoji."},
		{"item missing on delete", func() error { return a.DeleteReceiptNoteItem(999) }, "Stavka ne postoji."},

		{"report bad date", func() error { _, err := a.DailyReceiptReport(""); return err }, "Unesite ispravan datum."},
		{"balance no supplier", func() error { _, err := a.GetSupplierBalance(" "); return err }, "Izaberite dobavljača."},
		{"balance unknown supplier", func() error { _, err := a.GetSupplierBalance("999"); return err }, "Dobavljač sa šifrom 999 ne postoji."},

		{"supplier in use", func() error { return a.DeleteSupplier("100") }, "Dobavljač ima prijemne listove ili isplate i ne može se obrisati."},
		{"packaging in use", func() error { return a.DeletePackaging(item.PackagingID) }, "Ambalaža se koristi na prijemnim listovima i ne može se obrisati."},
		{"purchase point in use", func() error { return a.DeletePurchasePoint(note.PurchasePointID) }, "Otkupno mesto ima prijemne listove ili knjiženja u KEP-u i ne može se obrisati."},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.run(); err == nil || err.Error() != tt.want {
				t.Errorf("err = %v, want %q", err, tt.want)
			}
		})
	}

	broken := newTestApp(t, context.DeadlineExceeded)
	if _, err := broken.CreateReceiptNote(note); err == nil || err.Error() != saveFailed {
		t.Errorf("CreateReceiptNote without database: err = %v, want %q", err, saveFailed)
	}
	if err := broken.DeleteReceiptNoteItem(1); err == nil || err.Error() != deleteFailed {
		t.Errorf("DeleteReceiptNoteItem without database: err = %v, want %q", err, deleteFailed)
	}
}
