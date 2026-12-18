//go:build dev

package backend

import (
	"context"
	"slices"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

func init() {
	devSeed = seedSampleData
	// Development gets its own database file, so sample data can never end
	// up in the database an installed exe on the same machine uses.
	dbFolder = AppName + "Dev"
}

// seedSampleData fills each table that is empty with its sample rows, so
// `wails dev` starts with data to click through. Empty a table (or delete
// %AppData%\LavKompjuteriDev\app.db) and restart `wails dev` to get them back.
func seedSampleData(ctx context.Context, db *database.DB) error {
	// The list is newest first; SeedSuppliers makes the last row the newest.
	rows := slices.Clone(sampleSuppliers)
	slices.Reverse(rows)
	if _, err := db.SeedSuppliers(ctx, rows); err != nil {
		return err
	}
	if _, err := db.SeedPackaging(ctx, samplePackaging); err != nil {
		return err
	}
	if _, err := db.SeedPurchasePoints(ctx, samplePurchasePoints); err != nil {
		return err
	}
	fruits, err := sampleFruitSeeds(ctx, db)
	if err != nil {
		return err
	}
	if _, err := db.SeedFruits(ctx, fruits); err != nil {
		return err
	}
	// Receipt notes and payments reference the rows above, so they go last.
	notes, err := sampleReceiptNoteSeeds(ctx, db)
	if err != nil {
		return err
	}
	if _, err := db.SeedReceiptNotes(ctx, notes); err != nil {
		return err
	}
	_, err = db.SeedPayments(ctx, samplePayments)
	return err
}

// sampleFruits are the names from the old app's Artikli list
// (docs/screens/fruit), in its order; prices and default packaging are made
// up. PackagingName refers to samplePackaging; sampleFruitSeeds turns it into
// PackagingID.
var sampleFruits = []database.Fruit{
	{Name: "Sveza malina Vilamet", Price: 277.78, PackagingName: "Gajba 6/1", VATRate: 10},
	{Name: "Sveza malina Miker", Price: 260, PackagingName: "Gajba 6/1", VATRate: 10},
	{Name: "Sveza višnja II klasa", Price: 75, PackagingName: "Drvena gajbica", VATRate: 10},
	{Name: "Sveza kupina", Price: 250, PackagingName: "Gajba 6/1", VATRate: 10},
	{Name: "Sveza kupina loh nes", Price: 230, PackagingName: "Kartonska kutija", VATRate: 10},
	{Name: "Sveža jagoda bez peteljke", Price: 95, PackagingName: "Gajba 12/1", VATRate: 10},
	{Name: "Malina organska", Price: 350, PackagingName: "Gajbe 3/1-za organsku-", VATRate: 10},
	{Name: "Visnja I klasa", Price: 90, PackagingName: "Drvena gajbica", VATRate: 10},
	{Name: "Sveza malina Glen", Price: 240, PackagingName: "GAJBA 4/1", VATRate: 10},
	{Name: "sveza jagoda sa peteljkom", Price: 83.33, PackagingName: "Gajba 12/1", VATRate: 10},
	{Name: "Crna Ribilz", Price: 120, PackagingName: "Kartonska kutija", VATRate: 10},
	{Name: "Brkati", Price: 180, PackagingName: "Kartonska kutija 10 kg", FrozenGoods: true, VATRate: 10},
}

// sampleFruitSeeds returns sampleFruits with each packaging name looked up
// in the packaging table. A missing name gives id -1, so SeedFruits fails
// with a clear error instead of seeding a fruit without packaging.
func sampleFruitSeeds(ctx context.Context, db *database.DB) ([]database.Fruit, error) {
	packaging, err := db.ListPackaging(ctx)
	if err != nil {
		return nil, err
	}
	packID := map[string]int64{}
	for _, p := range packaging {
		packID[p.Name] = p.ID
	}
	list := slices.Clone(sampleFruits)
	for i, f := range list {
		if f.PackagingName == "" {
			continue
		}
		if id, ok := packID[f.PackagingName]; ok {
			list[i].PackagingID = id
		} else {
			list[i].PackagingID = -1
		}
	}
	return list, nil
}

// sampleItem is one invented receipt note item, by fruit and packaging name.
type sampleItem struct {
	fruit, packaging  string
	price, gross, net float64
	newReceived       int
	newIssued         int
	oldReceived       int
	oldIssued         int
}

// sampleNote is one invented receipt note, by purchase point name. Numbers
// come in both forms the old app used ("99" and "9525/1"), several notes per
// supplier, so the Broj dokumenta lookup has something to show.
type sampleNote struct {
	number, point, date, supplierCode string
	paymentType                       string
	items                             []sampleItem
}

// sampleReceiptNotes are in the order they are entered (by date); note 99
// has the items from the old app's screenshot.
var sampleReceiptNotes = []sampleNote{
	// Three notes with the same number before the slash, entered out of
	// order, to try sorting by "Broj Prijemnice".
	{number: "166/2", point: "Caric", date: "2021-06-10", supplierCode: "300084", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Visnja I klasa", packaging: "Drvena gajbica", price: 90, gross: 150.5, net: 140.5, newReceived: 20, newIssued: 20},
	}},
	{number: "166/1", point: "Subotica", date: "2021-06-10", supplierCode: "300084", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 58.2, net: 48.2, newReceived: 20, newIssued: 20},
	}},
	{number: "166/3", point: "KOTRAZA", date: "2021-06-11", supplierCode: "300084", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "sveza jagoda sa peteljkom", packaging: "Gajba 12/1", price: 83.33, gross: 74.4, net: 62.4, newReceived: 10},
	}},
	{number: "95", point: "Subotica", date: "2021-06-12", supplierCode: "300084", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 140.2, net: 115.2, newReceived: 50, newIssued: 50},
	}},
	{number: "96", point: "Subotica", date: "2021-06-12", supplierCode: "300081", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "sveza jagoda sa peteljkom", packaging: "Gajba 12/1", price: 83.33, gross: 96.4, net: 82, newReceived: 12},
	}},
	{number: "9524/2", point: "Caric", date: "2021-06-13", supplierCode: "300084", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Visnja I klasa", packaging: "Drvena gajbica", price: 90, gross: 305.4, net: 290.4, newReceived: 30, newIssued: 10},
	}},
	{number: "97", point: "Subotica", date: "2021-06-13", supplierCode: "300084", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza kupina", packaging: "Gajba 6/1", price: 250, gross: 95.4, net: 80.2, newReceived: 30, newIssued: 30},
	}},
	{number: "98", point: "Subotica", date: "2021-06-14", supplierCode: "300083", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "Visnja I klasa", packaging: "Drvena gajbica", price: 90, gross: 210.5, net: 190.1, newReceived: 25, oldReceived: 10},
	}},
	{number: "99", point: "Subotica", date: "2021-06-14", supplierCode: "300084", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 181.47, net: 150.47, newReceived: 62},
		{fruit: "Sveza malina Vilamet", packaging: "GAJBA 4/1", price: 277.78, gross: 347.53, net: 298.33, newReceived: 123},
		{fruit: "sveza jagoda sa peteljkom", packaging: "Gajba 12/1", price: 83.33, gross: 171, net: 148.2, newReceived: 19},
	}},
	{number: "9525/1", point: "Subotica", date: "2021-06-15", supplierCode: "300082", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 120.3, net: 101.8, newReceived: 40, newIssued: 20},
	}},
	{number: "9526/2", point: "Caric", date: "2021-06-15", supplierCode: "300082", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 88.6, net: 76.6, newReceived: 24, newIssued: 24},
	}},
	{number: "100", point: "Subotica", date: "2021-06-16", supplierCode: "300083", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "GAJBA 4/1", price: 277.78, gross: 210.6, net: 182.6, oldReceived: 70},
	}},
	{number: "101", point: "Subotica", date: "2021-06-16", supplierCode: "300084", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "Sveza kupina", packaging: "Kartonska kutija", price: 250, gross: 60.5, net: 50.5, newReceived: 20, newIssued: 20},
	}},
	{number: "9527/3", point: "KOTRAZA", date: "2021-06-16", supplierCode: "300084", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 124, net: 104, newReceived: 40, newIssued: 40},
		{fruit: "Sveza kupina", packaging: "Gajba 6/1", price: 250, gross: 45.3, net: 37.8, newReceived: 15},
	}},
	{number: "9528/3", point: "KOTRAZA", date: "2021-06-17", supplierCode: "300080", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "sveza jagoda sa peteljkom", packaging: "Gajba 12/1", price: 83.33, gross: 130.8, net: 109.2, newReceived: 18},
	}},
	{number: "9529/1", point: "Subotica", date: "2021-06-17", supplierCode: "300083", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza kupina", packaging: "Gajba 6/1", price: 250, gross: 70.4, net: 58.4, newReceived: 24, newIssued: 24},
	}},
	{number: "102", point: "Subotica", date: "2021-06-18", supplierCode: "300084", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 162.4, net: 134.9, newReceived: 55, newIssued: 55},
		{fruit: "Sveza kupina", packaging: "Gajba 6/1", price: 250, gross: 38, net: 32, newReceived: 12},
	}},
	{number: "9530/2", point: "Caric", date: "2021-06-18", supplierCode: "300081", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "Visnja I klasa", packaging: "Drvena gajbica", price: 90, gross: 254, net: 240, newReceived: 28, newIssued: 28},
	}},
	{number: "103", point: "Subotica", date: "2021-06-18", supplierCode: "300079", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "sveza jagoda sa peteljkom", packaging: "Gajba 12/1", price: 83.33, gross: 88.2, net: 76.2, newReceived: 10, newIssued: 10},
	}},
	{number: "9531/3", point: "KOTRAZA", date: "2021-06-19", supplierCode: "300083", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajbe 3/1-za organsku-", price: 277.78, gross: 96.5, net: 78.5, oldReceived: 45, oldIssued: 45},
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 71, net: 61, newReceived: 20},
	}},
	{number: "104", point: "Subotica", date: "2021-06-19", supplierCode: "300078", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza kupina", packaging: "Kartonska kutija", price: 250, gross: 55.5, net: 46.5, newReceived: 18, newIssued: 18},
	}},
	{number: "9532/1", point: "Subotica", date: "2021-06-19", supplierCode: "300077", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 64.3, net: 53.3, newReceived: 22, newIssued: 22},
	}},
	{number: "105", point: "Subotica", date: "2021-06-20", supplierCode: "300074", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 412, net: 342, newReceived: 140, newIssued: 140},
		{fruit: "Sveza malina Vilamet", packaging: "GAJBA 4/1", price: 277.78, gross: 205.6, net: 169.6, oldReceived: 90, oldIssued: 90},
		{fruit: "Sveza kupina", packaging: "Gajba 6/1", price: 250, gross: 120.5, net: 100.5, newReceived: 40, newIssued: 40},
	}},
	{number: "9533/2", point: "Caric", date: "2021-06-20", supplierCode: "300082", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Visnja I klasa", packaging: "Drvena gajbica", price: 90, gross: 180.3, net: 162.8, newReceived: 25, oldReceived: 10},
	}},
	{number: "106", point: "Subotica", date: "2021-06-21", supplierCode: "300084", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "sveza jagoda sa peteljkom", packaging: "Gajba 12/1", price: 83.33, gross: 142, net: 118, newReceived: 20, newIssued: 20},
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 90.5, net: 75.5, newReceived: 30},
	}},
	{number: "9534/3", point: "KOTRAZA", date: "2021-06-21", supplierCode: "300080", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Kartonska kutija 10 kg", price: 277.78, gross: 230, net: 221.95},
	}},
	{number: "107", point: "Subotica", date: "2021-06-22", supplierCode: "30099", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 615, net: 515, newReceived: 200, newIssued: 200},
		{fruit: "Sveza kupina", packaging: "Kartonska kutija", price: 250, gross: 310.5, net: 260.5, newReceived: 100, newIssued: 100},
	}},
	{number: "9535/1", point: "Subotica", date: "2021-06-22", supplierCode: "300083", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "Sveza kupina", packaging: "Gajba 6/1", price: 250, gross: 47.6, net: 39.6, newReceived: 16, newIssued: 16},
	}},
	{number: "108", point: "Subotica", date: "2021-06-23", supplierCode: "8005", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Visnja I klasa", packaging: "Drvena gajbica", price: 90, gross: 520, net: 490, newReceived: 60, newIssued: 60},
	}},
	{number: "9536/2", point: "Caric", date: "2021-06-24", supplierCode: "300076", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 101.2, net: 83.7, newReceived: 35, newIssued: 35},
	}},
}

