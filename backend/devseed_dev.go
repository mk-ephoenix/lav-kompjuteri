//go:build dev

package backend

import (
	"context"
	"errors"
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
	if err := seedCompany(ctx, db); err != nil {
		return err
	}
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
	// Receipt notes, payments and KEP entries reference the rows above, so they go last.
	notes, err := sampleReceiptNoteSeeds(ctx, db, sampleReceiptNotes)
	if err != nil {
		return err
	}
	if _, err := db.SeedReceiptNotes(ctx, notes); err != nil {
		return err
	}
	if _, err := db.SeedPayments(ctx, samplePayments); err != nil {
		return err
	}
	// Automatic KEP entries are computed from the receipt notes above.
	ledger, err := sampleLedgerSeeds(ctx, db)
	if err != nil {
		return err
	}
	if _, err := db.SeedLedgerEntries(ctx, ledger); err != nil {
		return err
	}
	// Pallets and freezings only need fruits; each table is filled on its
	// own, so they also appear in a dev database whose other tables were
	// seeded before they existed.
	pallets, err := samplePalletSeeds(ctx, db)
	if err != nil || len(pallets) == 0 {
		return err
	}
	if _, err := db.SeedPallets(ctx, pallets); err != nil {
		return err
	}
	// Pallet items need receipt notes of the pallets' fruits: the notes in
	// samplePalletReceiptNotes are added here (not with sampleReceiptNotes),
	// so a dev database seeded before pallet items existed gets them too.
	palletNotes, err := sampleReceiptNoteSeeds(ctx, db, samplePalletReceiptNotes)
	if err != nil {
		return err
	}
	if _, err := db.SeedPalletItems(ctx, palletNotes, samplePalletFills()); err != nil {
		return err
	}
	_, err = db.SeedFreezings(ctx, sampleFreezings)
	return err
}

// samplePallet is one invented pallet sheet, by fruit name: its empty
// pallet's weight and how many free receipt note items of its fruit
// SeedPalletItems puts on it (the oldest ones dated on or before it).
type samplePallet struct {
	number, date, fruit string
	weight              float64
	items               int
}

// samplePallets are invented pallet sheets: numbers that sort differently
// as text and as numbers (SJ12 before SJ5, MA10 before MA2), several on the
// same day, 2025 and 2026, pallet weights 0-100 kg, 1-3 items each (SJ7 and
// MA9 are empty). sampleFreezings puts 16 of them on freezings; 8 stay
// formed. Every fruit keeps some free items (samplePalletReceiptNotes).
var samplePallets = []samplePallet{
	{number: "SJ1", date: "2025-06-10", fruit: "Sveža jagoda bez peteljke", weight: 20, items: 2},
	{number: "SJ2", date: "2025-06-10", fruit: "sveza jagoda sa peteljkom", weight: 20, items: 2},
	{number: "SJ3", date: "2025-06-11", fruit: "Sveža jagoda bez peteljke", weight: 25, items: 2},
	{number: "MA1", date: "2025-06-18", fruit: "Sveza malina Vilamet", weight: 25, items: 3},
	{number: "MA2", date: "2025-06-18", fruit: "Sveza malina Miker", weight: 0, items: 2},
	{number: "MA3", date: "2025-06-19", fruit: "Sveza malina Vilamet", weight: 25, items: 3},
	{number: "MA4", date: "2025-06-19", fruit: "Sveza malina Glen", weight: 20, items: 2},
	{number: "KU1", date: "2025-07-02", fruit: "Sveza kupina", weight: 100, items: 3},
	{number: "KU2", date: "2025-07-03", fruit: "Sveza kupina loh nes", weight: 25, items: 2},
	{number: "KU3", date: "2025-07-03", fruit: "Sveza kupina", weight: 25, items: 2},
	{number: "KU5", date: "2025-07-20", fruit: "Sveza kupina", weight: 0, items: 2},
	{number: "SJ4", date: "2026-06-14", fruit: "sveza jagoda sa peteljkom", weight: 20, items: 2},
	{number: "MA5", date: "2026-06-15", fruit: "Malina organska", weight: 22.5, items: 2},
	{number: "MA6", date: "2026-06-16", fruit: "Sveza malina Vilamet", weight: 25, items: 2},
	{number: "MA10", date: "2026-06-16", fruit: "Sveza malina Miker", weight: 25, items: 2},
	{number: "MA7", date: "2026-12-15", fruit: "Sveza malina Vilamet", weight: 100, items: 2},
	{number: "KU4", date: "2026-12-16", fruit: "Sveza kupina loh nes", weight: 25, items: 2},
	{number: "SJ5", date: "2026-12-16", fruit: "Sveža jagoda bez peteljke", weight: 20, items: 2},
	{number: "SJ12", date: "2026-12-16", fruit: "sveza jagoda sa peteljkom", weight: 0, items: 2},
	{number: "SJ6", date: "2026-12-17", fruit: "Sveža jagoda bez peteljke", weight: 25, items: 1},
	{number: "MA8", date: "2026-12-17", fruit: "Sveza malina Glen", weight: 20, items: 1},
	{number: "SJ7", date: "2026-12-18", fruit: "sveza jagoda sa peteljkom", weight: 0, items: 0},
	{number: "MA9", date: "2026-12-18", fruit: "Malina organska", weight: 25, items: 0},
	{number: "KU6", date: "2026-12-18", fruit: "Sveza kupina", weight: 100, items: 2},
}

