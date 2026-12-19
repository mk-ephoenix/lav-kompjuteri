package backend

import (
	"errors"
	"fmt"
	"log"
	"strings"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// Verbs for "Paletni list je na zamrzavanju <broj> i ne može se <verb>.".
const (
	palletChange = "menjati"
	palletDelete = "obrisati"
)

// palletError turns a database error into the Serbian message the
// Formiranje paleta screen shows. p is the user's input (number, fruit),
// verb what a frozen pallet can't be (palletChange, palletDelete). Other
// errors are logged and shown as failed; with failed == "" (reads) they are
// returned unchanged, like the List* bindings do.
func palletError(err error, p database.Pallet, verb, failed string) error {
	var (
		frozen *database.PalletFrozenError
		onOne  *database.ItemOnPalletError
	)
	switch {
	case err == nil:
		return nil
	case errors.Is(err, database.ErrPalletNotFound):
		return errors.New("Paletni list ne postoji.")
	case errors.Is(err, database.ErrPalletItemNotFound):
		return errors.New("Stavka ne postoji.")
	case errors.Is(err, database.ErrPalletItemNotOnPallet):
		return errors.New("Stavka nije na paletnom listu.")
	case errors.As(err, &frozen):
		return fmt.Errorf("Paletni list je na zamrzavanju %d i ne može se %s.", frozen.FreezingNumber, verb)
	case errors.Is(err, database.ErrPalletItemFruit):
		return errors.New("Stavka nije od voća ovog paletnog lista.")
	case errors.As(err, &onOne):
		return fmt.Errorf("Stavka je već na paletnom listu %s.", onOne.PalletNumber)
	case errors.Is(err, database.ErrPalletFruit):
		return errors.New("Izaberite vrstu voća.")
	case errors.Is(err, database.ErrPalletUnknownFruit):
		return fmt.Errorf("Voće sa ID %d ne postoji.", p.FruitID)
	case errors.Is(err, database.ErrPalletNumberEmpty):
		return errors.New("Unesite broj paletnog lista.")
	case errors.Is(err, database.ErrPalletNumberLength):
		return fmt.Errorf("Broj paletnog lista može imati najviše %d znakova.", database.MaxPalletNumber)
	case errors.Is(err, database.ErrPalletNumberTaken):
		return fmt.Errorf("Paletni list sa brojem %s već postoji.", strings.TrimSpace(p.Number))
	case errors.Is(err, database.ErrPalletDate):
		return errors.New("Unesite ispravan datum.")
	case errors.Is(err, database.ErrPalletWeight):
		return errors.New("Težina palete mora biti broj veći ili jednak nuli.")
	case errors.Is(err, database.ErrPalletFruitHasItems):
		return errors.New("Paletni list ima stavke, pa se vrsta voća ne može promeniti.")
	case errors.Is(err, database.ErrPalletPrefix):
		return errors.New("Unesite početni tekst broja paletnog lista.")
	}
	if failed == "" {
		return err
	}
	log.Printf("pallets: %v", err)
	return errors.New(failed)
}

// ListPallets returns all pallet sheets with their computed masses, newest
// first (date, then id, descending).
func (a *App) ListPallets() ([]database.Pallet, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListPallets(ctx)
}

// NextPalletNumber suggests "Broj paletnog lista" for prefix, e.g. "SJ4"
// when "SJ3" is the highest "SJ" number, "SJ1" if there is none.
func (a *App) NextPalletNumber(prefix string) (string, error) {
	db, ctx, err := a.database()
	if err != nil {
		return "", err
	}
	n, err := db.NextPalletNumber(ctx, prefix)
	return n, palletError(err, database.Pallet{}, "", "")
}

// CreatePallet adds a pallet sheet (number, date, fruit, pallet weight; the
// rest is ignored) and returns it as stored, empty.
func (a *App) CreatePallet(p database.Pallet) (database.Pallet, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Pallet{}, palletError(err, p, palletChange, saveFailed)
	}
	saved, err := db.CreatePallet(ctx, p)
	return saved, palletError(err, p, palletChange, saveFailed)
}

// UpdatePallet replaces the number, date, fruit and pallet weight of the
// pallet sheet with p.ID; refused while it is on a freezing.
func (a *App) UpdatePallet(p database.Pallet) (database.Pallet, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Pallet{}, palletError(err, p, palletChange, saveFailed)
	}
	saved, err := db.UpdatePallet(ctx, p)
	return saved, palletError(err, p, palletChange, saveFailed)
}

// DeletePallet removes the pallet sheet with id; its items become free
// again. Refused while it is on a freezing.
func (a *App) DeletePallet(id int64) error {
	db, ctx, err := a.database()
	if err != nil {
		return palletError(err, database.Pallet{}, palletDelete, deleteFailed)
	}
	return palletError(db.DeletePallet(ctx, id), database.Pallet{}, palletDelete, deleteFailed)
}

// ListPalletItems returns the items of the pallet sheet palletID in the
// order they were added.
func (a *App) ListPalletItems(palletID int64) ([]database.PalletItem, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	list, err := db.ListPalletItems(ctx, palletID)
	return list, palletError(err, database.Pallet{}, "", "")
}

// ListFreeReceiptNotes returns the receipt notes that still have an item of
// the fruit fruitID on no pallet, newest first.
func (a *App) ListFreeReceiptNotes(fruitID int64) ([]database.FreeReceiptNote, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListFreeReceiptNotes(ctx, fruitID)
}

// ListFreeReceiptNoteItems returns the items of the receipt note noteID of
// the fruit fruitID that are on no pallet, by id.
func (a *App) ListFreeReceiptNoteItems(noteID, fruitID int64) ([]database.FreeReceiptNoteItem, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListFreeReceiptNoteItems(ctx, noteID, fruitID)
}

// AddPalletItem puts the receipt note item receiptNoteItemID on the pallet
// sheet palletID ("Dodaj") and returns it.
func (a *App) AddPalletItem(palletID, receiptNoteItemID int64) (database.PalletItem, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.PalletItem{}, palletError(err, database.Pallet{}, palletChange, saveFailed)
	}
	it, err := db.AddPalletItem(ctx, palletID, receiptNoteItemID)
	return it, palletError(err, database.Pallet{}, palletChange, saveFailed)
}

// RemovePalletItem takes the pallet item palletItemID (PalletItem.id) off
// its pallet sheet ("Skini").
func (a *App) RemovePalletItem(palletItemID int64) error {
	db, ctx, err := a.database()
	if err != nil {
		return palletError(err, database.Pallet{}, palletChange, saveFailed)
	}
	return palletError(db.RemovePalletItem(ctx, palletItemID), database.Pallet{}, palletChange, saveFailed)
}
