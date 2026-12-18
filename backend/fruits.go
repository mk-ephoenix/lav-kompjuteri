package backend

import (
	"errors"
	"fmt"
	"log"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// fruitError turns a database error into the Serbian message the Voće
// screen shows; others are logged and shown as the generic text.
func fruitError(err error, f database.Fruit, failed string) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, database.ErrNotFound):
		return fmt.Errorf("Voće sa ID %d ne postoji.", f.ID)
	case errors.Is(err, database.ErrInUse):
		return errors.New("Voće se koristi na prijemnim listovima ili paletama i ne može se obrisati.")
	case errors.Is(err, database.ErrFruitName):
		return errors.New("Unesite naziv voća.")
	case errors.Is(err, database.ErrFruitPrice):
		return errors.New("Cena mora biti broj veći ili jednak nuli.")
	case errors.Is(err, database.ErrFruitPackaging):
		return fmt.Errorf("Ambalaža sa ID %d ne postoji.", f.PackagingID)
	}
	log.Printf("fruits: %v", err)
	return errors.New(failed)
}

// ListFruits returns all fruits (vrste voća) ordered by ID, with the name
// and weight of their default packaging.
func (a *App) ListFruits() ([]database.Fruit, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListFruits(ctx)
}

// CreateFruit adds a fruit (f.ID and f.VATRate are ignored) and returns it as
// stored, with its ID and packaging name.
func (a *App) CreateFruit(f database.Fruit) (database.Fruit, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Fruit{}, fruitError(err, f, saveFailed)
	}
	saved, err := db.CreateFruit(ctx, f)
	return saved, fruitError(err, f, saveFailed)
}

// UpdateFruit replaces the fruit with f.ID; its VAT rate is kept.
func (a *App) UpdateFruit(f database.Fruit) (database.Fruit, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Fruit{}, fruitError(err, f, saveFailed)
	}
	saved, err := db.UpdateFruit(ctx, f)
	return saved, fruitError(err, f, saveFailed)
}

// DeleteFruit removes the fruit with id.
func (a *App) DeleteFruit(id int64) error {
	f := database.Fruit{ID: id}
	db, ctx, err := a.database()
	if err != nil {
		return fruitError(err, f, deleteFailed)
	}
	return fruitError(db.DeleteFruit(ctx, id), f, deleteFailed)
}