// samplePalletSeeds returns samplePallets with each fruit name looked up in
// the fruits table. A name that is missing (a dev database whose fruits were
// renamed or deleted) takes an existing fruit instead; without any fruits
// there are no pallets.
func samplePalletSeeds(ctx context.Context, db *database.DB) ([]database.Pallet, error) {
	fruits, err := db.ListFruits(ctx)
	if err != nil || len(fruits) == 0 {
		return nil, err
	}
	fruitID := map[string]int64{}
	for _, f := range fruits {
		fruitID[f.Name] = f.ID
	}
	list := make([]database.Pallet, len(samplePallets))
	for i, p := range samplePallets {
		list[i] = database.Pallet{Number: p.number, Date: p.date, FruitName: p.fruit, PalletWeight: p.weight}
		if id, ok := fruitID[p.fruit]; ok {
			list[i].FruitID = id
		} else {
			list[i].FruitID = fruits[i%len(fruits)].ID
		}
	}
	return list, nil
}

// samplePalletFills tells SeedPalletItems how to fill samplePallets.
func samplePalletFills() []database.PalletFill {
	fills := make([]database.PalletFill, len(samplePallets))
	for i, p := range samplePallets {
		fills[i] = database.PalletFill{Number: p.number, PalletWeight: p.weight, Items: p.items}
	}
	return fills
}

