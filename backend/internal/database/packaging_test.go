package database

import (
	"context"
	"errors"
	"math"
	"testing"
)

func TestPackagingCRUD(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	list, err := db.ListPackaging(ctx)
	if err != nil || list == nil || len(list) != 0 {
		t.Fatalf("ListPackaging on empty table = %#v, %v; want empty non-nil slice", list, err)
	}

	crate, err := db.CreatePackaging(ctx, Packaging{ID: 99, Name: " Gajba 6/1 ", Weight: 500.004, OldPackaging: true})
	if err != nil {
		t.Fatalf("CreatePackaging: %v", err)
	}
	if crate.ID == 99 || crate.ID == 0 || crate.Name != "Gajba 6/1" || crate.Weight != 500 {
		t.Errorf("CreatePackaging = %+v, want new id, trimmed name, weight rounded to 500", crate)
	}
	if z, err := db.CreatePackaging(ctx, Packaging{Name: "Nula", Weight: math.Copysign(0, -1)}); err != nil || math.Signbit(z.Weight) {
		t.Errorf("CreatePackaging with -0 = %+v, %v; want weight +0", z, err)
	} else if err := db.DeletePackaging(ctx, z.ID); err != nil {
		t.Fatal(err)
	}
	box, err := db.CreatePackaging(ctx, Packaging{Name: "Kutija", Weight: 1200.5, FrozenGoods: true})
	if err != nil {
		t.Fatalf("CreatePackaging second: %v", err)
	}

	list, _ = db.ListPackaging(ctx)
	if len(list) != 2 || list[0].ID != crate.ID || list[1] != box {
		t.Fatalf("ListPackaging = %+v, want [crate, box] by id", list)
	}
	if !list[0].OldPackaging || list[0].FrozenGoods || !list[1].FrozenGoods {
		t.Errorf("flags not stored: %+v", list)
	}

	box.Name, box.FrozenGoods = "Kartonska kutija", false
	if _, err := db.UpdatePackaging(ctx, box); err != nil {
		t.Fatalf("UpdatePackaging: %v", err)
	}
	list, _ = db.ListPackaging(ctx)
	if list[1].Name != "Kartonska kutija" || list[1].FrozenGoods {
		t.Errorf("after update = %+v", list[1])
	}

	if err := db.DeletePackaging(ctx, crate.ID); err != nil {
		t.Fatalf("DeletePackaging: %v", err)
	}
	// AUTOINCREMENT: a deleted id is never handed out again.
	again, err := db.CreatePackaging(ctx, Packaging{Name: "Nova"})
	if err != nil || again.ID <= box.ID {
		t.Errorf("CreatePackaging after delete = %+v, %v; want id > %d", again, err, box.ID)
	}
}

func TestPackagingErrors(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	tests := []struct {
		name string
		run  func() error
		want error
	}{
		{"empty name", func() error { _, err := db.CreatePackaging(ctx, Packaging{Name: "  "}); return err }, ErrPackagingName},
		{"negative weight", func() error { _, err := db.CreatePackaging(ctx, Packaging{Name: "A", Weight: -1}); return err }, ErrPackagingWeight},
		{"NaN weight", func() error { _, err := db.CreatePackaging(ctx, Packaging{Name: "A", Weight: math.NaN()}); return err }, ErrPackagingWeight},
		{"update missing", func() error { _, err := db.UpdatePackaging(ctx, Packaging{ID: 7, Name: "A"}); return err }, ErrNotFound},
		{"delete missing", func() error { return db.DeletePackaging(ctx, 7) }, ErrNotFound},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.run(); !errors.Is(err, tt.want) {
				t.Errorf("err = %v, want %v", err, tt.want)
			}
		})
	}
}

func TestSeedPackaging(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	if _, err := db.SeedPackaging(ctx, []Packaging{{Name: "A"}, {Name: ""}}); !errors.Is(err, ErrPackagingName) {
		t.Fatalf("seed with bad row: err = %v, want ErrPackagingName", err)
	}
	if list, _ := db.ListPackaging(ctx); len(list) != 0 {
		t.Fatalf("after failed seed: %d rows, want 0", len(list))
	}
	if seeded, err := db.SeedPackaging(ctx, []Packaging{{Name: "A"}, {Name: "B"}}); err != nil || !seeded {
		t.Fatalf("SeedPackaging = %v, %v; want true, nil", seeded, err)
	}
	if seeded, err := db.SeedPackaging(ctx, []Packaging{{Name: "C"}}); err != nil || seeded {
		t.Errorf("second SeedPackaging = %v, %v; want false, nil", seeded, err)
	}
	if list, _ := db.ListPackaging(ctx); len(list) != 2 || list[0].Name != "A" {
		t.Errorf("after seed = %+v, want A, B", list)
	}
}
