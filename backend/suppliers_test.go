package backend

import (
	"context"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

func TestSupplierBindings(t *testing.T) {
	a := newTestApp(t, nil)

	if _, err := a.CreateSupplier(database.Supplier{Code: "1", Name: "PETROVIC"}); err != nil {
		t.Fatalf("CreateSupplier: %v", err)
	}
	if _, err := a.UpdateSupplier("1", database.Supplier{Code: "2", Name: "PETROVIC PETAR"}); err != nil {
		t.Fatalf("UpdateSupplier: %v", err)
	}
	list, err := a.ListSuppliers()
	if err != nil || len(list) != 1 || list[0].Code != "2" {
		t.Fatalf("ListSuppliers = %+v, %v", list, err)
	}
	if err := a.DeleteSupplier("2"); err != nil {
		t.Fatalf("DeleteSupplier: %v", err)
	}
}

// The suppliers screen shows these messages as they are, so they must be the
// Serbian texts it used with the in-memory mock.
func TestSupplierErrorMessages(t *testing.T) {
	a := newTestApp(t, nil)
	if _, err := a.CreateSupplier(database.Supplier{Code: "1", Name: "A"}); err != nil {
		t.Fatal(err)
	}

	tests := []struct {
		name string
		run  func() error
		want string
	}{
		{"duplicate", func() error { _, err := a.CreateSupplier(database.Supplier{Code: " 1 ", Name: "B"}); return err }, "Dobavljač sa šifrom 1 već postoji."},
		{"missing on update", func() error { _, err := a.UpdateSupplier("7", database.Supplier{Code: "7", Name: "B"}); return err }, "Dobavljač sa šifrom 7 ne postoji."},
		{"missing on delete", func() error { return a.DeleteSupplier("7") }, "Dobavljač sa šifrom 7 ne postoji."},
		{"empty code", func() error { _, err := a.CreateSupplier(database.Supplier{Name: "B"}); return err }, "Unesite šifru dobavljača."},
		{"letters in code", func() error { _, err := a.CreateSupplier(database.Supplier{Code: "12a", Name: "B"}); return err }, "Šifra sme da sadrži samo cifre."},
		{"empty name", func() error { _, err := a.CreateSupplier(database.Supplier{Code: "5"}); return err }, "Unesite ime dobavljača."},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			err := tt.run()
			if err == nil || err.Error() != tt.want {
				t.Errorf("err = %v, want %q", err, tt.want)
			}
		})
	}
}

func TestSupplierBindingsFailWhenDatabaseUnavailable(t *testing.T) {
	a := newTestApp(t, context.DeadlineExceeded)
	if _, err := a.ListSuppliers(); err == nil {
		t.Error("ListSuppliers: want error when database failed to open")
	}
	// Errors the user can't fix are shown as the screen's generic Serbian texts.
	if _, err := a.CreateSupplier(database.Supplier{Code: "1", Name: "A"}); err == nil || err.Error() != saveFailed {
		t.Errorf("CreateSupplier err = %v, want %q", err, saveFailed)
	}
	if err := a.DeleteSupplier("1"); err == nil || err.Error() != deleteFailed {
		t.Errorf("DeleteSupplier err = %v, want %q", err, deleteFailed)
	}
}