// samplePayments are invented payouts (Isplate) to suppliers that have
// receipt notes, in the order they were entered, with receipt numbers 1, 2,
// ...: all four kinds, a few in 2024 and 2025 for the year filter, several on
// the same day (2026-12-18 has six) so the daily list has something to show.
var samplePayments = []database.Payment{
	{Date: "2024-06-14", SupplierCode: "300084", Kind: database.PaymentKindTransfer, Amount: 80000, ReceiptNumber: "1", BankAccount: "160-0000000111111-01"},
	{Date: "2024-07-02", SupplierCode: "30099", Kind: database.PaymentKindCash, Amount: 25000, ReceiptNumber: "2"},
	{Date: "2024-07-19", SupplierCode: "300083", Kind: database.PaymentKindGoods, Amount: 6000, ReceiptNumber: "3", Note: "đubrivo"},
	{Date: "2024-09-10", SupplierCode: "300074", Kind: database.PaymentKindTransfer, Amount: 110000, ReceiptNumber: "4", BankAccount: "160-0000000123456-11"},
	{Date: "2024-11-25", SupplierCode: "8005", Kind: database.PaymentKindPriceDifference, Amount: 1800, ReceiptNumber: "5", Note: "razlika u ceni, višnja"},
	{Date: "2025-05-30", SupplierCode: "300082", Kind: database.PaymentKindCash, Amount: 15000, ReceiptNumber: "6", Note: "avans"},
	{Date: "2025-06-20", SupplierCode: "300084", Kind: database.PaymentKindTransfer, Amount: 130000, ReceiptNumber: "7", BankAccount: "160-0000000111111-01"},
	{Date: "2025-07-08", SupplierCode: "300080", Kind: database.PaymentKindGoods, Amount: 9200, ReceiptNumber: "8", Note: "ambalaža"},
	{Date: "2025-07-08", SupplierCode: "30099", Kind: database.PaymentKindTransfer, Amount: 75000, ReceiptNumber: "9", BankAccount: "170-0000000234567-22"},
	{Date: "2025-08-14", SupplierCode: "300076", Kind: database.PaymentKindCash, Amount: 20000, ReceiptNumber: "10"},
	{Date: "2025-10-03", SupplierCode: "300081", Kind: database.PaymentKindPriceDifference, Amount: 3100, ReceiptNumber: "11"},
	{Date: "2025-12-22", SupplierCode: "300083", Kind: database.PaymentKindTransfer, Amount: 55000, ReceiptNumber: "12"},
	{Date: "2026-11-05", SupplierCode: "300084", Kind: database.PaymentKindTransfer, Amount: 150000, ReceiptNumber: "13", BankAccount: "160-0000000111111-01"},
	{Date: "2026-11-05", SupplierCode: "30099", Kind: database.PaymentKindTransfer, Amount: 120000, ReceiptNumber: "14", BankAccount: "170-0000000234567-22"},
	{Date: "2026-11-12", SupplierCode: "300083", Kind: database.PaymentKindCash, Amount: 20000, ReceiptNumber: "15"},
	{Date: "2026-11-12", SupplierCode: "300082", Kind: database.PaymentKindGoods, Amount: 8500, ReceiptNumber: "16", Note: "đubrivo"},
	{Date: "2026-11-20", SupplierCode: "8005", Kind: database.PaymentKindTransfer, Amount: 30000, ReceiptNumber: "17", BankAccount: "200-0000000345678-33"},
	{Date: "2026-11-20", SupplierCode: "300074", Kind: database.PaymentKindTransfer, Amount: 90000, ReceiptNumber: "18", BankAccount: "160-0000000123456-11"},
	{Date: "2026-11-27", SupplierCode: "300081", Kind: database.PaymentKindCash, Amount: 10000, ReceiptNumber: "19", Note: "avans"},
	{Date: "2026-12-01", SupplierCode: "300084", Kind: database.PaymentKindGoods, Amount: 3500, ReceiptNumber: "20", Note: "ambalaža"},
	{Date: "2026-12-01", SupplierCode: "300080", Kind: database.PaymentKindTransfer, Amount: 40000, ReceiptNumber: "21"},
	{Date: "2026-12-04", SupplierCode: "300083", Kind: database.PaymentKindTransfer, Amount: 45000, ReceiptNumber: "22"},
	{Date: "2026-12-04", SupplierCode: "300076", Kind: database.PaymentKindCash, Amount: 12000, ReceiptNumber: "23"},
	{Date: "2026-12-08", SupplierCode: "300084", Kind: database.PaymentKindPriceDifference, Amount: 2400.5, ReceiptNumber: "24", Note: "korekcija cene maline"},
	{Date: "2026-12-08", SupplierCode: "30099", Kind: database.PaymentKindGoods, Amount: 15000, ReceiptNumber: "25", Note: "folija"},
	{Date: "2026-12-11", SupplierCode: "300082", Kind: database.PaymentKindTransfer, Amount: 30000, ReceiptNumber: "26"},
	{Date: "2026-12-11", SupplierCode: "300074", Kind: database.PaymentKindPriceDifference, Amount: 5600, ReceiptNumber: "27", Note: "razlika u ceni, kupina"},
	{Date: "2026-12-15", SupplierCode: "300080", Kind: database.PaymentKindCash, Amount: 15000, ReceiptNumber: "28"},
	{Date: "2026-12-15", SupplierCode: "300084", Kind: database.PaymentKindTransfer, Amount: 100000, ReceiptNumber: "29", BankAccount: "160-0000000111111-01"},
	{Date: "2026-12-17", SupplierCode: "8005", Kind: database.PaymentKindCash, Amount: 8000, ReceiptNumber: "30"},
	{Date: "2026-12-17", SupplierCode: "300081", Kind: database.PaymentKindGoods, Amount: 4200, ReceiptNumber: "31", Note: "sadnice"},
	{Date: "2026-12-18", SupplierCode: "300084", Kind: database.PaymentKindCash, Amount: 50000, ReceiptNumber: "32"},
	{Date: "2026-12-18", SupplierCode: "300083", Kind: database.PaymentKindGoods, Amount: 6300.75, ReceiptNumber: "33", Note: "zaštitna sredstva"},
	{Date: "2026-12-18", SupplierCode: "30099", Kind: database.PaymentKindTransfer, Amount: 60000, ReceiptNumber: "34", BankAccount: "170-0000000234567-22", Note: "druga rata"},
	{Date: "2026-12-18", SupplierCode: "300076", Kind: database.PaymentKindPriceDifference, Amount: 1250, ReceiptNumber: "35"},
	{Date: "2026-12-18", SupplierCode: "300082", Kind: database.PaymentKindCash, Amount: 9000, ReceiptNumber: "36"},
	{Date: "2026-12-18", SupplierCode: "300074", Kind: database.PaymentKindTransfer, Amount: 50000, ReceiptNumber: "37", BankAccount: "160-0000000123456-11"},
}

