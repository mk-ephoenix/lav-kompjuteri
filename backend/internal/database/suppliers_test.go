package database

import (
	"context"
	"errors"
	"strconv"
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
	for _, name := range []string{"Subotica", "Caric", "KOTRAZA"} {
		if _, err := db.CreatePurchasePoint(ctx, PurchasePoint{Name: name}); err != nil {
			t.Fatal(err)
		}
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

func TestSupplierFieldChecks(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)
	point, err := db.CreatePurchasePoint(ctx, PurchasePoint{Name: "Subotica"})
	if err != nil {
		t.Fatal(err)
	}

	tests := []struct {
		name string
		s    Supplier
		want error // nil = saved
	}{
		{"all optional empty", Supplier{Name: "A"}, nil},
		{"JMBG 13 digits", Supplier{Name: "A", RegistrationNumber: " 0101970771018 "}, nil},
		{"company number 8 digits", Supplier{Name: "A", RegistrationNumber: "17123456"}, nil},
		{"registration 12 digits", Supplier{Name: "A", RegistrationNumber: "010197077101"}, ErrRegistrationNumber},
		{"registration 9 digits", Supplier{Name: "A", RegistrationNumber: "171234567"}, ErrRegistrationNumber},
		{"registration letters", Supplier{Name: "A", RegistrationNumber: "1712345a"}, ErrRegistrationNumber},
		{"PIB 9 digits", Supplier{Name: "A", TaxID: "100123456"}, nil},
		{"PIB 8 digits", Supplier{Name: "A", TaxID: "10012345"}, ErrTaxID},
		{"PIB with space", Supplier{Name: "A", TaxID: "100 123 456"}, ErrTaxID},
		{"BPG 12 digits", Supplier{Name: "A", FarmID: "718500001001"}, nil},
		{"BPG 13 digits", Supplier{Name: "A", FarmID: "7185000010012"}, ErrFarmID},
		{"collection point exists", Supplier{Name: "A", CollectionPoint: int(point.ID)}, nil},
		{"collection point unknown", Supplier{Name: "A", CollectionPoint: 99}, ErrUnknownCollectionPoint},
		{"collection point negative", Supplier{Name: "A", CollectionPoint: -1}, ErrUnknownCollectionPoint},
		// Order: name before Matični broj before PIB before BPG.
		{"name first", Supplier{RegistrationNumber: "1", TaxID: "1", FarmID: "1"}, ErrNameEmpty},
		{"registration before PIB", Supplier{Name: "A", RegistrationNumber: "1", TaxID: "1", FarmID: "1"}, ErrRegistrationNumber},
		{"PIB before BPG", Supplier{Name: "A", TaxID: "1", FarmID: "1"}, ErrTaxID},
		{"BPG before collection point", Supplier{Name: "A", FarmID: "1", CollectionPoint: 99}, ErrFarmID},
	}
	for i, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			s := tt.s
			s.Code = strconv.Itoa(100 + i)
			_, err := db.CreateSupplier(ctx, s)
			if tt.want == nil {
				if err != nil {
					t.Fatalf("CreateSupplier: %v", err)
				}
			} else if !errors.Is(err, tt.want) || !errors.Is(err, ErrInvalidSupplier) || errors.Is(err, ErrNotFound) {
				t.Fatalf("CreateSupplier err = %v, want %v (an ErrInvalidSupplier)", err, tt.want)
			}

			// UpdateSupplier checks the same, on a stored supplier.
			code := strconv.Itoa(200 + i)
			if _, err := db.CreateSupplier(ctx, Supplier{Code: code, Name: "B"}); err != nil {
				t.Fatal(err)
			}
			s.Code = code
			_, err = db.UpdateSupplier(ctx, code, s)
			if (tt.want == nil && err != nil) || (tt.want != nil && !errors.Is(err, tt.want)) {
				t.Errorf("UpdateSupplier err = %v, want %v", err, tt.want)
			}
		})
	}
}

