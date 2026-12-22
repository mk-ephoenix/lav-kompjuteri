package backend

import (
	"errors"
	"fmt"
	"log"
	"strings"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// receiptNoteError turns a database error into the Serbian message the
// receipt note screen shows. number and supplierCode are the user's input.
// Other errors are logged and shown as failed; with failed == "" (reads)
// they are returned unchanged, like the List* bindings do.
func receiptNoteError(err error, number, supplierCode, failed string) error {
	var onPallet *database.ItemOnPalletError
	switch {
	case err == nil:
		return nil
	case errors.As(err, &onPallet):
		return fmt.Errorf("Prijemni list ima stavke na paletnom listu %s i ne može se obrisati.", onPallet.PalletNumber)
	case errors.Is(err, database.ErrNotFound):
		return errors.New("Prijemni list ne postoji.")
	case errors.Is(err, database.ErrNotePurchasePoint):
		return errors.New("Izaberite otkupno mesto.")
	case errors.Is(err, database.ErrNoteNumberEmpty):
		return errors.New("Unesite broj dokumenta.")
	case errors.Is(err, database.ErrDuplicateNoteNumber):
		return fmt.Errorf("Prijemni list sa brojem %s već postoji.", strings.TrimSpace(number))
	case errors.Is(err, database.ErrNoteDate):
		return errors.New("Unesite ispravan datum.")
	case errors.Is(err, database.ErrNoteSupplierEmpty):
		return errors.New("Izaberite dobavljača.")
	case errors.Is(err, database.ErrUnknownSupplier):
		return fmt.Errorf("Dobavljač sa šifrom %s ne postoji.", strings.TrimSpace(supplierCode))
	case errors.Is(err, database.ErrNotePaymentDays):
		return errors.New("Rok isplate mora biti ceo broj veći ili jednak nuli.")
	case errors.Is(err, database.ErrNotePaymentType):
		return errors.New("Izaberite tip isplate.")
	}
	if failed == "" {
		return err
	}
	log.Printf("receipt notes: %v", err)
	return errors.New(failed)
}

// receiptNoteItemError is receiptNoteError for the items of a receipt note.
func receiptNoteItemError(err error, failed string) error {
	var onPallet *database.ItemOnPalletError
	switch {
	case err == nil:
		return nil
	case errors.Is(err, database.ErrItemOnFrozenPallet) && errors.As(err, &onPallet):
		return fmt.Errorf("Stavka je na paletnom listu %s koji je na zamrzavanju i ne može se menjati.", onPallet.PalletNumber)
	case errors.Is(err, database.ErrItemFruitOnPallet) && errors.As(err, &onPallet):
		return fmt.Errorf("Stavka je na paletnom listu %s, pa se vrsta voća ne može promeniti.", onPallet.PalletNumber)
	case errors.As(err, &onPallet):
		return fmt.Errorf("Stavka je na paletnom listu %s i ne može se obrisati.", onPallet.PalletNumber)
	case errors.Is(err, database.ErrItemNoteMissing):
		return errors.New("Prijemni list ne postoji.")
	case errors.Is(err, database.ErrNotFound):
		return errors.New("Stavka ne postoji.")
	case errors.Is(err, database.ErrItemFruit):
		return errors.New("Izaberite vrstu voća.")
	case errors.Is(err, database.ErrItemPackaging):
		return errors.New("Izaberite ambalažu.")
	case errors.Is(err, database.ErrItemPackagingWeight):
		return errors.New("Tezina mora biti broj veći ili jednak nuli.")
	case errors.Is(err, database.ErrItemPrice):
		return errors.New("Cena mora biti broj veći ili jednak nuli.")
	case errors.Is(err, database.ErrItemGross):
		return errors.New("Bruto mora biti broj veći ili jednak nuli.")
	case errors.Is(err, database.ErrItemNet):
		return errors.New("Neto mora biti broj veći ili jednak nuli.")
	case errors.Is(err, database.ErrItemCount):
		return errors.New("Broj ambalaže mora biti ceo broj veći ili jednak nuli.")
	}
	log.Printf("receipt note items: %v", err)
	return errors.New(failed)
}

// ListReceiptNotes returns all receipt notes, newest first.
func (a *App) ListReceiptNotes() ([]database.ReceiptNote, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListReceiptNotes(ctx)
}

// ListReceiptNoteItems returns the items of the receipt note noteID, ordered by id.
func (a *App) ListReceiptNoteItems(noteID int64) ([]database.ReceiptNoteItem, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListReceiptNoteItems(ctx, noteID)
}

// NextReceiptNoteNumber suggests "Broj dokumenta" for a new receipt note,
// e.g. "9537" (without "/<purchase point>", which the user types).
func (a *App) NextReceiptNoteNumber() (string, error) {
	db, ctx, err := a.database()
	if err != nil {
		return "", err
	}
	return db.NextReceiptNoteNumber(ctx)
}

// CreateReceiptNote adds a receipt note (n.ID is ignored) and returns it as
// stored, with purchasePointName and supplierName.
func (a *App) CreateReceiptNote(n database.ReceiptNote) (database.ReceiptNote, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.ReceiptNote{}, receiptNoteError(err, n.Number, n.SupplierCode, saveFailed)
	}
	saved, err := db.CreateReceiptNote(ctx, n)
	return saved, receiptNoteError(err, n.Number, n.SupplierCode, saveFailed)
}

