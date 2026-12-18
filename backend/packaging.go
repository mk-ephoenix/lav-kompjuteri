package backend

import (
	"errors"
	"fmt"
	"log"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// packagingError turns a database error into the Serbian message the
// packaging screen shows; others are logged and shown as the generic text.
func packagingError(err error, id int64, failed string) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, database.ErrNotFound):
		return fmt.Errorf("Ambalaža sa ID %d ne postoji.", id)
	case errors.Is(err, database.ErrPackagingHasFruits):
		return errors.New("Ambalaža je zadata voću i ne može se obrisati.")
	case errors.Is(err, database.ErrInUse):
		return errors.New("Ambalaža se koristi na prijemnim listovima i ne može se obrisati.")
	case errors.Is(err, database.ErrPackagingName):
		return errors.New("Unesite naziv ambalaže.")
	case errors.Is(err, database.ErrPackagingWeight):
		return errors.New("Težina mora biti broj veći ili jednak nuli.")
	}
	log.Printf("packaging: %v", err)
	return errors.New(failed)
}

// ListPackaging returns all packaging ordered by ID.
func (a *App) ListPackaging() ([]database.Packaging, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListPackaging(ctx)
}

// CreatePackaging adds packaging (p.ID is ignored) and returns it with its ID.
func (a *App) CreatePackaging(p database.Packaging) (database.Packaging, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Packaging{}, packagingError(err, p.ID, saveFailed)
	}
	saved, err := db.CreatePackaging(ctx, p)
	return saved, packagingError(err, p.ID, saveFailed)
}

// UpdatePackaging replaces the packaging with p.ID.
func (a *App) UpdatePackaging(p database.Packaging) (database.Packaging, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Packaging{}, packagingError(err, p.ID, saveFailed)
	}
	saved, err := db.UpdatePackaging(ctx, p)
	return saved, packagingError(err, p.ID, saveFailed)
}

// DeletePackaging removes the packaging with id.
func (a *App) DeletePackaging(id int64) error {
	db, ctx, err := a.database()
	if err != nil {
		return packagingError(err, id, deleteFailed)
	}
	return packagingError(db.DeletePackaging(ctx, id), id, deleteFailed)
}
