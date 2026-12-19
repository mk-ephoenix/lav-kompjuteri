package backend

import (
	"errors"
	"fmt"
	"log"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// purchasePointError turns a database error into the Serbian message the
// purchase point screen shows; others are logged and shown as the generic text.
func purchasePointError(err error, id int64, failed string) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, database.ErrNotFound):
		return fmt.Errorf("Otkupno mesto sa šifrom %d ne postoji.", id)
	case errors.Is(err, database.ErrPurchasePointIsCollectionPoint):
		return errors.New("Otkupno mesto je sabirno mesto dobavljača i ne može se obrisati.")
	case errors.Is(err, database.ErrInUse):
		return errors.New("Otkupno mesto ima prijemne listove ili knjiženja u KEP-u i ne može se obrisati.")
	case errors.Is(err, database.ErrPurchasePointName):
		return errors.New("Unesite naziv otkupnog mesta.")
	}
	log.Printf("purchase points: %v", err)
	return errors.New(failed)
}

// ListPurchasePoints returns all purchase points ordered by Sifra (id).
func (a *App) ListPurchasePoints() ([]database.PurchasePoint, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListPurchasePoints(ctx)
}

// CreatePurchasePoint adds a purchase point (p.ID is ignored) and returns it with its id.
func (a *App) CreatePurchasePoint(p database.PurchasePoint) (database.PurchasePoint, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.PurchasePoint{}, purchasePointError(err, p.ID, saveFailed)
	}
	saved, err := db.CreatePurchasePoint(ctx, p)
	return saved, purchasePointError(err, p.ID, saveFailed)
}

// UpdatePurchasePoint replaces the purchase point with p.ID.
func (a *App) UpdatePurchasePoint(p database.PurchasePoint) (database.PurchasePoint, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.PurchasePoint{}, purchasePointError(err, p.ID, saveFailed)
	}
	saved, err := db.UpdatePurchasePoint(ctx, p)
	return saved, purchasePointError(err, p.ID, saveFailed)
}

// DeletePurchasePoint removes the purchase point with id.
func (a *App) DeletePurchasePoint(id int64) error {
	db, ctx, err := a.database()
	if err != nil {
		return purchasePointError(err, id, deleteFailed)
	}
	return purchasePointError(db.DeletePurchasePoint(ctx, id), id, deleteFailed)
}