func TestImportSuppliers(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)
	if _, err := db.CreatePurchasePoint(ctx, PurchasePoint{Name: "Subotica"}); err != nil {
		t.Fatal(err)
	}
	if _, err := db.CreateSupplier(ctx, Supplier{Code: "1", Name: "STORED"}); err != nil {
		t.Fatal(err)
	}

	tests := []struct {
		name string
		rows []Supplier
		row  int
		want error
	}{
		{"bad field", []Supplier{{Code: "2", Name: "A"}, {Code: "3", Name: "B", TaxID: "12"}}, 2, ErrTaxID},
		{"code taken in the database", []Supplier{{Code: "2", Name: "A"}, {Code: "3", Name: "B"}, {Code: " 1 ", Name: "C"}}, 3, ErrDuplicateCode},
		{"code taken by an earlier row", []Supplier{{Code: "2", Name: "A"}, {Code: "2", Name: "B"}}, 2, ErrDuplicateCode},
		{"unknown collection point", []Supplier{{Code: "2", Name: "A", CollectionPoint: 7}}, 1, ErrUnknownCollectionPoint},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			n, err := db.ImportSuppliers(ctx, tt.rows)
			var ie *SupplierImportError
			if n != 0 || !errors.As(err, &ie) || ie.Row != tt.row || !errors.Is(err, tt.want) {
				t.Fatalf("ImportSuppliers = %d, %v; want row %d, %v", n, err, tt.row, tt.want)
			}
			if c, _ := db.CountSuppliers(ctx); c != 1 {
				t.Errorf("after a failed import %d suppliers, want 1 (nothing saved)", c)
			}
		})
	}

	n, err := db.ImportSuppliers(ctx, []Supplier{
		{Code: " 2 ", Name: " FIRST "},
		{Code: "3", Name: "LAST", CollectionPoint: 1, TaxID: "100123456"},
	})
	if err != nil || n != 2 {
		t.Fatalf("ImportSuppliers = %d, %v; want 2", n, err)
	}
	list, _ := db.ListSuppliers(ctx)
	if len(list) != 3 || list[0].Code != "3" || list[1].Code != "2" || list[1].Name != "FIRST" || list[0].CollectionPoint != 1 {
		t.Errorf("after import ListSuppliers = %+v; want 3, 2 (trimmed), 1", list)
	}
	if n, err := db.ImportSuppliers(ctx, nil); err != nil || n != 0 {
		t.Errorf("ImportSuppliers(nil) = %d, %v", n, err)
	}
}

// A supplier stored before the number checks (or from the old app) can still
// be edited; only values that change are checked.
func TestUpdateSupplierKeepsOldValues(t *testing.T) {
	ctx := context.Background()
	db := openTestDB(t)
	if _, err := db.sql.ExecContext(ctx,
		"INSERT INTO suppliers ("+supplierColumns+") VALUES ('5', 'STARI', '', '', '', '123', '', '', 'RS1', '77', 9)"); err != nil {
		t.Fatal(err)
	}
	old := Supplier{Code: "5", Name: "STARI", RegistrationNumber: "123", TaxID: "RS1", FarmID: "77", CollectionPoint: 9}

	edited := old
	edited.Phone = "064 1"
	if _, err := db.UpdateSupplier(ctx, "5", edited); err != nil {
		t.Fatalf("editing the phone: %v", err)
	}
	for name, change := range map[string]func(*Supplier){
		"registration number": func(s *Supplier) { s.RegistrationNumber = "1234" },
		"tax id":              func(s *Supplier) { s.TaxID = "RS2" },
		"farm id":             func(s *Supplier) { s.FarmID = "78" },
		"collection point":    func(s *Supplier) { s.CollectionPoint = 8 },
	} {
		s := edited
		change(&s)
		if _, err := db.UpdateSupplier(ctx, "5", s); !errors.Is(err, ErrInvalidSupplier) {
			t.Errorf("changed %s: err = %v, want ErrInvalidSupplier", name, err)
		}
	}
}
