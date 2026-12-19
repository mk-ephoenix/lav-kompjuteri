package backend

import (
	"context"
	"math"
	"strings"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// palletTestApp returns an app with a saved receipt note with two items of
// the raspberry and one of a cherry fruit, and a pallet sheet "SJ3" of the
// raspberry that is not saved yet.
func palletTestApp(t *testing.T) (*App, database.ReceiptNote, []database.ReceiptNoteItem, database.Pallet) {
	t.Helper()
	a, note, item := receiptTestApp(t)
	cherry, err := a.CreateFruit(database.Fruit{Name: "Visnja"})
	if err != nil {
		t.Fatal(err)
	}
	note, err = a.CreateReceiptNote(note)
	if err != nil {
		t.Fatal(err)
	}
	item.ReceiptNoteID = note.ID
	var items []database.ReceiptNoteItem
	for i, fruit := range []int64{item.FruitID, item.FruitID, cherry.ID} {
		it := item
		it.FruitID = fruit
		it.Net = 100 + float64(i)
		saved, err := a.CreateReceiptNoteItem(it)
		if err != nil {
			t.Fatal(err)
		}
		items = append(items, saved)
	}
	return a, note, items, database.Pallet{Number: "SJ3", Date: "2021-06-15", FruitID: item.FruitID, PalletWeight: 25}
}

func TestPalletBindings(t *testing.T) {
	a, note, items, p := palletTestApp(t)

	if n, err := a.NextPalletNumber("SJ"); err != nil || n != "SJ1" {
		t.Errorf("NextPalletNumber on empty table = %q, %v; want SJ1", n, err)
	}
	saved, err := a.CreatePallet(p)
	if err != nil || saved.ID == 0 || saved.FruitName != "Sveza malina Vilamet" || saved.Gross != 25 {
		t.Fatalf("CreatePallet = %+v, %v", saved, err)
	}
	if n, err := a.NextPalletNumber("sj"); err != nil || n != "sj4" {
		t.Errorf("NextPalletNumber after SJ3 = %q, %v; want sj4", n, err)
	}
	if notes, err := a.ListFreeReceiptNotes(p.FruitID); err != nil || len(notes) != 1 || notes[0].Number != note.Number {
		t.Errorf("ListFreeReceiptNotes = %+v, %v", notes, err)
	}
	free, err := a.ListFreeReceiptNoteItems(note.ID, p.FruitID)
	if err != nil || len(free) != 2 || free[0].ID != items[0].ID {
		t.Fatalf("ListFreeReceiptNoteItems = %+v, %v", free, err)
	}
	it, err := a.AddPalletItem(saved.ID, items[0].ID)
	if err != nil || it.ReceiptNoteNumber != note.Number || it.Crates != 62 || it.PackagingMass != 31 {
		t.Fatalf("AddPalletItem = %+v, %v", it, err)
	}
	if list, err := a.ListPalletItems(saved.ID); err != nil || len(list) != 1 || list[0] != it {
		t.Errorf("ListPalletItems = %+v, %v", list, err)
	}
	list, err := a.ListPallets()
	if err != nil || len(list) != 1 || list[0].NetMass != 100 || list[0].PackagingMass != 31 || list[0].Crates != 62 ||
		math.Abs(list[0].Gross-156) > 0.005 {
		t.Errorf("ListPallets = %+v, %v; want net 100 + packaging 31 + pallet 25 = 156", list, err)
	}
	saved.PalletWeight = 20
	if saved, err = a.UpdatePallet(saved); err != nil || saved.Gross != 151 {
		t.Errorf("UpdatePallet = %+v, %v; want gross 151", saved, err)
	}
	if err := a.RemovePalletItem(it.ID); err != nil {
		t.Errorf("RemovePalletItem: %v", err)
	}
	if err := a.DeletePallet(saved.ID); err != nil {
		t.Errorf("DeletePallet: %v", err)
	}
	if list, err := a.ListPallets(); err != nil || len(list) != 0 {
		t.Errorf("ListPallets after DeletePallet = %+v, %v", list, err)
	}
}

func TestPalletBindingMessages(t *testing.T) {
	a, note, items, p := palletTestApp(t)
	saved, err := a.CreatePallet(p)
	if err != nil {
		t.Fatal(err)
	}
	onFreezing := p
	onFreezing.Number = "SJ4"
	frozen, err := a.CreatePallet(onFreezing)
	if err != nil {
		t.Fatal(err)
	}
	onSaved, err := a.AddPalletItem(saved.ID, items[0].ID)
	if err != nil {
		t.Fatal(err)
	}
	onFrozen, err := a.AddPalletItem(frozen.ID, items[1].ID)
	if err != nil {
		t.Fatal(err)
	}
	f, err := a.CreateFreezing(database.Freezing{Number: 7, Tunnel: "1", OnDate: "2021-06-16"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := a.AddFreezingPallet(f.ID, frozen.ID); err != nil {
		t.Fatal(err)
	}

	with := func(change func(*database.Pallet)) database.Pallet {
		q := p
		q.Number = "SJ5"
		change(&q)
		return q
	}
	create := func(q database.Pallet) func() error {
		return func() error { _, err := a.CreatePallet(q); return err }
	}
	tests := []struct {
		name string
		call func() error
		want string
	}{
		{"no fruit", create(with(func(q *database.Pallet) { q.FruitID = 0; q.Number = "" })), "Izaberite vrstu voća."},
		{"unknown fruit", create(with(func(q *database.Pallet) { q.FruitID = 999 })), "Voće sa ID 999 ne postoji."},
		{"empty number", create(with(func(q *database.Pallet) { q.Number = " " })), "Unesite broj paletnog lista."},
		{"long number", create(with(func(q *database.Pallet) { q.Number = strings.Repeat("Ž", 21) })), "Broj paletnog lista može imati najviše 20 znakova."},
		{"taken number", create(with(func(q *database.Pallet) { q.Number = " sj3 " })), "Paletni list sa brojem sj3 već postoji."},
		{"bad date", create(with(func(q *database.Pallet) { q.Date = "15.06.2021" })), "Unesite ispravan datum."},
		{"negative weight", create(with(func(q *database.Pallet) { q.PalletWeight = -1 })), "Težina palete mora biti broj veći ili jednak nuli."},
		{"update missing", func() error {
			_, err := a.UpdatePallet(with(func(q *database.Pallet) { q.ID = 999; q.Number = "" }))
			return err
		}, "Paletni list ne postoji."},
		{"update frozen", func() error { _, err := a.UpdatePallet(frozen); return err }, "Paletni list je na zamrzavanju 7 i ne može se menjati."},
		{"update fruit with items", func() error {
			q := saved
			q.FruitID = items[2].FruitID
			_, err := a.UpdatePallet(q)
			return err
		}, "Paletni list ima stavke, pa se vrsta voća ne može promeniti."},
		{"delete missing", func() error { return a.DeletePallet(999) }, "Paletni list ne postoji."},
		{"delete frozen", func() error { return a.DeletePallet(frozen.ID) }, "Paletni list je na zamrzavanju 7 i ne može se obrisati."},
		{"items of missing", func() error { _, err := a.ListPalletItems(999); return err }, "Paletni list ne postoji."},
		{"empty prefix", func() error { _, err := a.NextPalletNumber(" "); return err }, "Unesite početni tekst broja paletnog lista."},
		{"add to missing pallet", func() error { _, err := a.AddPalletItem(999, 999); return err }, "Paletni list ne postoji."},
		{"add missing item", func() error { _, err := a.AddPalletItem(saved.ID, 999); return err }, "Stavka ne postoji."},
		{"add to frozen", func() error { _, err := a.AddPalletItem(frozen.ID, items[0].ID); return err }, "Paletni list je na zamrzavanju 7 i ne može se menjati."},
		{"add other fruit", func() error { _, err := a.AddPalletItem(saved.ID, items[2].ID); return err }, "Stavka nije od voća ovog paletnog lista."},
		{"add twice", func() error { _, err := a.AddPalletItem(saved.ID, items[0].ID); return err }, "Stavka je već na paletnom listu SJ3."},
		{"add item of another pallet", func() error { _, err := a.AddPalletItem(saved.ID, items[1].ID); return err }, "Stavka je već na paletnom listu SJ4."},
		{"remove missing", func() error { return a.RemovePalletItem(999) }, "Stavka nije na paletnom listu."},
		{"remove from frozen", func() error { return a.RemovePalletItem(onFrozen.ID) }, "Paletni list je na zamrzavanju 7 i ne može se menjati."},
		{"delete receipt item on a pallet", func() error { return a.DeleteReceiptNoteItem(onSaved.ReceiptNoteItemID) }, "Stavka je na paletnom listu SJ3 i ne može se obrisati."},
		{"change the fruit of a receipt item on a pallet", func() error {
			it := items[0]
			it.FruitID = items[2].FruitID
			_, err := a.UpdateReceiptNoteItem(it)
			return err
		}, "Stavka je na paletnom listu SJ3, pa se vrsta voća ne može promeniti."},
		{"change a receipt item on a frozen pallet", func() error {
			it := items[1]
			it.Net = -1 // checked before the item's own rejections
			_, err := a.UpdateReceiptNoteItem(it)
			return err
		}, "Stavka je na paletnom listu SJ4 koji je na zamrzavanju i ne može se menjati."},
		{"delete receipt item on a frozen pallet", func() error { return a.DeleteReceiptNoteItem(items[1].ID) }, "Stavka je na paletnom listu SJ4 i ne može se obrisati."},
		{"delete receipt note with a pallet item", func() error { return a.DeleteReceiptNote(note.ID) }, "Prijemni list ima stavke na paletnom listu SJ3 i ne može se obrisati."},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.call(); err == nil || err.Error() != tt.want {
				t.Errorf("err = %v, want %q", err, tt.want)
			}
		})
	}

	broken := newTestApp(t, context.DeadlineExceeded)
	if _, err := broken.CreatePallet(p); err == nil || err.Error() != saveFailed {
		t.Errorf("CreatePallet without database: err = %v, want %q", err, saveFailed)
	}
	if _, err := broken.UpdatePallet(p); err == nil || err.Error() != saveFailed {
		t.Errorf("UpdatePallet without database: err = %v, want %q", err, saveFailed)
	}
	if err := broken.DeletePallet(1); err == nil || err.Error() != deleteFailed {
		t.Errorf("DeletePallet without database: err = %v, want %q", err, deleteFailed)
	}
	if _, err := broken.AddPalletItem(1, 1); err == nil || err.Error() != saveFailed {
		t.Errorf("AddPalletItem without database: err = %v, want %q", err, saveFailed)
	}
	if err := broken.RemovePalletItem(1); err == nil || err.Error() != saveFailed {
		t.Errorf("RemovePalletItem without database: err = %v, want %q", err, saveFailed)
	}
	for name, call := range map[string]func() error{
		"ListPallets":              func() error { _, err := broken.ListPallets(); return err },
		"NextPalletNumber":         func() error { _, err := broken.NextPalletNumber("SJ"); return err },
		"ListPalletItems":          func() error { _, err := broken.ListPalletItems(1); return err },
		"ListFreeReceiptNotes":     func() error { _, err := broken.ListFreeReceiptNotes(1); return err },
		"ListFreeReceiptNoteItems": func() error { _, err := broken.ListFreeReceiptNoteItems(1, 1); return err },
	} {
		if err := call(); err == nil {
			t.Errorf("%s without database: err = nil", name)
		}
	}
}