// samplePalletReceiptNotes are invented receipt notes with items of the
// fruits on samplePallets that sampleReceiptNotes lacks (or has too few
// of), dated just before their pallets; the last ones (2026-12-17/18) stay
// free. They are at KOTRAZA, or at Subotica and Caric on days without an
// automatic KEP entry, so the sample KEP totals don't change.
var samplePalletReceiptNotes = []sampleNote{
	{number: "9538/3", point: "KOTRAZA", date: "2025-06-09", supplierCode: "300081", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveža jagoda bez peteljke", packaging: "Gajba 12/1", price: 95, gross: 111.4, net: 96.5, newReceived: 12, newIssued: 12},
		{fruit: "Sveža jagoda bez peteljke", packaging: "Gajba 12/1", price: 95, gross: 102.8, net: 88.4, newReceived: 10, oldReceived: 2},
	}},
	{number: "114", point: "Subotica", date: "2025-06-11", supplierCode: "300077", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "Sveža jagoda bez peteljke", packaging: "Gajba 12/1", price: 95, gross: 129.4, net: 112.6, newReceived: 14, newIssued: 14},
	}},
	{number: "9539/3", point: "KOTRAZA", date: "2025-06-11", supplierCode: "300079", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "Sveža jagoda bez peteljke", packaging: "Gajba 12/1", price: 95, gross: 81, net: 70.2, newReceived: 9, newIssued: 9},
	}},
	{number: "9542/3", point: "KOTRAZA", date: "2025-06-17", supplierCode: "300076", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Miker", packaging: "Gajba 6/1", price: 260, gross: 132.5, net: 110.5, newReceived: 44, newIssued: 44},
		{fruit: "Sveza malina Miker", packaging: "Gajba 6/1", price: 260, gross: 66.75, net: 55.25, oldReceived: 23},
	}},
	{number: "115", point: "Subotica", date: "2025-06-19", supplierCode: "300075", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Glen", packaging: "GAJBA 4/1", price: 240, gross: 140.4, net: 120.4, newReceived: 50, newIssued: 50},
		{fruit: "Sveza malina Glen", packaging: "GAJBA 4/1", price: 240, gross: 52.8, net: 44.8, oldReceived: 20, oldIssued: 20},
	}},
	{number: "9546/3", point: "KOTRAZA", date: "2025-07-01", supplierCode: "8005", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza kupina loh nes", packaging: "Kartonska kutija", price: 230, gross: 245, net: 205, newReceived: 80, newIssued: 80},
		{fruit: "Sveza kupina loh nes", packaging: "Kartonska kutija", price: 230, gross: 98.6, net: 83.6, newReceived: 30},
	}},
	{number: "9544/3", point: "KOTRAZA", date: "2026-06-14", supplierCode: "300078", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "Malina organska", packaging: "Gajbe 3/1-za organsku-", price: 350, gross: 58.4, net: 46.4, oldReceived: 30, oldIssued: 30},
		{fruit: "Malina organska", packaging: "Gajbe 3/1-za organsku-", price: 350, gross: 33.9, net: 27.5, newReceived: 16},
	}},
	{number: "9543/3", point: "KOTRAZA", date: "2026-06-15", supplierCode: "30099", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Miker", packaging: "Gajba 6/1", price: 260, gross: 215, net: 180, newReceived: 70, newIssued: 70},
		{fruit: "Sveza malina Miker", packaging: "Gajba 6/1", price: 260, gross: 94.2, net: 78.2, newReceived: 32},
	}},
	{number: "9540/2", point: "Caric", date: "2026-12-15", supplierCode: "300080", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "Sveža jagoda bez peteljke", packaging: "Gajba 12/1", price: 95, gross: 150.2, net: 130.6, newReceived: 16, newIssued: 16},
		{fruit: "Sveža jagoda bez peteljke", packaging: "Gajba 12/1", price: 95, gross: 76.4, net: 66.8, oldReceived: 8},
	}},
	{number: "9547/3", point: "KOTRAZA", date: "2026-12-15", supplierCode: "300072", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza kupina loh nes", packaging: "Kartonska kutija", price: 230, gross: 160.5, net: 135.5, newReceived: 50, newIssued: 50},
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 102, net: 85, newReceived: 34, newIssued: 34},
	}},
	{number: "9545/2", point: "Caric", date: "2026-12-16", supplierCode: "300074", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Glen", packaging: "GAJBA 4/1", price: 240, gross: 96.4, net: 82.4, newReceived: 35, newIssued: 35},
		{fruit: "Sveza kupina loh nes", packaging: "Kartonska kutija", price: 230, gross: 120.5, net: 100.5, newReceived: 40, newIssued: 40},
	}},
	{number: "120", point: "Subotica", date: "2026-12-17", supplierCode: "300084", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveža jagoda bez peteljke", packaging: "Gajba 12/1", price: 95, gross: 92.4, net: 80, newReceived: 10, newIssued: 10},
		{fruit: "Sveža jagoda bez peteljke", packaging: "Gajba 12/1", price: 95, gross: 58.6, net: 51, newReceived: 6},
		{fruit: "Malina organska", packaging: "Gajbe 3/1-za organsku-", price: 350, gross: 44.8, net: 36, newReceived: 22, newIssued: 22},
	}},
	{number: "9541/3", point: "KOTRAZA", date: "2026-12-17", supplierCode: "300082", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "sveza jagoda sa peteljkom", packaging: "Gajba 12/1", price: 83.33, gross: 104.4, net: 90, newReceived: 12, newIssued: 12},
		{fruit: "sveza jagoda sa peteljkom", packaging: "Gajba 12/1", price: 83.33, gross: 61.2, net: 52.8, oldReceived: 7},
		{fruit: "Malina organska", packaging: "Gajbe 3/1-za organsku-", price: 350, gross: 25.1, net: 20.3, newReceived: 12},
	}},
	{number: "121", point: "Subotica", date: "2026-12-18", supplierCode: "300083", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "Sveža jagoda bez peteljke", packaging: "Gajba 12/1", price: 95, gross: 70.5, net: 61.5, newReceived: 7, newIssued: 7},
		{fruit: "Sveza malina Miker", packaging: "Gajba 6/1", price: 260, gross: 85, net: 70, newReceived: 30, newIssued: 30},
		{fruit: "Sveza malina Miker", packaging: "Gajba 6/1", price: 260, gross: 48.6, net: 40.6, newReceived: 16},
		{fruit: "Sveza malina Glen", packaging: "GAJBA 4/1", price: 240, gross: 60.2, net: 51.4, newReceived: 22, newIssued: 22},
		{fruit: "Sveza kupina loh nes", packaging: "Kartonska kutija", price: 230, gross: 55, net: 46, newReceived: 18},
	}},
}

