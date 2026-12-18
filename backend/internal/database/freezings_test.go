package database

import (
	"context"
	"errors"
	"math"
	"strings"
	"testing"
)

// freezingFixture is a database with two fruits and three formed pallets.
type freezingFixture struct {
	db      *DB
	fruit   Fruit
	pallets map[string]Pallet
}

func newFreezingFixture(t *testing.T) freezingFixture {
	t.Helper()
	ctx := context.Background()
	db := openTestDB(t)
	fruit, err := db.CreateFruit(ctx, Fruit{Name: "Sveza malina Vilamet"})
	if err != nil {
		t.Fatal(err)
	}
	berry, err := db.CreateFruit(ctx, Fruit{Name: "Sveza kupina"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.SeedPallets(ctx, []Pallet{
		{Number: "MA2", Date: "2026-06-16", FruitID: fruit.ID, PalletWeight: 25.255},
		{Number: " MA10 ", Date: "2026-06-15", FruitID: fruit.ID, Gross: 300, Crates: 40, FreezingID: 99},
		{Number: "KU1", Date: "2026-06-15", FruitID: berry.ID},
	}); err != nil {
		t.Fatal(err)
	}
	list, err := db.ListFormedPallets(ctx)
	if err != nil {
		t.Fatal(err)
	}
	pallets := map[string]Pallet{}
	for _, p := range list {
		pallets[p.Number] = p
	}
	return freezingFixture{db: db, fruit: fruit, pallets: pallets}
}

func validFreezing() Freezing {
	return Freezing{Number: 1, Tunnel: "1", OnDate: "2026-06-18", OnTime: "08:00", OnTemperature: 12.5,
		OnPerson: "Marko Marković", OffDate: "2026-06-19", OffTime: "06:30", OffTemperature: -20}
}

func TestFreezingCRUD(t *testing.T) {
	ctx := context.Background()
	db := newFreezingFixture(t).db

	if list, err := db.ListFreezings(ctx); err != nil || list == nil || len(list) != 0 {
		t.Fatalf("ListFreezings on empty table = %#v, %v", list, err)
	}
	if n, err := db.NextFreezingNumber(ctx); err != nil || n != 1 {
		t.Errorf("NextFreezingNumber on empty table = %d, %v; want 1", n, err)
	}
	in := Freezing{ID: 99, Number: 2, Tunnel: " 2 ", OnDate: " 2026-06-18 ", OnTime: "08:00",
		OnTemperature: -18.004, OnPerson: " Ana Petrović ", GoodsTemperature1: -18.555,
		ThawStart: "23:59", ThawTemperature: 4.5}
	saved, err := db.CreateFreezing(ctx, in)
	if err != nil {
		t.Fatalf("CreateFreezing: %v", err)
	}
	want := Freezing{ID: saved.ID, Number: 2, Tunnel: "2", OnDate: "2026-06-18", OnTime: "08:00",
		OnTemperature: -18, OnPerson: "Ana Petrović", GoodsTemperature1: -18.56, ThawStart: "23:59", ThawTemperature: 4.5}
	if saved != want || saved.ID == 99 {
		t.Errorf("CreateFreezing = %+v, want %+v (new id, trimmed, rounded, no switch-off)", saved, want)
	}
	older, err := db.CreateFreezing(ctx, validFreezing())
	if err != nil {
		t.Fatal(err)
	}
	if n, err := db.NextFreezingNumber(ctx); err != nil || n != 3 {
		t.Errorf("NextFreezingNumber = %d, %v; want 3 (highest + 1)", n, err)
	}
	list, err := db.ListFreezings(ctx)
	if err != nil || len(list) != 2 || list[0] != saved || list[1] != older {
		t.Errorf("ListFreezings = %+v, %v; want number descending", list, err)
	}

	saved.Number = 10
	saved.OffDate = "2026-06-18" // same day as switch-on is fine
	updated, err := db.UpdateFreezing(ctx, saved)
	if err != nil || updated != saved {
		t.Errorf("UpdateFreezing = %+v, %v; want %+v", updated, err, saved)
	}
	// Keeping its own number is not a duplicate.
	if _, err := db.UpdateFreezing(ctx, updated); err != nil {
		t.Errorf("UpdateFreezing with its own number: %v", err)
	}
	if _, err := db.UpdateFreezing(ctx, Freezing{ID: 999}); !errors.Is(err, ErrNotFound) {
		t.Errorf("UpdateFreezing(missing) err = %v, want ErrNotFound first", err)
	}
	if err := db.DeleteFreezing(ctx, updated.ID); err != nil {
		t.Fatalf("DeleteFreezing: %v", err)
	}
	if err := db.DeleteFreezing(ctx, updated.ID); !errors.Is(err, ErrNotFound) {
		t.Errorf("DeleteFreezing twice: err = %v, want ErrNotFound", err)
	}
}

func TestFreezingValidation(t *testing.T) {
	ctx := context.Background()
	db := newFreezingFixture(t).db
	existing, err := db.CreateFreezing(ctx, validFreezing())
	if err != nil {
		t.Fatal(err)
	}
	with := func(change func(*Freezing)) Freezing {
		f := validFreezing()
		f.Number = 2
		change(&f)
		return f
	}
	long := strings.Repeat("Ž", MaxFreezingPerson+1)
	tests := []struct {
		name string
		in   Freezing
		want error
	}{
		{"empty tunnel", with(func(f *Freezing) { f.Tunnel = " "; f.Number = 0 }), ErrFreezingTunnel},
		{"long tunnel", with(func(f *Freezing) { f.Tunnel = strings.Repeat("Š", 11); f.Number = 0 }), ErrFreezingTunnelLength},
		{"zero number", with(func(f *Freezing) { f.Number = 0; f.OnDate = "" }), ErrFreezingNumber},
		{"negative number", with(func(f *Freezing) { f.Number = -3 }), ErrFreezingNumber},
		{"taken number", with(func(f *Freezing) { f.Number = existing.Number; f.OnDate = "" }), ErrFreezingNumberTaken},
		{"empty on date", with(func(f *Freezing) { f.OnDate = ""; f.OffDate = "x" }), ErrFreezingOnDate},
		{"bad on date", with(func(f *Freezing) { f.OnDate = "18.06.2026" }), ErrFreezingOnDate},
		{"bad off date", with(func(f *Freezing) { f.OffDate = "2026-02-30"; f.OnTime = "x" }), ErrFreezingOffDate},
		{"off before on", with(func(f *Freezing) { f.OffDate = "2026-06-17"; f.OnTime = "x" }), ErrFreezingDateOrder},
		{"bad on time", with(func(f *Freezing) { f.OnTime = "8:00"; f.OffTime = "x" }), ErrFreezingOnTime},
		{"on time hour 24", with(func(f *Freezing) { f.OnTime = "24:00" }), ErrFreezingOnTime},
		{"bad off time", with(func(f *Freezing) { f.OffTime = "06:60"; f.ThawStart = "x" }), ErrFreezingOffTime},
		{"bad thaw start", with(func(f *Freezing) { f.ThawStart = "0a:00"; f.ThawEnd = "x" }), ErrFreezingThawStart},
		{"bad thaw end", with(func(f *Freezing) { f.ThawEnd = "08.30"; f.OnTemperature = math.NaN() }), ErrFreezingThawEnd},
		{"NaN temperature", with(func(f *Freezing) { f.OnTemperature = math.NaN(); f.OnPerson = long }), ErrFreezingTemperature},
		{"infinite goods temperature", with(func(f *Freezing) { f.GoodsTemperature3 = math.Inf(-1) }), ErrFreezingTemperature},
		{"long on person", with(func(f *Freezing) { f.OnPerson = long; f.OffPerson = long }), ErrFreezingOnPerson},
		{"long off person", with(func(f *Freezing) { f.OffPerson = long }), ErrFreezingOffPerson},
		{"long thaw on person", with(func(f *Freezing) { f.ThawOnPerson = long }), ErrFreezingThawOnPerson},
		{"long thaw off person", with(func(f *Freezing) { f.ThawOffPerson = long }), ErrFreezingThawOffPerson},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, err := db.CreateFreezing(ctx, tt.in)
			if !errors.Is(err, tt.want) || !errors.Is(err, ErrInvalidFreezing) {
				t.Errorf("CreateFreezing err = %v, want %v", err, tt.want)
			}
		})
	}
	// Limits are inclusive and count characters, not bytes.
	ok := with(func(f *Freezing) {
		f.Tunnel = strings.Repeat("Š", MaxFreezingTunnel)
		f.OnPerson = strings.Repeat("Ž", MaxFreezingPerson)
		f.OffDate, f.OffTime, f.OnTime = "", "", "00:00"
	})
	if _, err := db.CreateFreezing(ctx, ok); err != nil {
		t.Errorf("CreateFreezing at the limits: %v", err)
	}
}

