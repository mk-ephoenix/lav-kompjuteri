//go:build dev

package backend

import (
	"math"
	"slices"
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
	allNotes := slices.Concat(sampleReceiptNotes, samplePalletReceiptNotes)
	notes, err := a.ListReceiptNotes()
	if err != nil || len(notes) != len(allNotes) {
		t.Fatalf("ListReceiptNotes = %+v, %v; want %d notes", notes, err, len(allNotes))
	}
	for i, n := range notes { // newest first
		want := allNotes[len(allNotes)-1-i]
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
// puts it on, and the pallets' items and masses (checkSamplePallets).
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
	sample := map[string]samplePallet{}
	for _, p := range samplePallets {
		sample[p.number] = p
	}
	stored := 0
	for _, f := range freezings {
		on, err := a.ListFreezingPallets(f.ID)
		if err != nil {
			t.Fatal(err)
		}
		for _, p := range on {
			if onFreezing[p.Number] != f.Number || p.FreezingNumber != f.Number || p.FruitName != sample[p.Number].fruit {
				t.Errorf("pallet %+v on freezing %d", p, f.Number)
			}
			if p.Gross == 0 || p.Crates == 0 {
				t.Errorf("pallet %s on freezing %d has no items (gross %.2f, crates %d)", p.Number, f.Number, p.Gross, p.Crates)
			}
		}
		stored += len(on)
	}
	if stored != len(onFreezing) {
		t.Errorf("pallets on freezings = %d, want %d", stored, len(onFreezing))
	}
	if next, err := a.NextFreezingNumber(); err != nil || next != int64(len(sampleFreezings))+1 {
		t.Errorf("NextFreezingNumber = %d, %v", next, err)
	}
	checkSamplePallets(t, a)
}

// checkSamplePallets checks that every sample pallet has its weight and
// number of items, all of its own fruit, that its masses are the sums of its
// items, and that every fruit on the pallets keeps some free items.
func checkSamplePallets(t *testing.T, a *App) {
	t.Helper()
	pallets, err := a.ListPallets()
	if err != nil || len(pallets) != len(samplePallets) {
		t.Fatalf("ListPallets = %d rows, %v; want %d", len(pallets), err, len(samplePallets))
	}
	sample := map[string]samplePallet{}
	for _, p := range samplePallets {
		sample[p.number] = p
	}
	fruits := map[int64]string{}
	for _, p := range pallets {
		want := sample[p.Number]
		fruits[p.FruitID] = p.FruitName
		items, err := a.ListPalletItems(p.ID)
		if err != nil {
			t.Fatal(err)
		}
		if len(items) != want.items || p.PalletWeight != want.weight || p.FruitName != want.fruit {
			t.Errorf("pallet %+v with %d items, want %+v", p, len(items), want)
		}
		var net, packaging float64
		crates := 0
		for _, it := range items {
			if it.FruitID != p.FruitID || it.ReceiptNoteDate > p.Date {
				t.Errorf("pallet %s has item %+v", p.Number, it)
			}
			net += it.Net
			packaging += it.PackagingMass
			crates += it.Crates
		}
		if math.Abs(p.NetMass-net) > 0.005 || math.Abs(p.PackagingMass-packaging) > 0.005 || p.Crates != crates ||
			math.Abs(p.Gross-(net+packaging+p.PalletWeight)) > 0.005 {
			t.Errorf("pallet %s masses %.2f + %.2f + %.2f = %.2f, %d crates; want items %.2f + %.2f, %d crates",
				p.Number, p.NetMass, p.PackagingMass, p.PalletWeight, p.Gross, p.Crates, net, packaging, crates)
		}
	}
	for id, name := range fruits {
		if notes, err := a.ListFreeReceiptNotes(id); err != nil || len(notes) == 0 {
			t.Errorf("free receipt notes of %s = %d, %v; want some", name, len(notes), err)
		}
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

// A dev database seeded before pallet items existed (receipt notes,
// pallets and freezings, but no pallet items or pallet sample notes) gets
// the pallet notes and items on the next start.
func TestDevSeedFillsPalletsOfAnOlderDatabase(t *testing.T) {
	a := newTestApp(t, nil)
	db, ctx, err := a.database()
	if err != nil {
		t.Fatal(err)
	}
	rows := slices.Clone(sampleSuppliers)
	slices.Reverse(rows)
	must := func(_ bool, err error) {
		t.Helper()
		if err != nil {
			t.Fatal(err)
		}
	}
	must(db.SeedSuppliers(ctx, rows))
	must(db.SeedPackaging(ctx, samplePackaging))
	must(db.SeedPurchasePoints(ctx, samplePurchasePoints))
	fruits, err := sampleFruitSeeds(ctx, db)
	if err != nil {
		t.Fatal(err)
	}
	must(db.SeedFruits(ctx, fruits))
	notes, err := sampleReceiptNoteSeeds(ctx, db, sampleReceiptNotes)
	if err != nil {
		t.Fatal(err)
	}
	must(db.SeedReceiptNotes(ctx, notes))
	pallets, err := samplePalletSeeds(ctx, db)
	if err != nil {
		t.Fatal(err)
	}
	for i := range pallets {
		pallets[i].PalletWeight = 0 // migration 13 gave every old pallet 0
	}
	must(db.SeedPallets(ctx, pallets))
	must(db.SeedFreezings(ctx, sampleFreezings))

	if err := devSeed(ctx, db); err != nil {
		t.Fatalf("devSeed on an older database: %v", err)
	}
	if list, err := a.ListReceiptNotes(); err != nil || len(list) != len(sampleReceiptNotes)+len(samplePalletReceiptNotes) {
		t.Errorf("ListReceiptNotes = %d rows, %v; want the pallet notes added", len(list), err)
	}
	checkSampleFreezings(t, a)
}

func TestDevBuildUsesItsOwnDatabaseFolder(t *testing.T) {
	if dbFolder == AppName {
		t.Errorf("dbFolder = %q in a dev build, want a folder other than the installed app's", dbFolder)
	}
}

func TestDevSeedCompanyKeepsChangedDetails(t *testing.T) {
	a := newTestApp(t, nil)
	db, ctx, err := a.database()
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.SetSetting(ctx, "company.name", "DRUGA FIRMA"); err != nil {
		t.Fatal(err)
	}
	if err := seedCompany(ctx, db); err != nil {
		t.Fatalf("seedCompany: %v", err)
	}
	if s, err := db.GetSetting(ctx, "company.name"); err != nil || s.Value != "DRUGA FIRMA" {
		t.Errorf("company.name = %q, %v; want the changed name kept", s.Value, err)
	}
	if s, err := db.GetSetting(ctx, "company.site"); err != nil || s.Value != "Caric" {
		t.Errorf("company.site = %q, %v; want the sample value", s.Value, err)
	}
}
