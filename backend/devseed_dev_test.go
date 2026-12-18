//go:build dev

package backend

import (
	"math"
	"strconv"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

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
	payments, err := a.ListPayments()
	if err != nil || len(payments) != len(samplePayments) {
		t.Fatalf("ListPayments = %d rows, %v; want %d", len(payments), err, len(samplePayments))
	}
	if next, err := a.NextPaymentReceiptNumber(); err != nil || next != strconv.Itoa(len(samplePayments)+1) {
		t.Errorf("NextPaymentReceiptNumber = %q, %v; want the one after the sample receipts", next, err)
	}
	// Every sample supplier's balance counts its sample payments by kind.
	paid := map[string][2]float64{} // financial, goods
	for _, p := range samplePayments {
		sums := paid[p.SupplierCode]
		switch p.Kind {
		case database.PaymentKindTransfer, database.PaymentKindCash:
			sums[0] += p.Amount
		default:
			sums[1] += p.Amount
		}
		paid[p.SupplierCode] = sums
	}
	for code, sums := range paid {
		balance, err := a.GetSupplierBalance(code)
		if err != nil || balance.GoodsValue == 0 || balance.FinancialPaid != sums[0] || balance.GoodsPaid != sums[1] {
			t.Errorf("GetSupplierBalance(%s) = %+v, %v; want goods and paid %v", code, balance, err, sums)
		}
	}
	// KEP: every sample entry is stored; automatic ones carry the totals of
	// that day's notes at their point, as the daily report computes them.
	notePoint := map[int64]string{}
	for _, n := range notes {
		notePoint[n.ID] = n.PurchasePointName
	}
	entries := 0
	for _, p := range points {
		list, err := a.ListLedgerEntries(p.ID)
		if err != nil {
			t.Fatalf("ListLedgerEntries(%s): %v", p.Name, err)
		}
		if p.Name == "KOTRAZA" && len(list) != 0 {
			t.Errorf("KOTRAZA has %d KEP entries, want none", len(list))
		}
		entries += len(list)
		for _, e := range list {
			if !e.Automatic {
				continue
			}
			report, err := a.DailyReceiptReport(e.Date)
			if err != nil {
				t.Fatal(err)
			}
			var want float64
			for _, r := range report {
				if notePoint[r.ID] == p.Name {
					want += r.Total
				}
			}
			if e.Debit == 0 || math.Abs(e.Debit-want) > 0.005 || e.Credit != 0 {
				t.Errorf("automatic entry %+v, want debit %.2f", e, want)
			}
		}
	}
	if entries != len(sampleLedgerEntries) {
		t.Errorf("KEP entries = %d, want %d", entries, len(sampleLedgerEntries))
	}
	checkSampleFreezings(t, a)
}

// checkSampleFreezings checks that every sample pallet and freezing is
// stored, each pallet with its fruit and on the freezing sampleFreezings
// puts it on, and the totals per freezing.
func checkSampleFreezings(t *testing.T, a *App) {
	t.Helper()
	onFreezing := map[string]int64{} // pallet number -> freezing number
	for _, s := range sampleFreezings {
		for _, n := range s.Pallets {
			onFreezing[n] = s.Freezing.Number
		}
	}
	formed, err := a.ListFormedPallets()
	if err != nil || len(formed) != len(samplePallets)-len(onFreezing) {
		t.Fatalf("ListFormedPallets = %d rows, %v; want %d", len(formed), err, len(samplePallets)-len(onFreezing))
	}
	for i, p := range formed {
		if onFreezing[p.Number] != 0 || p.FruitName == "" {
			t.Errorf("formed pallet %+v", p)
		}
		if i > 0 && p.Date < formed[i-1].Date {
			t.Errorf("formed pallets not by date: %s after %s", p.Number, formed[i-1].Number)
		}
	}
	freezings, err := a.ListFreezings()
	if err != nil || len(freezings) != len(sampleFreezings) || freezings[0].Number != int64(len(sampleFreezings)) {
		t.Fatalf("ListFreezings = %+v, %v; want %d, newest first", freezings, err, len(sampleFreezings))
	}
	sample := map[string]database.Pallet{}
	for _, p := range samplePallets {
		sample[p.Number] = p
	}
	stored := 0
	for _, f := range freezings {
		on, err := a.ListFreezingPallets(f.ID)
		if err != nil {
			t.Fatal(err)
		}
		var gross, wantGross float64
		crates, wantCrates := 0, 0
		for _, p := range on {
			if onFreezing[p.Number] != f.Number || p.FruitName != sample[p.Number].FruitName {
				t.Errorf("pallet %+v on freezing %d", p, f.Number)
			}
			gross += p.Gross
			crates += p.Crates
		}
		for n, num := range onFreezing {
			if num == f.Number {
				wantGross += sample[n].Gross
				wantCrates += sample[n].Crates
			}
		}
		if math.Abs(gross-wantGross) > 0.005 || crates != wantCrates {
			t.Errorf("freezing %d totals %.2f / %d, want %.2f / %d", f.Number, gross, crates, wantGross, wantCrates)
		}
		stored += len(on)
	}
	if stored != len(onFreezing) {
		t.Errorf("pallets on freezings = %d, want %d", stored, len(onFreezing))
	}
	if next, err := a.NextFreezingNumber(); err != nil || next != int64(len(sampleFreezings))+1 {
		t.Errorf("NextFreezingNumber = %d, %v", next, err)
	}
}

