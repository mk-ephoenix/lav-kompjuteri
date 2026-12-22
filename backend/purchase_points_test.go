package backend

import (
	"context"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

func TestPurchasePointBindings(t *testing.T) {
	a := newTestApp(t, nil)

	p, err := a.CreatePurchasePoint(database.PurchasePoint{Name: "Subotica"})
	if err != nil {
		t.Fatalf("CreatePurchasePoint: %v", err)
	}
	p.Name = "Caric"
	if _, err := a.UpdatePurchasePoint(p); err != nil {
		t.Fatalf("UpdatePurchasePoint: %v", err)
	}
	list, err := a.ListPurchasePoints()
	if err != nil || len(list) != 1 || list[0].Name != "Caric" {
		t.Fatalf("ListPurchasePoints = %+v, %v", list, err)
	}
	if err := a.DeletePurchasePoint(p.ID); err != nil {
		t.Fatalf("DeletePurchasePoint: %v", err)
	}
}

// The purchase point screen shows these messages as they are.
func TestPurchasePointErrorMessages(t *testing.T) {
	a := newTestApp(t, nil)

	tests := []struct {
		name string
		run  func() error
		want string
	}{
		{"empty name", func() error { _, err := a.CreatePurchasePoint(database.PurchasePoint{Name: " "}); return err }, "Unesite naziv otkupnog mesta."},
		{"missing on update", func() error { _, err := a.UpdatePurchasePoint(database.PurchasePoint{ID: 7, Name: "A"}); return err }, "Otkupno mesto sa šifrom 7 ne postoji."},
		{"missing on delete", func() error { return a.DeletePurchasePoint(7) }, "Otkupno mesto sa šifrom 7 ne postoji."},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.run(); err == nil || err.Error() != tt.want {
				t.Errorf("err = %v, want %q", err, tt.want)
			}
		})
	}

	used, err := a.CreatePurchasePoint(database.PurchasePoint{Name: "Subotica"})
	if err != nil {
		t.Fatal(err)
	}
	if _, err := a.CreateSupplier(database.Supplier{Code: "1", Name: "A", CollectionPoint: int(used.ID)}); err != nil {
		t.Fatal(err)
	}
	want := "Otkupno mesto je sabirno mesto dobavljača i ne može se obrisati."
	if err := a.DeletePurchasePoint(used.ID); err == nil || err.Error() != want {
		t.Errorf("DeletePurchasePoint of a collection point: err = %v, want %q", err, want)
	}

	broken := newTestApp(t, context.DeadlineExceeded)
	if _, err := broken.CreatePurchasePoint(database.PurchasePoint{Name: "A"}); err == nil || err.Error() != saveFailed {
		t.Errorf("CreatePurchasePoint without database: err = %v, want %q", err, saveFailed)
	}
}