// sampleReceiptNoteSeeds turns sampleReceiptNotes into seeds, looking up the
// purchase point, fruits and packaging by name (SeedReceiptNotes ignores
// them if the receipt notes table already has rows).
func sampleReceiptNoteSeeds(ctx context.Context, db *database.DB) ([]database.ReceiptNoteSeed, error) {
	points, err := db.ListPurchasePoints(ctx)
	if err != nil {
		return nil, err
	}
	fruits, err := db.ListFruits(ctx)
	if err != nil {
		return nil, err
	}
	packaging, err := db.ListPackaging(ctx)
	if err != nil {
		return nil, err
	}
	pointID := map[string]int64{}
	for _, p := range points {
		pointID[p.Name] = p.ID
	}
	fruitID := map[string]int64{}
	for _, f := range fruits {
		fruitID[f.Name] = f.ID
	}
	pack := map[string]database.Packaging{}
	for _, p := range packaging {
		pack[p.Name] = p
	}

	// Missing names give id 0; SeedReceiptNotes then fails with a clear error.
	seeds := make([]database.ReceiptNoteSeed, 0, len(sampleReceiptNotes))
	for _, n := range sampleReceiptNotes {
		s := database.ReceiptNoteSeed{Note: database.ReceiptNote{
			Number: n.number, PurchasePointID: pointID[n.point], Date: n.date,
			SupplierCode: n.supplierCode, PaymentDays: 60, PaymentType: n.paymentType,
		}}
		for _, it := range n.items {
			p := pack[it.packaging]
			s.Items = append(s.Items, database.ReceiptNoteItem{
				FruitID: fruitID[it.fruit], PackagingID: p.ID, PackagingWeight: p.Weight,
				Price: it.price, Gross: it.gross, Net: it.net,
				NewReceived: it.newReceived, NewIssued: it.newIssued, OldReceived: it.oldReceived, OldIssued: it.oldIssued,
			})
		}
		seeds = append(seeds, s)
	}
	return seeds, nil
}