// sampleFreezings are invented freezings in tunnels 1-3 over 2025 and 2026,
// with generic placeholder names: several with pallets, number 4 without
// any, number 3 below zero from the start (-18 / -22.5) with thawing filled
// in, number 6 not switched off yet.
var sampleFreezings = []database.FreezingSeed{
	{Freezing: database.Freezing{Number: 1, Tunnel: "1",
		OnDate: "2025-06-12", OnTime: "07:30", OnTemperature: 14.5, OnPerson: "Marko Marković",
		OffDate: "2025-06-13", OffTime: "06:15", OffTemperature: -20, OffPerson: "Jovan Jovanović",
		GoodsTemperature1: -18.5, GoodsTemperature2: -19, GoodsTemperature3: -18.2},
		Pallets: []string{"SJ1", "SJ2", "SJ3"}},
	{Freezing: database.Freezing{Number: 2, Tunnel: "2",
		OnDate: "2025-06-20", OnTime: "16:00", OnTemperature: 12, OnPerson: "Ana Petrović",
		OffDate: "2025-06-21", OffTime: "14:30", OffTemperature: -21.5, OffPerson: "Ana Petrović",
		GoodsTemperature1: -19, GoodsTemperature2: -18.75, GoodsTemperature3: -19.5},
		Pallets: []string{"MA1", "MA2", "MA3", "MA4"}},
	{Freezing: database.Freezing{Number: 3, Tunnel: "3",
		OnDate: "2025-07-05", OnTime: "09:00", OnTemperature: -18, OnPerson: "Jovan Jovanović",
		OffDate: "2025-07-06", OffTime: "08:45", OffTemperature: -22.5, OffPerson: "Marko Marković",
		GoodsTemperature1: -20.5, GoodsTemperature2: -21, GoodsTemperature3: -20,
		ThawStart: "10:00", ThawEnd: "13:30", ThawTemperature: 5.5,
		ThawOnPerson: "Petar Petrović", ThawOffPerson: "Ana Petrović"},
		Pallets: []string{"KU1", "KU2", "KU3"}},
	{Freezing: database.Freezing{Number: 4, Tunnel: "1",
		OnDate: "2026-06-10", OnTime: "06:00", OnTemperature: 15, OnPerson: "Marko Marković",
		OffDate: "2026-06-10", OffTime: "22:00", OffTemperature: -19.5}},
	{Freezing: database.Freezing{Number: 5, Tunnel: "2",
		OnDate: "2026-06-18", OnTime: "18:20", OnTemperature: 13.25, OnPerson: "Ana Petrović",
		OffDate: "2026-06-19", OffTime: "12:00", OffTemperature: -20.75, OffPerson: "Jovan Jovanović",
		GoodsTemperature1: -18, GoodsTemperature2: -18.4, GoodsTemperature3: -19.1},
		Pallets: []string{"MA5", "MA6", "MA10", "SJ4"}},
	{Freezing: database.Freezing{Number: 6, Tunnel: "3",
		OnDate: "2026-12-17", OnTime: "20:00", OnTemperature: 11, OnPerson: "Petar Petrović"},
		Pallets: []string{"MA7", "KU4"}},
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
	// A few later notes, so KEP has automatic entries in recent years.
	{number: "109", point: "Subotica", date: "2025-07-10", supplierCode: "300084", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 130.4, net: 110.4, newReceived: 40, newIssued: 40},
	}},
	{number: "110", point: "Subotica", date: "2025-07-10", supplierCode: "300083", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "Sveza kupina", packaging: "Gajba 6/1", price: 250, gross: 66, net: 56, newReceived: 20},
	}},
	{number: "111", point: "Subotica", date: "2026-06-15", supplierCode: "30099", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 305, net: 255, newReceived: 100, newIssued: 100},
		{fruit: "Visnja I klasa", packaging: "Drvena gajbica", price: 90, gross: 120, net: 110},
	}},
	{number: "112", point: "Subotica", date: "2026-06-16", supplierCode: "300084", paymentType: database.PaymentTypeGoods, items: []sampleItem{
		{fruit: "Sveza malina Vilamet", packaging: "Gajba 6/1", price: 277.78, gross: 92.6, net: 77.6, newReceived: 30, newIssued: 30},
	}},
	{number: "9537/2", point: "Caric", date: "2026-06-16", supplierCode: "300082", paymentType: database.PaymentTypeTransfer, items: []sampleItem{
		{fruit: "Visnja I klasa", packaging: "Drvena gajbica", price: 90, gross: 210, net: 195, newReceived: 25, newIssued: 25},
	}},
	{number: "113", point: "Subotica", date: "2026-06-16", supplierCode: "300080", paymentType: database.PaymentTypeCash, items: []sampleItem{
		{fruit: "Sveza kupina", packaging: "Kartonska kutija", price: 250, gross: 48.5, net: 40.5, newReceived: 16, newIssued: 16},
	}},
}

