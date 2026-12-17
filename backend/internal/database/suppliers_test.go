package database

import (
	"context"
	"errors"
	"testing"
)

func TestSuppliersCRUD(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	list, err := db.ListSuppliers(ctx)
	if err != nil || list == nil || len(list) != 0 {
		t.Fatalf("ListSuppliers on empty table = %#v, %v; want empty non-nil slice", list, err)
	}

	first, err := db.CreateSupplier(ctx, Supplier{Code: " 007 ", Name: " PETROVIC ", City: "VALJEVO"})
	if err != nil {
		t.Fatalf("CreateSupplier: %v", err)
	}
	if first.Code != "007" || first.Name != "PETROVIC" {
		t.Errorf("CreateSupplier returned %+v, want trimmed code and name", first)
	}
	if _, err := db.CreateSupplier(ctx, Supplier{Code: "8", Name: "ZZ VOCE", CollectionPoint: 3}); err != nil {
		t.Fatalf("CreateSupplier second: %v", err)
	}

	list, err = db.ListSuppliers(ctx)
	if err != nil || len(list) != 2 || list[0].Code != "8" || list[1].Code != "007" {
		t.Fatalf("ListSuppliers = %+v, %v; want newest first (8, 007)", list, err)
	}
	if list[0].CollectionPoint != 3 {
		t.Errorf("CollectionPoint = %d, want 3", list[0].CollectionPoint)
	}

	// Rename 007 -> 9, keeping its place in the list.
	updated, err := db.UpdateSupplier(ctx, "007", Supplier{Code: "9", Name: "PETROVIC PETAR", City: "VALJEVO"})
	if err != nil || updated.Code != "9" {
		t.Fatalf("UpdateSupplier = %+v, %v", updated, err)
	}
	list, _ = db.ListSuppliers(ctx)
	if len(list) != 2 || list[1].Code != "9" || list[1].Name != "PETROVIC PETAR" {
		t.Errorf("after rename ListSuppliers = %+v", list)
	}
	// Saving without changing the code is not a duplicate.
	if _, err := db.UpdateSupplier(ctx, "9", Supplier{Code: "9", Name: "P. PETAR"}); err != nil {
		t.Errorf("UpdateSupplier keeping code: %v", err)
	}

	if err := db.DeleteSupplier(ctx, "9"); err != nil {
		t.Fatalf("DeleteSupplier: %v", err)
	}
	if n, err := db.CountSuppliers(ctx); err != nil || n != 1 {
		t.Errorf("CountSuppliers = %d, %v; want 1", n, err)
	}
}

func TestSeedSuppliers(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	// A bad row rolls everything back, so the table stays empty and a later
	// seed can still run.
	if _, err := db.SeedSuppliers(ctx, []Supplier{{Code: "1", Name: "A"}, {Code: "x", Name: "B"}}); !errors.Is(err, ErrCodeNotDigits) {
		t.Fatalf("seed with bad row: err = %v, want ErrCodeNotDigits", err)
	}
	if n, _ := db.CountSuppliers(ctx); n != 0 {
		t.Fatalf("after failed seed: %d suppliers, want 0", n)
	}

	seeded, err := db.SeedSuppliers(ctx, []Supplier{{Code: "1", Name: "OLD"}, {Code: "2", Name: "NEW"}})
	if err != nil || !seeded {
		t.Fatalf("SeedSuppliers = %v, %v; want true, nil", seeded, err)
	}
	if list, _ := db.ListSuppliers(ctx); len(list) != 2 || list[0].Code != "2" {
		t.Errorf("after seed ListSuppliers = %+v, want last seeded row first", list)
	}
	// Not empty any more: nothing is added.
	if seeded, err := db.SeedSuppliers(ctx, []Supplier{{Code: "3", Name: "C"}}); err != nil || seeded {
		t.Errorf("second SeedSuppliers = %v, %v; want false, nil", seeded, err)
	}
}

func TestSupplierErrors(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)
	if _, err := db.CreateSupplier(ctx, Supplier{Code: "1", Name: "A"}); err != nil {
		t.Fatal(err)
	}
	if _, err := db.CreateSupplier(ctx, Supplier{Code: "2", Name: "B"}); err != nil {
		t.Fatal(err)
	}

	tests := []struct {
		name string
		run  func() error
		want error
	}{
		{"create duplicate code", func() error { _, err := db.CreateSupplier(ctx, Supplier{Code: "1", Name: "X"}); return err }, ErrDuplicateCode},
		{"create empty code", func() error { _, err := db.CreateSupplier(ctx, Supplier{Code: " ", Name: "X"}); return err }, ErrCodeEmpty},
		{"create non-digit code", func() error { _, err := db.CreateSupplier(ctx, Supplier{Code: "1a", Name: "X"}); return err }, ErrCodeNotDigits},
		{"create empty name", func() error { _, err := db.CreateSupplier(ctx, Supplier{Code: "3"}); return err }, ErrNameEmpty},
		{"rename onto taken code", func() error { _, err := db.UpdateSupplier(ctx, "1", Supplier{Code: "2", Name: "A"}); return err }, ErrDuplicateCode},
		{"update missing", func() error { _, err := db.UpdateSupplier(ctx, "99", Supplier{Code: "99", Name: "A"}); return err }, ErrNotFound},
		{"delete missing", func() error { return db.DeleteSupplier(ctx, "99") }, ErrNotFound},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.run(); !errors.Is(err, tt.want) {
				t.Errorf("err = %v, want %v", err, tt.want)
			}
		})
	}
	if n, _ := db.CountSuppliers(ctx); n != 2 {
		t.Errorf("failed calls changed the table: %d suppliers, want 2", n)
	}
}