// samplePurchasePoints are the purchase points from the old app's screenshot
// (docs/screens/purchase-point); its fourth row, without a name, is left out.
var samplePurchasePoints = []database.PurchasePoint{
	{Name: "Subotica"},
	{Name: "Caric"},
	{Name: "KOTRAZA"},
}

// samplePackaging is the packaging list from the old app's screenshot
// (docs/screens/packaging), plus one invented frozen-goods box so the
// "Ambalaža zamrznute robe" filter shows something.
var samplePackaging = []database.Packaging{
	{Name: "Gajba 6/1", Weight: 500},
	{Name: "Gajba 12/1", Weight: 1200},
	{Name: "Kartonska kutija", Weight: 500},
	{Name: "Drvena gajbica", Weight: 500},
	{Name: "GAJBA 4/1", Weight: 400, OldPackaging: true},
	{Name: "Gajbe 3/1-za organsku-", Weight: 400, OldPackaging: true},
	{Name: "Kartonska kutija 10 kg", Weight: 350, FrozenGoods: true},
}

// sampleSuppliers is invented data, newest first. Names, ID numbers and
// accounts are made up on purpose: the screenshots in docs/screens contain
// real people's data, which must not end up in the repository.
var sampleSuppliers = []database.Supplier{
	{Code: "300084", Name: "MARKOVIC PETAR", City: "KOCELJEVA", FarmID: "718500001001", RegistrationNumber: "0101970771018"},
	{Code: "300083", Name: "NIKOLIC JELENA", Address: "KRALJA PETRA I 12", City: "MACVANSKI PRICINOVIC", Phone: "064 111 2233", FarmID: "746300002002", RegistrationNumber: "1503982775021"},
	{Code: "300082", Name: "STOJANOVIC IVAN", City: "KORENITA", FarmID: "725500003003", RegistrationNumber: "2207975771034"},
	{Code: "300081", Name: "ILIC MILENA", City: "ZVEZDARA", FarmID: "791000004004", RegistrationNumber: "0905968776047"},
	{Code: "300080", Name: "PETROVIC DRAGAN", City: "VALJEVO", Phone: "014 222 333", FarmID: "708400005005", RegistrationNumber: "1812959770050"},
	{Code: "300079", Name: "JOVIC SNEZANA", Address: "GORNJA BUKOVICA", FarmID: "708400006006", RegistrationNumber: "0412961775063"},
	{Code: "300078", Name: "TOMIC ZORAN", Address: "JELENCA", FarmID: "746200007007", RegistrationNumber: "0606949770076"},
	{Code: "300077", Name: "RISTIC VESNA", City: "GUNJEVAC", FarmID: "744500008008", RegistrationNumber: "1508983775089"},
	{Code: "300076", Name: "LAZIC MILAN", Address: "POCERSKI METKOVIC", City: "SABAC", FarmID: "746400009009", RegistrationNumber: "0109971770092"},
	{Code: "300075", Name: "SIMIC BRANKO", City: "SABAC", FarmID: "746600010010", RegistrationNumber: "0811954770105"},
	{Code: "300074", Name: "ZZ VOCE PODRINJE", Address: "PODRINSKA BB", City: "15000 SABAC", BankAccount: "160-0000000123456-11", TaxID: "100123456", RegistrationNumber: "17123456"},
	{Code: "300073", Name: "DJORDJEVIC SAVA", Address: "MALA VRANJSKA", FarmID: "746300011011", RegistrationNumber: "2912934770118"},
	{Code: "300072", Name: "KOSTIC DEJAN", City: "KOCELJEVA", FarmID: "718400012012", RegistrationNumber: "1304976770121"},
	{Code: "30099", Name: "AGRO PROMET DOO", Address: "SABACKI PUT 17", City: "14000 VALJEVO", Phone: "014 555 666", BankAccount: "170-0000000234567-22", TaxID: "101234567", RegistrationNumber: "17234567"},
	{Code: "300071", Name: "MITROVIC DRAGANA", Address: "VLADIMIRCI", FarmID: "804200013013", RegistrationNumber: "0111948775134"},
	{Code: "300070", Name: "ZIVKOVIC RADOMIR", Address: "SVILEUVA", FarmID: "718500014014", RegistrationNumber: "2504972770147"},
	{Code: "57", Name: "PAVLOVIC MILOS", Address: "TUPANCI"},
	{Code: "300069", Name: "POPOVIC MIROSLAV", Address: "UBSKI PUT 40", City: "15220 KOCELJEVA", FarmID: "718500015015", DecisionNumber: "12/2025", RegistrationNumber: "1009953770150"},
	{Code: "300068", Name: "MAKSIMOVIC NEBOJSA", Address: "MILICINICA", RegistrationNumber: "0705980775163"},
	{Code: "8005", Name: "VOCAR VALJEVO DOO", Address: "VLADIKE NIKOLAJA 24", City: "14000 VALJEVO", BankAccount: "200-0000000345678-33", TaxID: "108345678", RegistrationNumber: "63456789"},
	{Code: "1562", Name: "FRUKTA DOO", Address: "ĐERDAPSKA BB", City: "14000 VALJEVO", BankAccount: "170-0000000456789-44", TaxID: "101456789"},
	{Code: "802", Name: "PLOD PROM", Address: "VALJEVSKA KAMENICA", City: "14000 VALJEVO", BankAccount: "160-0000000567890-55", TaxID: "107567890"},
	{Code: "321", Name: "RADOVANOVIC DRAGIC", Address: "SEDLARI", City: "14000 VALJEVO", BankAccount: "160-0000000678901-66", TaxID: "102678901"},
	{Code: "623", Name: "BERBA DRAGIJEVICA", Address: "DRAGIJEVICA BB", City: "14253 DRAGIJEVICA", BankAccount: "160-0000000789012-77", RegistrationNumber: "17789012"},
	{Code: "26014", Name: "SIMIC VESNA", Address: "KOCELJEVA", RegistrationNumber: "3001986775176"},
	{Code: "26013", Name: "PEJIC RADOVAN", Address: "RUMENKA", RegistrationNumber: "1605962770189"},
}