// sampleLedger is one invented KEP entry, by purchase point name. Automatic
// entries get their description and debit from that day's receipt notes.
type sampleLedger struct {
	point, date, description string
	debit, credit            float64
	automatic                bool
}

// sampleLedgerEntries are entries for Subotica and Caric (KOTRAZA has none),
// from 2021 to 2026, so a printed period has a carry-over ("Promet do"):
// automatic ones from one or several receipt notes, manual ones with only a
// debit, only a credit or both, several on the same day, not in date order.
var sampleLedgerEntries = []sampleLedger{
	{point: "Subotica", date: "2021-06-12", automatic: true}, // notes 95 and 96
	{point: "Subotica", date: "2021-06-14", automatic: true}, // notes 98 and 99
	{point: "Subotica", date: "2021-06-14", description: "Prodaja robe – račun 1", credit: 85000},
	{point: "Subotica", date: "2021-06-15", automatic: true}, // note 9525/1
	{point: "Subotica", date: "2021-06-22", automatic: true}, // notes 107 and 9535/1
	{point: "Caric", date: "2021-06-13", automatic: true},    // note 9524/2
	{point: "Caric", date: "2021-06-20", automatic: true},    // note 9533/2
	{point: "Subotica", date: "2024-01-15", description: "Prenos robe iz magacina", debit: 45000},
	{point: "Subotica", date: "2024-03-20", description: "Prodaja robe – račun 3", credit: 38250.5},
	{point: "Caric", date: "2024-05-05", description: "Prenos robe iz magacina", debit: 8000},
	{point: "Subotica", date: "2024-07-01", description: "Povrat robe dobavljaču", credit: 4200},
	{point: "Subotica", date: "2024-12-30", description: "Popis – višak robe", debit: 1250.75},
	{point: "Subotica", date: "2025-02-10", description: "Prenos robe iz magacina", debit: 60000},
	{point: "Subotica", date: "2025-07-10", automatic: true}, // notes 109 and 110
	{point: "Subotica", date: "2025-07-10", description: "Prodaja robe – račun 9", credit: 52000},
	{point: "Caric", date: "2025-09-09", description: "Prodaja robe – račun 4", credit: 7000},
	{point: "Subotica", date: "2025-11-04", description: "Korekcija knjiženja", debit: 300, credit: 150},
	{point: "Subotica", date: "2026-01-05", description: "Prenos robe iz magacina", debit: 25000},
	{point: "Caric", date: "2026-02-02", description: "Povrat robe dobavljaču", credit: 900},
	{point: "Subotica", date: "2026-03-18", description: "Prodaja robe – račun 12", credit: 18900},
	{point: "Subotica", date: "2026-06-16", description: "Prodaja robe – račun 15", credit: 150000},
	{point: "Subotica", date: "2026-06-15", automatic: true}, // note 111
	{point: "Subotica", date: "2026-06-16", automatic: true}, // notes 112 and 113
	{point: "Subotica", date: "2026-06-16", description: "Povrat robe dobavljaču", credit: 2300},
	{point: "Caric", date: "2026-06-16", automatic: true}, // note 9537/2
	{point: "Subotica", date: "2026-12-18", description: "Prenos robe iz magacina", debit: 12000},
}

