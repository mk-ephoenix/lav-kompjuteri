package database

import (
	"context"
	"errors"
	"testing"
)

func TestFruitCRUD(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	crate, err := db.CreatePackaging(ctx, Packaging{Name: "Gajba 6/1", Weight: 500})
	if err != nil {
		t.Fatal(err)
	}

	raspberry, err := db.CreateFruit(ctx, Fruit{ID: 99, Name: " Sveza malina ", Price: 277.781,
		PackagingID: crate.ID, PackagingName: "ignored", VATRate: 20})
	if err != nil {
		t.Fatalf("CreateFruit: %v", err)
	}
	want := Fruit{ID: raspberry.ID, Name: "Sveza malina", Price: 277.78, PackagingID: crate.ID,
		PackagingName: "Gajba 6/1", PackagingWeight: 500, VATRate: DefaultFruitVATRate}
	if raspberry.ID == 99 || raspberry.ID == 0 || raspberry != want {
		t.Errorf("CreateFruit = %+v, want %+v (new id, trimmed, rounded, joined packaging, default VAT)", raspberry, want)
	}
	berry, err := db.CreateFruit(ctx, Fruit{Name: "Brkati", Price: 5, FrozenGoods: true})
	if err != nil {
		t.Fatalf("CreateFruit without packaging: %v", err)
	}
	if berry.PackagingID != 0 || berry.PackagingName != "" || berry.PackagingWeight != 0 || !berry.FrozenGoods {
		t.Errorf("CreateFruit without packaging = %+v", berry)
	}
	var stored any
	if err := db.sql.QueryRowContext(ctx, "SELECT packaging_id FROM fruits WHERE id = ?", berry.ID).Scan(&stored); err != nil || stored != nil {
		t.Errorf("packaging_id without packaging = %v, %v; want NULL", stored, err)
	}

	// Ordered by id, not by name.
	list, err := db.ListFruits(ctx)
	if err != nil || len(list) != 2 || list[0] != raspberry || list[1] != berry {
		t.Fatalf("ListFruits = %+v, %v; want [raspberry, berry] by id", list, err)
	}

	// Update keeps the stored VAT rate and can clear the packaging.
	if _, err := db.sql.ExecContext(ctx, "UPDATE fruits SET vat_rate = 20 WHERE id = ?", raspberry.ID); err != nil {
		t.Fatal(err)
	}
	raspberry.Name, raspberry.PackagingID, raspberry.VATRate = "Malina", 0, 0
	updated, err := db.UpdateFruit(ctx, raspberry)
	if err != nil {
		t.Fatalf("UpdateFruit: %v", err)
	}
	if updated.Name != "Malina" || updated.PackagingID != 0 || updated.PackagingName != "" || updated.VATRate != 20 {
		t.Errorf("UpdateFruit = %+v, want name changed, no packaging, VAT 20 kept", updated)
	}

	if _, err := db.UpdateFruit(ctx, Fruit{ID: 999, Name: "X"}); !errors.Is(err, ErrNotFound) {
		t.Errorf("UpdateFruit missing: err = %v, want ErrNotFound", err)
	}
	if err := db.DeleteFruit(ctx, berry.ID); err != nil {
		t.Fatalf("DeleteFruit: %v", err)
	}
	if err := db.DeleteFruit(ctx, berry.ID); !errors.Is(err, ErrNotFound) {
		t.Errorf("DeleteFruit twice: err = %v, want ErrNotFound", err)
	}
}

func TestFruitValidation(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)

	tests := []struct {
		name string
		f    Fruit
		want error
	}{
		{"empty name", Fruit{Name: "  ", Price: -1}, ErrFruitName},
		{"negative price", Fruit{Name: "A", Price: -1, PackagingID: 99}, ErrFruitPrice},
		{"unknown packaging", Fruit{Name: "A", PackagingID: 99}, ErrFruitPackaging},
		{"negative packaging id", Fruit{Name: "A", PackagingID: -1}, ErrFruitPackaging},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := db.CreateFruit(ctx, tt.f); !errors.Is(err, tt.want) {
				t.Errorf("CreateFruit: err = %v, want %v", err, tt.want)
			}
		})
	}
	// Validation comes before the not-found check on update.
	if _, err := db.UpdateFruit(ctx, Fruit{ID: 5, Name: ""}); !errors.Is(err, ErrFruitName) {
		t.Errorf("UpdateFruit: err = %v, want ErrFruitName", err)
	}
}

func TestFruitAndPackagingInUse(t *testing.T) {
	ctx := context.Background()
	f := newReceiptFixture(t)
	db := f.db

	// A fruit used by a receipt note item can't be deleted.
	note, err := db.CreateReceiptNote(ctx, f.note("1", "2021-06-14"))
	if err != nil {
		t.Fatal(err)
	}
	if _, err := db.CreateReceiptNoteItem(ctx, ReceiptNoteItem{ReceiptNoteID: note.ID, FruitID: f.raspberry.ID, PackagingID: f.crate.ID}); err != nil {
		t.Fatal(err)
	}
	if err := db.DeleteFruit(ctx, f.raspberry.ID); !errors.Is(err, ErrInUse) {
		t.Errorf("DeleteFruit used by an item: err = %v, want ErrInUse", err)
	}

	// Packaging that is a fruit's default can't be deleted, even if no item uses it.
	f.cherry.PackagingID = f.box.ID
	if _, err := db.UpdateFruit(ctx, f.cherry); err != nil {
		t.Fatal(err)
	}
	if err := db.DeletePackaging(ctx, f.box.ID); !errors.Is(err, ErrPackagingHasFruits) || !errors.Is(err, ErrInUse) {
		t.Errorf("DeletePackaging of a fruit: err = %v, want ErrPackagingHasFruits", err)
	}
	// Packaging used only by items keeps the plain ErrInUse.
	if err := db.DeletePackaging(ctx, f.crate.ID); !errors.Is(err, ErrInUse) || errors.Is(err, ErrPackagingHasFruits) {
		t.Errorf("DeletePackaging used by an item: err = %v, want ErrInUse only", err)
	}
	// Once the fruit lets go of it, it can be deleted.
	f.cherry.PackagingID = 0
	if _, err := db.UpdateFruit(ctx, f.cherry); err != nil {
		t.Fatal(err)
	}
	if err := db.DeletePackaging(ctx, f.box.ID); err != nil {
		t.Errorf("DeletePackaging after clearing the fruit: %v", err)
	}
}
