package backend

import (
	"errors"
	"fmt"
	"log"
	"strings"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// supplierError turns a database error into the Serbian message the
// suppliers screen shows. Errors the user can't fix (disk, locks, shutdown)
// are logged in English and shown as the generic failed text.
func supplierError(err error, s database.Supplier, code, failed string) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, database.ErrDuplicateCode):
		return fmt.Errorf("Dobavljač sa šifrom %s već postoji.", strings.TrimSpace(s.Code))
	case errors.Is(err, database.ErrNotFound):
		return fmt.Errorf("Dobavljač sa šifrom %s ne postoji.", code)
	case errors.Is(err, database.ErrInUse):
		return errors.New("Dobavljač ima prijemne listove ili isplate i ne može se obrisati.")
	case errors.Is(err, database.ErrCodeEmpty):
		return errors.New("Unesite šifru dobavljača.")
	case errors.Is(err, database.ErrCodeNotDigits):
		return errors.New("Šifra sme da sadrži samo cifre.")
	case errors.Is(err, database.ErrNameEmpty):
		return errors.New("Unesite ime dobavljača.")
	}
	log.Printf("suppliers: %v", err)
	return errors.New(failed)
}

// Generic texts, the same ones the suppliers screen uses as fallbacks.
const (
	saveFailed   = "Čuvanje nije uspelo."
	deleteFailed = "Brisanje nije uspelo."
)

// ListSuppliers returns all suppliers, newest first.
func (a *App) ListSuppliers() ([]database.Supplier, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListSuppliers(ctx)
}

// CreateSupplier adds a supplier and returns it as stored (fields trimmed).
// The promise rejects with a Serbian message if the code is taken or a
// required field is missing.
func (a *App) CreateSupplier(s database.Supplier) (database.Supplier, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Supplier{}, supplierError(err, s, s.Code, saveFailed)
	}
	saved, err := db.CreateSupplier(ctx, s)
	return saved, supplierError(err, s, s.Code, saveFailed)
}

// UpdateSupplier replaces the supplier that has code; s.Code may differ
// (the code can be changed).
func (a *App) UpdateSupplier(code string, s database.Supplier) (database.Supplier, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Supplier{}, supplierError(err, s, code, saveFailed)
	}
	saved, err := db.UpdateSupplier(ctx, code, s)
	return saved, supplierError(err, s, code, saveFailed)
}

// DeleteSupplier removes the supplier with code.
func (a *App) DeleteSupplier(code string) error {
	db, ctx, err := a.database()
	if err != nil {
		return supplierError(err, database.Supplier{}, code, deleteFailed)
	}
	return supplierError(db.DeleteSupplier(ctx, code), database.Supplier{}, code, deleteFailed)
}
