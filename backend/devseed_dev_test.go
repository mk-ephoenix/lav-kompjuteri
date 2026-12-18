//go:build dev

package backend

import "testing"

// Run with: go test -tags dev ./backend/
func TestDevSeedFillsOnlyAnEmptyTable(t *testing.T) {
	a := newTestApp(t, nil)
	db, ctx, err := a.database()
	if err != nil {
		t.Fatal(err)
	}
	if devSeed == nil {
		t.Fatal("devSeed is nil in a dev build")
	}
	for range 2 { // the second run must not add anything
		if err := devSeed(ctx, db); err != nil {
			t.Fatalf("devSeed: %v", err)
		}
	}
	list, err := a.ListSuppliers()
	if err != nil || len(list) != len(sampleSuppliers) {
		t.Fatalf("ListSuppliers = %d rows, %v; want %d", len(list), err, len(sampleSuppliers))
	}
	if list[0].Code != sampleSuppliers[0].Code {
		t.Errorf("first row = %q, want %q (newest first)", list[0].Code, sampleSuppliers[0].Code)
	}
	packaging, err := a.ListPackaging()
	if err != nil || len(packaging) != len(samplePackaging) || packaging[0].Name != samplePackaging[0].Name {
		t.Errorf("ListPackaging = %+v, %v; want samplePackaging in order", packaging, err)
	}
	points, err := a.ListPurchasePoints()
	if err != nil || len(points) != len(samplePurchasePoints) || points[0].Name != samplePurchasePoints[0].Name {
		t.Errorf("ListPurchasePoints = %+v, %v; want samplePurchasePoints in order", points, err)
	}
	fruits, err := a.ListFruits()
	if err != nil || len(fruits) != len(sampleFruits) {
		t.Fatalf("ListFruits = %+v, %v; want %d fruits", fruits, err, len(sampleFruits))
	}
	for i, f := range fruits { // in order, with packaging resolved by name
		want := sampleFruits[i]
		if f.Name != want.Name || f.Price != want.Price || f.PackagingName != want.PackagingName ||
			(want.PackagingName != "" && f.PackagingID == 0) || f.FrozenGoods != want.FrozenGoods || f.VATRate != 10 {
			t.Errorf("fruit %d = %+v, want %+v", i, f, want)
		}
	}
	notes, err := a.ListReceiptNotes()
	if err != nil || len(notes) != len(sampleReceiptNotes) {
		t.Fatalf("ListReceiptNotes = %+v, %v; want %d notes", notes, err, len(sampleReceiptNotes))
	}
	for i, n := range notes { // newest first
		want := sampleReceiptNotes[len(sampleReceiptNotes)-1-i]
		items, err := a.ListReceiptNoteItems(n.ID)
		if n.Number != want.number || n.PurchasePointName != want.point || err != nil || len(items) != len(want.items) {
			t.Errorf("note %+v with %d items (%v), want %q with %d items", n, len(items), err, want.number, len(want.items))
		}
	}
	balance, err := a.GetSupplierBalance(sampleSupplierPayments[0].SupplierCode)
	if err != nil || balance.GoodsValue == 0 || balance.FinancialPaid != 50000 || balance.GoodsPaid != 3500 {
		t.Errorf("GetSupplierBalance = %+v, %v; want goods and both sample payments", balance, err)
	}
}

func TestDevBuildUsesItsOwnDatabaseFolder(t *testing.T) {
	if dbFolder == AppName {
		t.Errorf("dbFolder = %q in a dev build, want a folder other than the installed app's", dbFolder)
	}
}
