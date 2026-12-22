package backend

import (
	"errors"
	"fmt"
	"log"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// ledgerError turns a database error into the Serbian message the KEP
// screen (turnover ledger) shows. pointID is the user's purchase point.
// Other errors are logged and shown as failed; with failed == "" (reads)
// they are returned unchanged, like the List* bindings do.
func ledgerError(err error, pointID int64, failed string) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, database.ErrNotFound):
		return errors.New("Knjiženje ne postoji.")
	case errors.Is(err, database.ErrLedgerPurchasePoint):
		return errors.New("Izaberite otkupno mesto.")
	case errors.Is(err, database.ErrLedgerUnknownPurchasePoint):
		return fmt.Errorf("Otkupno mesto sa šifrom %d ne postoji.", pointID)
	case errors.Is(err, database.ErrLedgerDate):
		return errors.New("Unesite ispravan datum.")
	case errors.Is(err, database.ErrLedgerDescription):
		return errors.New("Unesite opis knjiženja.")
	case errors.Is(err, database.ErrLedgerDescriptionLength):
		return fmt.Errorf("Opis knjiženja može imati najviše %d znakova.", database.MaxLedgerDescription)
	case errors.Is(err, database.ErrLedgerDebit):
		return errors.New("Zaduženje mora biti broj veći ili jednak nuli.")
	case errors.Is(err, database.ErrLedgerCredit):
		return errors.New("Razduženje mora biti broj veći ili jednak nuli.")
	case errors.Is(err, database.ErrLedgerAmount):
		return errors.New("Unesite zaduženje ili razduženje.")
	case errors.Is(err, database.ErrLedgerNoReceiptNotes):
		return errors.New("Nema prijemnih listova za taj datum i otkupno mesto.")
	case errors.Is(err, database.ErrLedgerNoReceiptItems):
		return errors.New("Prijemni listovi za taj datum nemaju stavke.")
	case errors.Is(err, database.ErrLedgerAutomaticExists):
		return errors.New("Knjiženje za taj datum je već automatski obrađeno.")
	}
	if failed == "" {
		return err
	}
	log.Printf("turnover ledger: %v", err)
	return errors.New(failed)
}

// ListLedgerEntries returns the KEP entries of the purchase point
// purchasePointID, oldest first (by date, then id).
func (a *App) ListLedgerEntries(purchasePointID int64) ([]database.LedgerEntry, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	list, err := db.ListLedgerEntries(ctx, purchasePointID)
	return list, ledgerError(err, purchasePointID, "")
}

// CreateLedgerEntry adds a KEP entry (e.ID is ignored) and returns it as
// stored, with purchasePointName. An automatic entry takes its description
// and debit from that day's receipt notes of the purchase point.
func (a *App) CreateLedgerEntry(e database.LedgerEntry) (database.LedgerEntry, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.LedgerEntry{}, ledgerError(err, e.PurchasePointID, saveFailed)
	}
	saved, err := db.CreateLedgerEntry(ctx, e)
	return saved, ledgerError(err, e.PurchasePointID, saveFailed)
}

// UpdateLedgerEntry replaces the KEP entry with e.ID; an automatic entry is
// computed from the receipt notes again.
func (a *App) UpdateLedgerEntry(e database.LedgerEntry) (database.LedgerEntry, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.LedgerEntry{}, ledgerError(err, e.PurchasePointID, saveFailed)
	}
	saved, err := db.UpdateLedgerEntry(ctx, e)
	return saved, ledgerError(err, e.PurchasePointID, saveFailed)
}

// DeleteLedgerEntry removes the KEP entry with id.
func (a *App) DeleteLedgerEntry(id int64) error {
	db, ctx, err := a.database()
	if err != nil {
		return ledgerError(err, 0, deleteFailed)
	}
	return ledgerError(db.DeleteLedgerEntry(ctx, id), 0, deleteFailed)
}
