package backend

import (
	"context"
	"math"
	"strings"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// freezingTestApp returns an app with one fruit, two formed pallets (MA1,
// KU1) and a valid freezing that is not saved yet.
func freezingTestApp(t *testing.T) (*App, map[string]database.Pallet, database.Freezing) {
	t.Helper()
	a := newTestApp(t, nil)
	db, ctx, err := a.database()
	if err != nil {
		t.Fatal(err)
	}
	fruit, err := a.CreateFruit(database.Fruit{Name: "Sveza malina Vilamet"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.SeedPallets(ctx, []database.Pallet{
		{Number: "MA1", Date: "2026-06-15", FruitID: fruit.ID, Gross: 450, Crates: 60},
		{Number: "KU1", Date: "2026-06-16", FruitID: fruit.ID, Gross: 180.5, Crates: 24},
	}); err != nil {
		t.Fatal(err)
	}
	list, err := a.ListFormedPallets()
	if err != nil || len(list) != 2 {
		t.Fatalf("ListFormedPallets = %+v, %v", list, err)
	}
	pallets := map[string]database.Pallet{}
	for _, p := range list {
		pallets[p.Number] = p
	}
	return a, pallets, database.Freezing{Number: 1, Tunnel: "1", OnDate: "2026-06-18", OnTime: "08:00",
		OnTemperature: -18, OnPerson: "Marko Marković"}
}

func TestFreezingBindings(t *testing.T) {
	a, pallets, f := freezingTestApp(t)

	if n, err := a.NextFreezingNumber(); err != nil || n != 1 {
		t.Errorf("NextFreezingNumber = %d, %v; want 1", n, err)
	}
	saved, err := a.CreateFreezing(f)
	if err != nil || saved.ID == 0 || saved.Number != 1 {
		t.Fatalf("CreateFreezing = %+v, %v", saved, err)
	}
	saved.OffDate, saved.OffTemperature = "2026-06-19", -22.456
	if saved, err = a.UpdateFreezing(saved); err != nil || saved.OffTemperature != -22.46 {
		t.Fatalf("UpdateFreezing = %+v, %v", saved, err)
	}
	if n, err := a.NextFreezingNumber(); err != nil || n != 2 {
		t.Errorf("NextFreezingNumber = %d, %v; want 2", n, err)
	}
	if list, err := a.ListFreezings(); err != nil || len(list) != 1 || list[0] != saved {
		t.Errorf("ListFreezings = %+v, %v", list, err)
	}

	p, err := a.AddFreezingPallet(saved.ID, pallets["MA1"].ID)
	if err != nil || p.FreezingID != saved.ID || p.FruitName != "Sveza malina Vilamet" {
		t.Fatalf("AddFreezingPallet = %+v, %v", p, err)
	}
	if on, err := a.ListFreezingPallets(saved.ID); err != nil || len(on) != 1 || on[0] != p {
		t.Errorf("ListFreezingPallets = %+v, %v", on, err)
	}
	if formed, err := a.ListFormedPallets(); err != nil || len(formed) != 1 || formed[0].Number != "KU1" {
		t.Errorf("ListFormedPallets = %+v, %v; want KU1", formed, err)
	}
	if _, err := a.AddFreezingPallet(saved.ID, pallets["KU1"].ID); err != nil {
		t.Fatal(err)
	}
	if p, err = a.RemoveFreezingPallet(saved.ID, pallets["KU1"].ID); err != nil || p.FreezingID != 0 {
		t.Errorf("RemoveFreezingPallet = %+v, %v", p, err)
	}

	// Deleting the freezing puts its pallets back among the formed ones.
	if err := a.DeleteFreezing(saved.ID); err != nil {
		t.Fatalf("DeleteFreezing: %v", err)
	}
	if formed, err := a.ListFormedPallets(); err != nil || len(formed) != 2 {
		t.Errorf("ListFormedPallets after DeleteFreezing = %+v, %v; want both", formed, err)
	}
}

func TestFreezingBindingMessages(t *testing.T) {
	a, pallets, f := freezingTestApp(t)
	existing, err := a.CreateFreezing(f)
	if err != nil {
		t.Fatal(err)
	}
	other := f
	other.Number = 7
	second, err := a.CreateFreezing(other)
	if err != nil {
		t.Fatal(err)
	}
	if _, err := a.AddFreezingPallet(second.ID, pallets["MA1"].ID); err != nil {
		t.Fatal(err)
	}

	with := func(change func(*database.Freezing)) database.Freezing {
		g := f
		g.Number = 2
		change(&g)
		return g
	}
	create := func(g database.Freezing) func() error {
		return func() error { _, err := a.CreateFreezing(g); return err }
	}
	long := strings.Repeat("Ž", 51)
	tests := []struct {
		name string
		call func() error
		want string
	}{
		{"empty tunnel", create(with(func(g *database.Freezing) { g.Tunnel = ""; g.Number = 0 })), "Unesite broj tunela."},
		{"long tunnel", create(with(func(g *database.Freezing) { g.Tunnel = "12345678901" })), "Broj tunela može imati najviše 10 znakova."},
		{"zero number", create(with(func(g *database.Freezing) { g.Number = 0; g.OnDate = "" })), "Broj zamrzavanja mora biti ceo broj veći od nule."},
		{"taken number", create(with(func(g *database.Freezing) { g.Number = 7 })), "Zamrzavanje sa brojem 7 već postoji."},
		{"taken number on update", func() error {
			g := existing
			g.Number = 7
			_, err := a.UpdateFreezing(g)
			return err
		}, "Zamrzavanje sa brojem 7 već postoji."},
		{"bad on date", create(with(func(g *database.Freezing) { g.OnDate = "18.06.2026" })), "Unesite ispravan datum uključenja."},
		{"bad off date", create(with(func(g *database.Freezing) { g.OffDate = "2026-13-01" })), "Unesite ispravan datum isključenja."},
		{"off before on", create(with(func(g *database.Freezing) { g.OffDate = "2026-06-01" })), "Datum isključenja ne može biti pre datuma uključenja."},
		{"bad on time", create(with(func(g *database.Freezing) { g.OnTime = "830" })), "Vreme uključenja mora biti u obliku hh:mm."},
		{"bad off time", create(with(func(g *database.Freezing) { g.OffTime = "25:00" })), "Vreme isključenja mora biti u obliku hh:mm."},
		{"bad thaw start", create(with(func(g *database.Freezing) { g.ThawStart = "8.30" })), "Početak otapanja mora biti u obliku hh:mm."},
		{"bad thaw end", create(with(func(g *database.Freezing) { g.ThawEnd = "08:75" })), "Završetak otapanja mora biti u obliku hh:mm."},
		{"NaN temperature", create(with(func(g *database.Freezing) { g.ThawTemperature = math.NaN() })), "Temperatura mora biti broj."},
		{"long on person", create(with(func(g *database.Freezing) { g.OnPerson = long })), "Ime i prezime (uključenje) može imati najviše 50 znakova."},
		{"long off person", create(with(func(g *database.Freezing) { g.OffPerson = long })), "Ime i prezime (isključenje) može imati najviše 50 znakova."},
		{"long thaw on person", create(with(func(g *database.Freezing) { g.ThawOnPerson = long })), "Uključio (otapanje) može imati najviše 50 znakova."},
		{"long thaw off person", create(with(func(g *database.Freezing) { g.ThawOffPerson = long })), "Isključio (otapanje) može imati najviše 50 znakova."},
		{"update missing", func() error {
			_, err := a.UpdateFreezing(with(func(g *database.Freezing) { g.ID = 999; g.Tunnel = "" }))
			return err
		}, "Zamrzavanje ne postoji."},
		{"delete missing", func() error { return a.DeleteFreezing(999) }, "Zamrzavanje ne postoji."},
		{"list pallets of missing", func() error { _, err := a.ListFreezingPallets(999); return err }, "Zamrzavanje ne postoji."},
		{"add to missing freezing", func() error { _, err := a.AddFreezingPallet(999, 999); return err }, "Zamrzavanje ne postoji."},
		{"add missing pallet", func() error { _, err := a.AddFreezingPallet(existing.ID, 999); return err }, "Paleta ne postoji."},
		{"add frozen pallet", func() error { _, err := a.AddFreezingPallet(existing.ID, pallets["MA1"].ID); return err }, "Paleta je već na zamrzavanju 7."},
		{"add pallet twice", func() error { _, err := a.AddFreezingPallet(second.ID, pallets["MA1"].ID); return err }, "Paleta je već na zamrzavanju 7."},
		{"remove from missing freezing", func() error { _, err := a.RemoveFreezingPallet(999, pallets["MA1"].ID); return err }, "Zamrzavanje ne postoji."},
		{"remove missing pallet", func() error { _, err := a.RemoveFreezingPallet(existing.ID, 999); return err }, "Paleta ne postoji."},
		{"remove pallet of another freezing", func() error { _, err := a.RemoveFreezingPallet(existing.ID, pallets["MA1"].ID); return err }, "Paleta nije na ovom zamrzavanju."},
		{"remove formed pallet", func() error { _, err := a.RemoveFreezingPallet(existing.ID, pallets["KU1"].ID); return err }, "Paleta nije na ovom zamrzavanju."},
		{"delete fruit on a pallet", func() error { return a.DeleteFruit(pallets["MA1"].FruitID) }, "Voće se koristi na prijemnim listovima ili paletama i ne može se obrisati."},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.call(); err == nil || err.Error() != tt.want {
				t.Errorf("err = %v, want %q", err, tt.want)
			}
		})
	}

	broken := newTestApp(t, context.DeadlineExceeded)
	if _, err := broken.CreateFreezing(f); err == nil || err.Error() != saveFailed {
		t.Errorf("CreateFreezing without database: err = %v, want %q", err, saveFailed)
	}
	if _, err := broken.UpdateFreezing(f); err == nil || err.Error() != saveFailed {
		t.Errorf("UpdateFreezing without database: err = %v, want %q", err, saveFailed)
	}
	if err := broken.DeleteFreezing(1); err == nil || err.Error() != deleteFailed {
		t.Errorf("DeleteFreezing without database: err = %v, want %q", err, deleteFailed)
	}
	if _, err := broken.AddFreezingPallet(1, 1); err == nil || err.Error() != saveFailed {
		t.Errorf("AddFreezingPallet without database: err = %v, want %q", err, saveFailed)
	}
	if _, err := broken.RemoveFreezingPallet(1, 1); err == nil || err.Error() != saveFailed {
		t.Errorf("RemoveFreezingPallet without database: err = %v, want %q", err, saveFailed)
	}
	if _, err := broken.ListFreezings(); err == nil {
		t.Error("ListFreezings without database: err = nil")
	}
	if _, err := broken.NextFreezingNumber(); err == nil {
		t.Error("NextFreezingNumber without database: err = nil")
	}
}
