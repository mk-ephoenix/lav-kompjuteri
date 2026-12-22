package database

import (
	"context"
	"errors"
	"testing"
)

func TestPurchasePointCRUD(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	list, err := db.ListPurchasePoints(ctx)
	if err != nil || list == nil || len(list) != 0 {
		t.Fatalf("ListPurchasePoints on empty table = %#v, %v; want empty non-nil slice", list, err)
	}

	first, err := db.CreatePurchasePoint(ctx, PurchasePoint{ID: 99, Name: " Subotica "})
	if err != nil {
		t.Fatalf("CreatePurchasePoint: %v", err)
	}
	if first.ID == 99 || first.ID == 0 || first.Name != "Subotica" {
		t.Errorf("CreatePurchasePoint = %+v, want new id and trimmed name", first)
	}
	second, err := db.CreatePurchasePoint(ctx, PurchasePoint{Name: "Caric"})
	if err != nil {
		t.Fatalf("CreatePurchasePoint second: %v", err)
	}

	list, _ = db.ListPurchasePoints(ctx)
	if len(list) != 2 || list[0] != first || list[1] != second {
		t.Fatalf("ListPurchasePoints = %+v, want [first, second] by id", list)
	}

	second.Name = "KOTRAZA"
	if _, err := db.UpdatePurchasePoint(ctx, second); err != nil {
		t.Fatalf("UpdatePurchasePoint: %v", err)
	}
	if list, _ = db.ListPurchasePoints(ctx); list[1].Name != "KOTRAZA" {
		t.Errorf("after update = %+v", list[1])
	}

	if err := db.DeletePurchasePoint(ctx, second.ID); err != nil {
		t.Fatalf("DeletePurchasePoint: %v", err)
	}
	// AUTOINCREMENT: a deleted Sifra is never handed out again.
	again, err := db.CreatePurchasePoint(ctx, PurchasePoint{Name: "Novo"})
	if err != nil || again.ID <= second.ID {
		t.Errorf("CreatePurchasePoint after delete = %+v, %v; want id > %d", again, err, second.ID)
	}
}

func TestPurchasePointErrors(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	tests := []struct {
		name string
		run  func() error
		want error
	}{
		{"empty name", func() error { _, err := db.CreatePurchasePoint(ctx, PurchasePoint{Name: "  "}); return err }, ErrPurchasePointName},
		{"update empty name", func() error { _, err := db.UpdatePurchasePoint(ctx, PurchasePoint{ID: 1}); return err }, ErrPurchasePointName},
		{"update missing", func() error { _, err := db.UpdatePurchasePoint(ctx, PurchasePoint{ID: 7, Name: "A"}); return err }, ErrNotFound},
		{"delete missing", func() error { return db.DeletePurchasePoint(ctx, 7) }, ErrNotFound},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.run(); !errors.Is(err, tt.want) {
				t.Errorf("err = %v, want %v", err, tt.want)
			}
		})
	}
}

func TestSeedPurchasePoints(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	if _, err := db.SeedPurchasePoints(ctx, []PurchasePoint{{Name: "A"}, {Name: ""}}); !errors.Is(err, ErrPurchasePointName) {
		t.Fatalf("seed with bad row: err = %v, want ErrPurchasePointName", err)
	}
	if list, _ := db.ListPurchasePoints(ctx); len(list) != 0 {
		t.Fatalf("after failed seed: %d rows, want 0", len(list))
	}
	if seeded, err := db.SeedPurchasePoints(ctx, []PurchasePoint{{Name: "A"}, {Name: "B"}}); err != nil || !seeded {
		t.Fatalf("SeedPurchasePoints = %v, %v; want true, nil", seeded, err)
	}
	if seeded, err := db.SeedPurchasePoints(ctx, []PurchasePoint{{Name: "C"}}); err != nil || seeded {
		t.Errorf("second SeedPurchasePoints = %v, %v; want false, nil", seeded, err)
	}
	if list, _ := db.ListPurchasePoints(ctx); len(list) != 2 || list[0].Name != "A" {
		t.Errorf("after seed = %+v, want A, B", list)
	}
}

func TestDeletePurchasePointUsedAsCollectionPoint(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)
	p, err := db.CreatePurchasePoint(ctx, PurchasePoint{Name: "Subotica"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.CreateSupplier(ctx, Supplier{Code: "1", Name: "A", CollectionPoint: int(p.ID)}); err != nil {
		t.Fatal(err)
	}

	err = db.DeletePurchasePoint(ctx, p.ID)
	if !errors.Is(err, ErrPurchasePointIsCollectionPoint) || !errors.Is(err, ErrInUse) {
		t.Fatalf("DeletePurchasePoint err = %v, want ErrPurchasePointIsCollectionPoint (an ErrInUse)", err)
	}
	if list, _ := db.ListPurchasePoints(ctx); len(list) != 1 {
		t.Fatalf("refused delete removed the point: %+v", list)
	}

	// Once no supplier has it, it can be deleted.
	if _, err := db.UpdateSupplier(ctx, "1", Supplier{Code: "1", Name: "A"}); err != nil {
		t.Fatal(err)
	}
	if err := db.DeletePurchasePoint(ctx, p.ID); err != nil {
		t.Fatalf("DeletePurchasePoint: %v", err)
	}
	if err := db.DeletePurchasePoint(ctx, p.ID); !errors.Is(err, ErrNotFound) {
		t.Errorf("second DeletePurchasePoint err = %v, want ErrNotFound", err)
	}
}