// Deleting every freezing releases the pallets; the next start seeds the
// freezings again onto the same pallets.
func TestDevSeedFreezingsAgainAfterDeletingThem(t *testing.T) {
	a := newTestApp(t, nil)
	db, ctx, err := a.database()
	if err != nil {
		t.Fatal(err)
	}
	if err := devSeed(ctx, db); err != nil {
		t.Fatal(err)
	}
	freezings, err := a.ListFreezings()
	if err != nil {
		t.Fatal(err)
	}
	for _, f := range freezings {
		if err := a.DeleteFreezing(f.ID); err != nil {
			t.Fatal(err)
		}
	}
	if formed, err := a.ListFormedPallets(); err != nil || len(formed) != len(samplePallets) {
		t.Fatalf("formed pallets after deleting all freezings = %d, %v; want %d", len(formed), err, len(samplePallets))
	}
	if err := devSeed(ctx, db); err != nil {
		t.Fatalf("devSeed again: %v", err)
	}
	checkSampleFreezings(t, a)
}

// Pallet fruits are looked up by name; a missing name takes an existing
// fruit, and without fruits there are no pallets.
func TestSamplePalletSeedsFruits(t *testing.T) {
	a := newTestApp(t, nil)
	db, ctx, err := a.database()
	if err != nil {
		t.Fatal(err)
	}
	if list, err := samplePalletSeeds(ctx, db); err != nil || len(list) != 0 {
		t.Errorf("samplePalletSeeds without fruits = %d pallets, %v; want none", len(list), err)
	}
	if _, err := db.SeedFruits(ctx, []database.Fruit{{Name: "Neka druga malina", VATRate: 10}, {Name: "Sveza kupina", VATRate: 10}}); err != nil {
		t.Fatal(err)
	}
	fruits, err := a.ListFruits()
	if err != nil {
		t.Fatal(err)
	}
	list, err := samplePalletSeeds(ctx, db)
	if err != nil || len(list) != len(samplePallets) {
		t.Fatalf("samplePalletSeeds = %d pallets, %v", len(list), err)
	}
	for _, p := range list {
		if p.FruitID != fruits[0].ID && p.FruitID != fruits[1].ID {
			t.Errorf("pallet %s has fruit %d, want an existing one", p.Number, p.FruitID)
		}
		if p.FruitName == "Sveza kupina" && p.FruitID != fruits[1].ID {
			t.Errorf("pallet %s: Sveza kupina not looked up by name", p.Number)
		}
	}
	if _, err := db.SeedPallets(ctx, list); err != nil {
		t.Fatal(err)
	}
	if _, err := db.SeedFreezings(ctx, sampleFreezings); err != nil {
		t.Errorf("SeedFreezings on the fallback pallets: %v", err)
	}
}

func TestDevBuildUsesItsOwnDatabaseFolder(t *testing.T) {
	if dbFolder == AppName {
		t.Errorf("dbFolder = %q in a dev build, want a folder other than the installed app's", dbFolder)
	}
}