func TestFreezingPallets(t *testing.T) {
	ctx := context.Background()
	fx := newFreezingFixture(t)
	db := fx.db

	// Formed pallets by date, then id; numbers trimmed, weight rounded, stored
	// gross and crates ignored (computed from items), never frozen when seeded.
	formed, err := db.ListFormedPallets(ctx)
	if err != nil || len(formed) != 3 || formed[0].Number != "MA10" || formed[1].Number != "KU1" || formed[2].Number != "MA2" {
		t.Fatalf("ListFormedPallets = %+v, %v; want MA10, KU1, MA2", formed, err)
	}
	ma2 := fx.pallets["MA2"]
	want := Pallet{ID: ma2.ID, Number: "MA2", Date: "2026-06-16", FruitID: fx.fruit.ID,
		FruitName: "Sveza malina Vilamet", PalletWeight: 25.26, Gross: 25.26}
	if ma2 != want || fx.pallets["MA10"].FreezingID != 0 || fx.pallets["MA10"].Gross != 0 {
		t.Errorf("seeded pallet = %+v, want %+v", ma2, want)
	}

	first, err := db.CreateFreezing(ctx, validFreezing())
	if err != nil {
		t.Fatal(err)
	}
	second := validFreezing()
	second.Number = 7
	other, err := db.CreateFreezing(ctx, second)
	if err != nil {
		t.Fatal(err)
	}
	if list, err := db.ListFreezingPallets(ctx, first.ID); err != nil || list == nil || len(list) != 0 {
		t.Errorf("ListFreezingPallets on a new freezing = %#v, %v", list, err)
	}
	for _, n := range []string{"MA2", "KU1"} {
		p, err := db.AddFreezingPallet(ctx, first.ID, fx.pallets[n].ID)
		if err != nil || p.FreezingID != first.ID || p.FreezingNumber != first.Number || p.Number != n {
			t.Fatalf("AddFreezingPallet(%s) = %+v, %v", n, p, err)
		}
	}
	on, err := db.ListFreezingPallets(ctx, first.ID)
	if err != nil || len(on) != 2 || on[0].Number != "MA2" || on[1].Number != "KU1" {
		t.Errorf("ListFreezingPallets = %+v, %v; want MA2, KU1 (by id)", on, err)
	}
	if formed, err := db.ListFormedPallets(ctx); err != nil || len(formed) != 1 || formed[0].Number != "MA10" {
		t.Errorf("ListFormedPallets after adding = %+v, %v; want MA10 only", formed, err)
	}

	var frozen *PalletFrozenError
	for _, id := range []int64{first.ID, other.ID} { // this freezing or another one
		_, err := db.AddFreezingPallet(ctx, id, fx.pallets["MA2"].ID)
		if !errors.As(err, &frozen) || frozen.FreezingNumber != first.Number || !errors.Is(err, ErrPalletFrozen) {
			t.Errorf("AddFreezingPallet of a frozen pallet to %d: err = %v, want PalletFrozenError(%d)", id, err, first.Number)
		}
	}
	if _, err := db.AddFreezingPallet(ctx, 999, fx.pallets["MA10"].ID); !errors.Is(err, ErrNotFound) || errors.Is(err, ErrPalletNotFound) {
		t.Errorf("AddFreezingPallet(missing freezing) err = %v, want ErrNotFound", err)
	}
	if _, err := db.AddFreezingPallet(ctx, first.ID, 999); !errors.Is(err, ErrPalletNotFound) {
		t.Errorf("AddFreezingPallet(missing pallet) err = %v, want ErrPalletNotFound", err)
	}
	if _, err := db.ListFreezingPallets(ctx, 999); !errors.Is(err, ErrNotFound) {
		t.Errorf("ListFreezingPallets(missing) err = %v, want ErrNotFound", err)
	}

	if _, err := db.RemoveFreezingPallet(ctx, other.ID, fx.pallets["MA2"].ID); !errors.Is(err, ErrPalletNotOnFreezing) {
		t.Errorf("RemoveFreezingPallet from another freezing: err = %v, want ErrPalletNotOnFreezing", err)
	}
	if _, err := db.RemoveFreezingPallet(ctx, first.ID, fx.pallets["MA10"].ID); !errors.Is(err, ErrPalletNotOnFreezing) {
		t.Errorf("RemoveFreezingPallet of a formed pallet: err = %v, want ErrPalletNotOnFreezing", err)
	}
	if _, err := db.RemoveFreezingPallet(ctx, 999, fx.pallets["MA2"].ID); !errors.Is(err, ErrNotFound) || errors.Is(err, ErrPalletNotFound) {
		t.Errorf("RemoveFreezingPallet(missing freezing) err = %v, want ErrNotFound", err)
	}
	if _, err := db.RemoveFreezingPallet(ctx, first.ID, 999); !errors.Is(err, ErrPalletNotFound) {
		t.Errorf("RemoveFreezingPallet(missing pallet) err = %v, want ErrPalletNotFound", err)
	}
	p, err := db.RemoveFreezingPallet(ctx, first.ID, fx.pallets["KU1"].ID)
	if err != nil || p.FreezingID != 0 {
		t.Errorf("RemoveFreezingPallet = %+v, %v; want released", p, err)
	}

	// A fruit on a pallet can't be deleted.
	if err := db.DeleteFruit(ctx, fx.fruit.ID); !errors.Is(err, ErrInUse) {
		t.Errorf("DeleteFruit used by a pallet: err = %v, want ErrInUse", err)
	}

	// Deleting the freezing releases its pallets.
	if err := db.DeleteFreezing(ctx, first.ID); err != nil {
		t.Fatal(err)
	}
	if formed, err := db.ListFormedPallets(ctx); err != nil || len(formed) != 3 {
		t.Errorf("ListFormedPallets after DeleteFreezing = %+v, %v; want all 3", formed, err)
	}
}