// sampleLedgerSeeds turns sampleLedgerEntries into entries, looking up the
// purchase points by name (a missing name gives id 0, so seeding fails).
// Automatic entries whose point and date have no receipt notes are left out:
// a dev database seeded before the later sample notes existed keeps its old
// notes (SeedReceiptNotes only fills an empty table), and one missing day
// must not roll back the whole KEP seed.
func sampleLedgerSeeds(ctx context.Context, db *database.DB) ([]database.LedgerEntry, error) {
	points, err := db.ListPurchasePoints(ctx)
	if err != nil {
		return nil, err
	}
	pointID := map[string]int64{}
	for _, p := range points {
		pointID[p.Name] = p.ID
	}
	notes, err := db.ListReceiptNotes(ctx)
	if err != nil {
		return nil, err
	}
	type pointDay struct {
		point int64
		date  string
	}
	noteDays := map[pointDay]bool{}
	for _, n := range notes {
		noteDays[pointDay{n.PurchasePointID, n.Date}] = true
	}
	list := make([]database.LedgerEntry, 0, len(sampleLedgerEntries))
	for _, e := range sampleLedgerEntries {
		if e.automatic && !noteDays[pointDay{pointID[e.point], e.date}] {
			continue
		}
		list = append(list, database.LedgerEntry{PurchasePointID: pointID[e.point], Date: e.date,
			Description: e.description, Debit: e.debit, Credit: e.credit, Automatic: e.automatic})
	}
	return list, nil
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

// sampleReceiptNoteSeeds turns notes into seeds, looking up the purchase
// point, fruits and packaging by name (SeedReceiptNotes ignores them if the
// receipt notes table already has rows).
func sampleReceiptNoteSeeds(ctx context.Context, db *database.DB, notes []sampleNote) ([]database.ReceiptNoteSeed, error) {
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
	seeds := make([]database.ReceiptNoteSeed, 0, len(notes))
	for _, n := range notes {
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
// real people's data, which must not end up in the repository. A
// CollectionPoint is a samplePurchasePoints id (1 Subotica, 2 Caric,
// 3 KOTRAZA); most suppliers have none (0).
var sampleSuppliers = []database.Supplier{
	{Code: "300084", Name: "MARKOVIC PETAR", City: "KOCELJEVA", FarmID: "718500001001", RegistrationNumber: "0101970771018"},
	{Code: "300083", Name: "NIKOLIC JELENA", Address: "KRALJA PETRA I 12", City: "MACVANSKI PRICINOVIC", Phone: "064 111 2233", FarmID: "746300002002", RegistrationNumber: "1503982775021", CollectionPoint: 1},
	{Code: "300082", Name: "STOJANOVIC IVAN", City: "KORENITA", FarmID: "725500003003", RegistrationNumber: "2207975771034"},
	{Code: "300081", Name: "ILIC MILENA", City: "ZVEZDARA", FarmID: "791000004004", RegistrationNumber: "0905968776047", CollectionPoint: 3},
	{Code: "300080", Name: "PETROVIC DRAGAN", City: "VALJEVO", Phone: "014 222 333", FarmID: "708400005005", RegistrationNumber: "1812959770050"},
	{Code: "300079", Name: "JOVIC SNEZANA", Address: "GORNJA BUKOVICA", FarmID: "708400006006", RegistrationNumber: "0412961775063", CollectionPoint: 1},
	{Code: "300078", Name: "TOMIC ZORAN", Address: "JELENCA", FarmID: "746200007007", RegistrationNumber: "0606949770076"},
	{Code: "300077", Name: "RISTIC VESNA", City: "GUNJEVAC", FarmID: "744500008008", RegistrationNumber: "1508983775089", CollectionPoint: 2},
	{Code: "300076", Name: "LAZIC MILAN", Address: "POCERSKI METKOVIC", City: "SABAC", FarmID: "746400009009", RegistrationNumber: "0109971770092"},
	{Code: "300075", Name: "SIMIC BRANKO", City: "SABAC", FarmID: "746600010010", RegistrationNumber: "0811954770105"},
	{Code: "300074", Name: "ZZ VOCE PODRINJE", Address: "PODRINSKA BB", City: "15000 SABAC", BankAccount: "160-0000000123456-11", TaxID: "100123456", RegistrationNumber: "17123456", CollectionPoint: 1},
	{Code: "300073", Name: "DJORDJEVIC SAVA", Address: "MALA VRANJSKA", FarmID: "746300011011", RegistrationNumber: "2912934770118"},
	{Code: "300072", Name: "KOSTIC DEJAN", City: "KOCELJEVA", FarmID: "718400012012", RegistrationNumber: "1304976770121"},
	{Code: "30099", Name: "AGRO PROMET DOO", Address: "SABACKI PUT 17", City: "14000 VALJEVO", Phone: "014 555 666", BankAccount: "170-0000000234567-22", TaxID: "101234567", RegistrationNumber: "17234567"},
	{Code: "300071", Name: "MITROVIC DRAGANA", Address: "VLADIMIRCI", FarmID: "804200013013", RegistrationNumber: "0111948775134", CollectionPoint: 3},
	{Code: "300070", Name: "ZIVKOVIC RADOMIR", Address: "SVILEUVA", FarmID: "718500014014", RegistrationNumber: "2504972770147"},
	{Code: "57", Name: "PAVLOVIC MILOS", Address: "TUPANCI"},
	{Code: "300069", Name: "POPOVIC MIROSLAV", Address: "UBSKI PUT 40", City: "15220 KOCELJEVA", FarmID: "718500015015", DecisionNumber: "12/2025", RegistrationNumber: "1009953770150", CollectionPoint: 2},
	{Code: "300068", Name: "MAKSIMOVIC NEBOJSA", Address: "MILICINICA", RegistrationNumber: "0705980775163"},
	{Code: "8005", Name: "VOCAR VALJEVO DOO", Address: "VLADIKE NIKOLAJA 24", City: "14000 VALJEVO", BankAccount: "200-0000000345678-33", TaxID: "108345678", RegistrationNumber: "63456789", CollectionPoint: 2},
	{Code: "1562", Name: "FRUKTA DOO", Address: "ĐERDAPSKA BB", City: "14000 VALJEVO", BankAccount: "170-0000000456789-44", TaxID: "101456789"},
	{Code: "802", Name: "PLOD PROM", Address: "VALJEVSKA KAMENICA", City: "14000 VALJEVO", BankAccount: "160-0000000567890-55", TaxID: "107567890"},
	{Code: "321", Name: "RADOVANOVIC DRAGIC", Address: "SEDLARI", City: "14000 VALJEVO", BankAccount: "160-0000000678901-66", TaxID: "102678901"},
	{Code: "623", Name: "BERBA DRAGIJEVICA", Address: "DRAGIJEVICA BB", City: "14253 DRAGIJEVICA", BankAccount: "160-0000000789012-77", RegistrationNumber: "17789012"},
	{Code: "26014", Name: "SIMIC VESNA", Address: "KOCELJEVA", RegistrationNumber: "3001986775176", CollectionPoint: 1},
	{Code: "26013", Name: "PEJIC RADOVAN", Address: "RUMENKA", RegistrationNumber: "1605962770189"},
}

// sampleCompany is the company shown in `wails dev` (settings company.<field>,
// edited on Podaci o firmi; frontend/src/utils/company.ts). The shipped exe
// starts without one and asks for it on the home screen.
var sampleCompany = [][2]string{
	{"company.name", "Z.A. FRUIT d.o.o."},
	{"company.shortName", "Z.A. FRUIT"},
	{"company.site", "Caric"},
	{"company.street", "Branka Miljkovica 8/A"},
	{"company.address", "14000 Valjevo"},
	{"company.phone", "+381 15 274-607"},
	{"company.registrationNumber", "17283898"},
	{"company.taxId", "100076813"},
	{"company.bankAccount", "250-1330000985770-72"},
	{"company.activityCode", "1039 Ostala prerada i konzervisanje voća i povrća"},
	{"company.activity", "Preduzece za otkup, preradu, proizvodnju,"},
	{"company.director", "Aleksandar Cupic"},
	{"company.contractPlace", "Subotici"},
	{"company.contractFruit", "Sveža malina i višnja"},
}

// seedCompany stores each sample company detail that has never been saved,
// so details changed on Podaci o firmi are kept.
func seedCompany(ctx context.Context, db *database.DB) error {
	for _, kv := range sampleCompany {
		_, err := db.GetSetting(ctx, kv[0])
		if err == nil {
			continue
		}
		if !errors.Is(err, database.ErrNotFound) {
			return err
		}
		if _, err := db.SetSetting(ctx, kv[0], kv[1]); err != nil {
			return err
		}
	}
	return nil
}
