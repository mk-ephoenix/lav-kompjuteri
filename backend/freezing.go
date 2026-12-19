package backend

import (
	"errors"
	"fmt"
	"log"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// freezingError turns a database error into the Serbian message the
// Zamrzavanje screen shows. number is the user's "Broj zamrzavanja". Other
// errors are logged and shown as failed; with failed == "" (reads) they are
// returned unchanged, like the List* bindings do.
func freezingError(err error, number int64, failed string) error {
	var frozen *database.PalletFrozenError
	switch {
	case err == nil:
		return nil
	case errors.Is(err, database.ErrPalletNotFound): // before ErrNotFound, which it wraps
		return errors.New("Paleta ne postoji.")
	case errors.Is(err, database.ErrNotFound):
		return errors.New("Zamrzavanje ne postoji.")
	case errors.As(err, &frozen):
		return fmt.Errorf("Paleta je već na zamrzavanju %d.", frozen.FreezingNumber)
	case errors.Is(err, database.ErrPalletNotOnFreezing):
		return errors.New("Paleta nije na ovom zamrzavanju.")
	case errors.Is(err, database.ErrFreezingTunnel):
		return errors.New("Unesite broj tunela.")
	case errors.Is(err, database.ErrFreezingTunnelLength):
		return fmt.Errorf("Broj tunela može imati najviše %d znakova.", database.MaxFreezingTunnel)
	case errors.Is(err, database.ErrFreezingNumber):
		return errors.New("Broj zamrzavanja mora biti ceo broj veći od nule.")
	case errors.Is(err, database.ErrFreezingNumberTaken):
		return fmt.Errorf("Zamrzavanje sa brojem %d već postoji.", number)
	case errors.Is(err, database.ErrFreezingOnDate):
		return errors.New("Unesite ispravan datum uključenja.")
	case errors.Is(err, database.ErrFreezingOffDate):
		return errors.New("Unesite ispravan datum isključenja.")
	case errors.Is(err, database.ErrFreezingDateOrder):
		return errors.New("Datum isključenja ne može biti pre datuma uključenja.")
	case errors.Is(err, database.ErrFreezingOnTime):
		return errors.New("Vreme uključenja mora biti u obliku hh:mm.")
	case errors.Is(err, database.ErrFreezingOffTime):
		return errors.New("Vreme isključenja mora biti u obliku hh:mm.")
	case errors.Is(err, database.ErrFreezingThawStart):
		return errors.New("Početak otapanja mora biti u obliku hh:mm.")
	case errors.Is(err, database.ErrFreezingThawEnd):
		return errors.New("Završetak otapanja mora biti u obliku hh:mm.")
	case errors.Is(err, database.ErrFreezingTemperature):
		return errors.New("Temperatura mora biti broj.")
	case errors.Is(err, database.ErrFreezingOnPerson):
		return fmt.Errorf("Ime i prezime (uključenje) može imati najviše %d znakova.", database.MaxFreezingPerson)
	case errors.Is(err, database.ErrFreezingOffPerson):
		return fmt.Errorf("Ime i prezime (isključenje) može imati najviše %d znakova.", database.MaxFreezingPerson)
	case errors.Is(err, database.ErrFreezingThawOnPerson):
		return fmt.Errorf("Uključio (otapanje) može imati najviše %d znakova.", database.MaxFreezingPerson)
	case errors.Is(err, database.ErrFreezingThawOffPerson):
		return fmt.Errorf("Isključio (otapanje) može imati najviše %d znakova.", database.MaxFreezingPerson)
	}
	if failed == "" {
		return err
	}
	log.Printf("freezings: %v", err)
	return errors.New(failed)
}

// ListFreezings returns all freezings, newest first (number descending).
func (a *App) ListFreezings() ([]database.Freezing, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListFreezings(ctx)
}

// NextFreezingNumber suggests "Broj zamrzavanja" for a new freezing: the
// highest number + 1, or 1.
func (a *App) NextFreezingNumber() (int64, error) {
	db, ctx, err := a.database()
	if err != nil {
		return 0, err
	}
	return db.NextFreezingNumber(ctx)
}

// CreateFreezing adds a freezing (f.ID is ignored) and returns it as stored.
func (a *App) CreateFreezing(f database.Freezing) (database.Freezing, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Freezing{}, freezingError(err, f.Number, saveFailed)
	}
	saved, err := db.CreateFreezing(ctx, f)
	return saved, freezingError(err, f.Number, saveFailed)
}

// UpdateFreezing replaces the freezing with f.ID.
func (a *App) UpdateFreezing(f database.Freezing) (database.Freezing, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Freezing{}, freezingError(err, f.Number, saveFailed)
	}
	saved, err := db.UpdateFreezing(ctx, f)
	return saved, freezingError(err, f.Number, saveFailed)
}

// DeleteFreezing removes the freezing with id; its pallets become formed
// pallets again.
func (a *App) DeleteFreezing(id int64) error {
	db, ctx, err := a.database()
	if err != nil {
		return freezingError(err, 0, deleteFailed)
	}
	return freezingError(db.DeleteFreezing(ctx, id), 0, deleteFailed)
}

// ListFormedPallets returns the pallets on no freezing ("Formirane palete"),
// by date, then id.
func (a *App) ListFormedPallets() ([]database.Pallet, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListFormedPallets(ctx)
}

// ListFreezingPallets returns the pallets on the freezing with freezingID,
// by id.
func (a *App) ListFreezingPallets(freezingID int64) ([]database.Pallet, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	list, err := db.ListFreezingPallets(ctx, freezingID)
	return list, freezingError(err, 0, "")
}

// AddFreezingPallet puts a formed pallet on the freezing ("Dodaj") and
// returns the pallet.
func (a *App) AddFreezingPallet(freezingID, palletID int64) (database.Pallet, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Pallet{}, freezingError(err, 0, saveFailed)
	}
	p, err := db.AddFreezingPallet(ctx, freezingID, palletID)
	return p, freezingError(err, 0, saveFailed)
}

// RemoveFreezingPallet takes a pallet off the freezing ("Skini") and returns
// the pallet.
func (a *App) RemoveFreezingPallet(freezingID, palletID int64) (database.Pallet, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Pallet{}, freezingError(err, 0, saveFailed)
	}
	p, err := db.RemoveFreezingPallet(ctx, freezingID, palletID)
	return p, freezingError(err, 0, saveFailed)
}