// UpdateReceiptNote replaces the receipt note with n.ID.
func (a *App) UpdateReceiptNote(n database.ReceiptNote) (database.ReceiptNote, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.ReceiptNote{}, receiptNoteError(err, n.Number, n.SupplierCode, saveFailed)
	}
	saved, err := db.UpdateReceiptNote(ctx, n)
	return saved, receiptNoteError(err, n.Number, n.SupplierCode, saveFailed)
}

// DeleteReceiptNote removes the receipt note with id and all its items.
func (a *App) DeleteReceiptNote(id int64) error {
	db, ctx, err := a.database()
	if err != nil {
		return receiptNoteError(err, "", "", deleteFailed)
	}
	return receiptNoteError(db.DeleteReceiptNote(ctx, id), "", "", deleteFailed)
}

// CreateReceiptNoteItem adds an item to the receipt note it.ReceiptNoteID and
// returns it as stored (with fruitName, packagingName and the fruit's vatRate).
func (a *App) CreateReceiptNoteItem(it database.ReceiptNoteItem) (database.ReceiptNoteItem, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.ReceiptNoteItem{}, receiptNoteItemError(err, saveFailed)
	}
	saved, err := db.CreateReceiptNoteItem(ctx, it)
	return saved, receiptNoteItemError(err, saveFailed)
}

// UpdateReceiptNoteItem replaces the item with it.ID (it stays on its note).
func (a *App) UpdateReceiptNoteItem(it database.ReceiptNoteItem) (database.ReceiptNoteItem, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.ReceiptNoteItem{}, receiptNoteItemError(err, saveFailed)
	}
	saved, err := db.UpdateReceiptNoteItem(ctx, it)
	return saved, receiptNoteItemError(err, saveFailed)
}

// DeleteReceiptNoteItem removes the item with id.
func (a *App) DeleteReceiptNoteItem(id int64) error {
	db, ctx, err := a.database()
	if err != nil {
		return receiptNoteItemError(err, deleteFailed)
	}
	return receiptNoteItemError(db.DeleteReceiptNoteItem(ctx, id), deleteFailed)
}

// DailyReceiptReport returns one row per receipt note dated date
// (YYYY-MM-DD), for "Finansijski izveštaj zaduženja za dan".
func (a *App) DailyReceiptReport(date string) ([]database.DailyReceiptRow, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	rows, err := db.DailyReceiptReport(ctx, date)
	return rows, receiptNoteError(err, "", "", "")
}

// GetSupplierBalance sums the goods received from and the payments to the
// supplier with supplierCode, over all its receipt notes.
func (a *App) GetSupplierBalance(supplierCode string) (database.SupplierBalance, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.SupplierBalance{}, err
	}
	b, err := db.SupplierBalance(ctx, supplierCode)
	return b, receiptNoteError(err, "", supplierCode, "")
}