func TestSeedPalletsAndFreezings(t *testing.T) {
	ctx := context.Background()
	fx := newFreezingFixture(t)
	db := fx.db

	// Pallets are seeded only into an empty table.
	if ok, err := db.SeedPallets(ctx, []Pallet{{Number: "X", Date: "2026-01-01", FruitID: fx.fruit.ID}}); ok || err != nil {
		t.Errorf("SeedPallets on a filled table = %v, %v; want false, nil", ok, err)
	}
	bad := []struct {
		name string
		p    Pallet
	}{
		{"empty number", Pallet{Number: " ", Date: "2026-01-01", FruitID: fx.fruit.ID}},
		{"bad date", Pallet{Number: "X", Date: "1.1.2026", FruitID: fx.fruit.ID}},
		{"unknown fruit", Pallet{Number: "X", Date: "2026-01-01", FruitID: 999}},
		{"negative pallet weight", Pallet{Number: "X", Date: "2026-01-01", FruitID: fx.fruit.ID, PalletWeight: -1}},
	}
	for _, tt := range bad {
		t.Run(tt.name, func(t *testing.T) {
			empty := openTestDB(t)
			fruit, err := empty.CreateFruit(ctx, Fruit{Name: "Sveza kupina"})
			if err != nil {
				t.Fatal(err)
			}
			p := tt.p
			if p.FruitID != 999 {
				p.FruitID = fruit.ID
			}
			if _, err := empty.SeedPallets(ctx, []Pallet{p}); !errors.Is(err, ErrInvalidPallet) {
				t.Errorf("SeedPallets err = %v, want ErrInvalidPallet", err)
			}
		})
	}

	f2 := validFreezing()
	f2.Number = 2
	ok, err := db.SeedFreezings(ctx, []FreezingSeed{
		{Freezing: validFreezing(), Pallets: []string{"MA2", "MA10"}},
		{Freezing: f2},
	})
	if !ok || err != nil {
		t.Fatalf("SeedFreezings = %v, %v", ok, err)
	}
	list, err := db.ListFreezings(ctx)
	if err != nil || len(list) != 2 {
		t.Fatalf("ListFreezings = %+v, %v", list, err)
	}
	if on, err := db.ListFreezingPallets(ctx, list[1].ID); err != nil || len(on) != 2 {
		t.Errorf("pallets of seeded freezing 1 = %+v, %v; want 2", on, err)
	}
	if ok, err := db.SeedFreezings(ctx, []FreezingSeed{{Freezing: validFreezing()}}); ok || err != nil {
		t.Errorf("SeedFreezings on a filled table = %v, %v; want false, nil", ok, err)
	}

	// A missing or frozen pallet makes the seed fail and roll back.
	other := newFreezingFixture(t).db
	if _, err := other.SeedFreezings(ctx, []FreezingSeed{{Freezing: validFreezing(), Pallets: []string{"MA2", "NOPE"}}}); err == nil {
		t.Error("SeedFreezings with a missing pallet: err = nil")
	}
	if list, err := other.ListFreezings(ctx); err != nil || len(list) != 0 {
		t.Errorf("freezings after a failed seed = %+v, %v; want none", list, err)
	}
	if _, err := other.SeedFreezings(ctx, []FreezingSeed{{Freezing: Freezing{Number: 1}}}); !errors.Is(err, ErrInvalidFreezing) {
		t.Errorf("SeedFreezings with an invalid freezing: err = %v, want ErrInvalidFreezing", err)
	}
}
