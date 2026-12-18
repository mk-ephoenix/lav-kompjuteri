package backend

import (
	"errors"
	"fmt"
	"log"
	"strings"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// paymentError turns a database error into the Serbian message the payouts
// screen (Isplate) shows. supplierCode is the user's input. Other errors are
// logged and shown as failed; with failed == "" (reads) they are returned
// unchanged, like the List* bindings do.
func paymentError(err error, supplierCode, failed string) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, database.ErrNotFound):
		return errors.New("Isplata ne postoji.")
	case errors.Is(err, database.ErrNoteSupplierEmpty):
		return errors.New("Izaberite dobavljača.")
	case errors.Is(err, database.ErrUnknownSupplier):
		return fmt.Errorf("Dobavljač sa šifrom %s ne postoji.", strings.TrimSpace(supplierCode))
	case errors.Is(err, database.ErrPaymentAmount):
		return errors.New("Iznos mora biti broj veći od nule.")
	case errors.Is(err, database.ErrPaymentDate):
		return errors.New("Unesite ispravan datum.")
	case errors.Is(err, database.ErrPaymentKind):
		return errors.New("Izaberite tip isplate.")
	}
	if failed == "" {
		return err
	}
	log.Printf("payments: %v", err)
	return errors.New(failed)
}

// ListPayments returns all payments, newest first (by date, then id).
func (a *App) ListPayments() ([]database.Payment, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListPayments(ctx)
}

// ListPaymentsByDate returns the payments dated date (YYYY-MM-DD), newest
// first, for "Spisak dnevnih isplata".
func (a *App) ListPaymentsByDate(date string) ([]database.Payment, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	list, err := db.ListPaymentsByDate(ctx, date)
	return list, paymentError(err, "", "")
}

// ListPaymentsBySupplier returns the payments to the supplier with
// supplierCode, newest first, for "Unos" and "Isplate dobavljaču".
func (a *App) ListPaymentsBySupplier(supplierCode string) ([]database.Payment, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	list, err := db.ListPaymentsBySupplier(ctx, supplierCode)
	return list, paymentError(err, supplierCode, "")
}

// NextPaymentReceiptNumber suggests "Broj priznanice" for a new payment.
func (a *App) NextPaymentReceiptNumber() (string, error) {
	db, ctx, err := a.database()
	if err != nil {
		return "", err
	}
	return db.NextPaymentReceiptNumber(ctx)
}

// CreatePayment adds a payment (p.ID is ignored) and returns it as stored,
// with supplierName.
func (a *App) CreatePayment(p database.Payment) (database.Payment, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Payment{}, paymentError(err, p.SupplierCode, saveFailed)
	}
	saved, err := db.CreatePayment(ctx, p)
	return saved, paymentError(err, p.SupplierCode, saveFailed)
}

// UpdatePayment replaces the payment with p.ID.
func (a *App) UpdatePayment(p database.Payment) (database.Payment, error) {
	db, ctx, err := a.database()
	if err != nil {
		return database.Payment{}, paymentError(err, p.SupplierCode, saveFailed)
	}
	saved, err := db.UpdatePayment(ctx, p)
	return saved, paymentError(err, p.SupplierCode, saveFailed)
}

// DeletePayment removes the payment with id.
func (a *App) DeletePayment(id int64) error {
	db, ctx, err := a.database()
	if err != nil {
		return paymentError(err, "", deleteFailed)
	}
	return paymentError(db.DeletePayment(ctx, id), "", deleteFailed)
}

// ImportPayments saves rows ("Uvoz isplata") in one transaction and returns
// how many were saved. All or nothing: if a row is invalid the promise
// rejects with "Red <n>: <message>" (n counts rows from 1) and nothing is
// saved.
func (a *App) ImportPayments(rows []database.Payment) (int, error) {
	db, ctx, err := a.database()
	if err != nil {
		return 0, paymentError(err, "", saveFailed)
	}
	n, err := db.ImportPayments(ctx, rows)
	var ie *database.PaymentImportError
	if errors.As(err, &ie) && ie.Row >= 1 && ie.Row <= len(rows) {
		if !errors.Is(ie.Err, database.ErrInvalidPayment) && !errors.Is(ie.Err, database.ErrInvalidReceiptNote) {
			// Not a validation error (e.g. the disk): no row to blame.
			return 0, paymentError(ie.Err, "", saveFailed)
		}
		return 0, fmt.Errorf("Red %d: %w", ie.Row, paymentError(ie.Err, rows[ie.Row-1].SupplierCode, saveFailed))
	}
	return n, paymentError(err, "", saveFailed)
}
