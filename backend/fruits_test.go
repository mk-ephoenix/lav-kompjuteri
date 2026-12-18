package backend

import (
	"context"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

func TestFruitBindings(t *testing.T) {
	a := newTestApp(t, nil)

	crate, err := a.CreatePackaging(database.Packaging{Name: "Gajba 6/1", Weight: 500})
	if err != nil {
		t.Fatal(err)
	}
	f, err := a.CreateFruit(database.Fruit{Name: "Sveza malina Vilamet", Price: 277.78, PackagingID: crate.ID})
	if err != nil {
		t.Fatalf("CreateFruit: %v", err)
	}
	if f.PackagingName != "Gajba 6/1" || f.VATRate != database.DefaultFruitVATRate {
		t.Errorf("CreateFruit = %+v, want packaging name and default VAT", f)
	}
	f.FrozenGoods = true
	if _, err := a.UpdateFruit(f); err != nil {
		t.Fatalf("UpdateFruit: %v", err)
	}
	list, err := a.ListFruits()
	if err != nil || len(list) != 1 || !list[0].FrozenGoods {
		t.Fatalf("ListFruits = %+v, %v", list, err)
	}
	if err := a.DeletePackaging(crate.ID); err == nil || err.Error() != "Ambalaža je zadata voću i ne može se obrisati." {
		t.Errorf("DeletePackaging of a fruit: err = %v", err)
	}
	if err := a.DeleteFruit(f.ID); err != nil {
		t.Fatalf("DeleteFruit: %v", err)
	}
	if err := a.DeletePackaging(crate.ID); err != nil {
		t.Errorf("DeletePackaging after the fruit is gone: %v", err)
	}
}

// The Voće screen shows these messages as they are.
func TestFruitErrorMessages(t *testing.T) {
	a := newTestApp(t, nil)

	tests := []struct {
		name string
		run  func() error
		want string
	}{
		{"empty name", func() error { _, err := a.CreateFruit(database.Fruit{Name: " ", Price: -1}); return err }, "Unesite naziv voća."},
		{"negative price", func() error {
			_, err := a.CreateFruit(database.Fruit{Name: "A", Price: -5, PackagingID: 3})
			return err
		}, "Cena mora biti broj veći ili jednak nuli."},
		{"unknown packaging", func() error { _, err := a.CreateFruit(database.Fruit{Name: "A", PackagingID: 3}); return err }, "Ambalaža sa ID 3 ne postoji."},
		{"missing on update", func() error { _, err := a.UpdateFruit(database.Fruit{ID: 7, Name: "A"}); return err }, "Voće sa ID 7 ne postoji."},
		{"missing on delete", func() error { return a.DeleteFruit(7) }, "Voće sa ID 7 ne postoji."},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.run(); err == nil || err.Error() != tt.want {
				t.Errorf("err = %v, want %q", err, tt.want)
			}
		})
	}

	broken := newTestApp(t, context.DeadlineExceeded)
	if _, err := broken.CreateFruit(database.Fruit{Name: "A"}); err == nil || err.Error() != saveFailed {
		t.Errorf("CreateFruit without database: err = %v, want %q", err, saveFailed)
	}
	if err := broken.DeleteFruit(1); err == nil || err.Error() != deleteFailed {
		t.Errorf("DeleteFruit without database: err = %v, want %q", err, deleteFailed)
	}
}
