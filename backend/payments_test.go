package backend

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"reflect"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/database"
)

// paymentTestApp returns an app with supplier "100" and a valid payment.
func paymentTestApp(t *testing.T) (*App, database.Payment) {
	t.Helper()
	a := newTestApp(t, nil)
	if _, err := a.CreateSupplier(database.Supplier{Code: "100", Name: "PETROVIC"}); err != nil {
		t.Fatal(err)
	}
	return a, database.Payment{Date: "2026-12-18", SupplierCode: "100", Amount: 300000,
		Kind: database.PaymentKindCash, ReceiptNumber: "27"}
}

func TestPaymentBindings(t *testing.T) {
	a, p := paymentTestApp(t)

	if got, err := a.NextPaymentReceiptNumber(); err != nil || got != "1" {
		t.Errorf("NextPaymentReceiptNumber on empty table = %q, %v; want 1", got, err)
	}
	saved, err := a.CreatePayment(p)
	if err != nil || saved.SupplierName != "PETROVIC" || saved.ID == 0 {
		t.Fatalf("CreatePayment = %+v, %v", saved, err)
	}
	if got, err := a.NextPaymentReceiptNumber(); err != nil || got != "28" {
		t.Errorf("NextPaymentReceiptNumber = %q, %v; want 28", got, err)
	}
	saved.Amount = 1.5
	if saved, err = a.UpdatePayment(saved); err != nil || saved.Amount != 1.5 {
		t.Fatalf("UpdatePayment = %+v, %v", saved, err)
	}
	for name, list := range map[string]func() ([]database.Payment, error){
		"ListPayments":           a.ListPayments,
		"ListPaymentsByDate":     func() ([]database.Payment, error) { return a.ListPaymentsByDate("2026-12-18") },
		"ListPaymentsBySupplier": func() ([]database.Payment, error) { return a.ListPaymentsBySupplier("100") },
	} {
		if got, err := list(); err != nil || len(got) != 1 || got[0] != saved {
			t.Errorf("%s = %+v, %v; want the saved payment", name, got, err)
		}
	}
	if err := a.DeletePayment(saved.ID); err != nil {
		t.Fatalf("DeletePayment: %v", err)
	}
}

func TestPaymentBindingMessages(t *testing.T) {
	a, p := paymentTestApp(t)
	with := func(change func(*database.Payment)) database.Payment {
		q := p
		change(&q)
		return q
	}
	create := func(q database.Payment) func() error {
		return func() error { _, err := a.CreatePayment(q); return err }
	}
	tests := []struct {
		name string
		call func() error
		want string
	}{
		{"empty supplier", create(with(func(q *database.Payment) { q.SupplierCode = ""; q.Amount = 0 })), "Izaberite dobavljača."},
		{"unknown supplier", create(with(func(q *database.Payment) { q.SupplierCode = " 999 " })), "Dobavljač sa šifrom 999 ne postoji."},
		{"zero amount", create(with(func(q *database.Payment) { q.Amount = 0; q.Date = "" })), "Iznos mora biti broj veći od nule."},
		{"bad date", create(with(func(q *database.Payment) { q.Date = "18.12.2026"; q.Kind = "" })), "Unesite ispravan datum."},
		{"bad kind", create(with(func(q *database.Payment) { q.Kind = "financial" })), "Izaberite tip isplate."},
		{"update missing", func() error {
			_, err := a.UpdatePayment(with(func(q *database.Payment) { q.ID = 999; q.Amount = 0 }))
			return err
		}, "Isplata ne postoji."},
		{"delete missing", func() error { return a.DeletePayment(999) }, "Isplata ne postoji."},
		{"list bad date", func() error { _, err := a.ListPaymentsByDate("x"); return err }, "Unesite ispravan datum."},
		{"list empty supplier", func() error { _, err := a.ListPaymentsBySupplier(" "); return err }, "Izaberite dobavljača."},
		{"list unknown supplier", func() error { _, err := a.ListPaymentsBySupplier("7"); return err }, "Dobavljač sa šifrom 7 ne postoji."},
		{"import bad row", func() error {
			_, err := a.ImportPayments([]database.Payment{p, with(func(q *database.Payment) { q.SupplierCode = "55" })})
			return err
		}, "Red 2: Dobavljač sa šifrom 55 ne postoji."},
		{"import bad amount", func() error {
			_, err := a.ImportPayments([]database.Payment{with(func(q *database.Payment) { q.Amount = -1 })})
			return err
		}, "Red 1: Iznos mora biti broj veći od nule."},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if err := tt.call(); err == nil || err.Error() != tt.want {
				t.Errorf("err = %v, want %q", err, tt.want)
			}
		})
	}
	if list, _ := a.ListPayments(); len(list) != 0 {
		t.Errorf("failed imports saved %d payments, want 0", len(list))
	}
	if n, err := a.ImportPayments([]database.Payment{p, p, p}); err != nil || n != 3 {
		t.Errorf("ImportPayments = %d, %v; want 3", n, err)
	}
}

func TestPaymentBindingsWithoutDatabase(t *testing.T) {
	a := newTestApp(t, errors.New("disk full"))
	if _, err := a.CreatePayment(database.Payment{}); err == nil || err.Error() != saveFailed {
		t.Errorf("CreatePayment err = %v, want %q", err, saveFailed)
	}
	if err := a.DeletePayment(1); err == nil || err.Error() != deleteFailed {
		t.Errorf("DeletePayment err = %v, want %q", err, deleteFailed)
	}
	if _, err := a.ImportPayments(nil); err == nil || err.Error() != saveFailed {
		t.Errorf("ImportPayments err = %v, want %q", err, saveFailed)
	}
	if _, err := a.ListPayments(); err == nil {
		t.Error("ListPayments without database: want an error")
	}
}

func TestOpenImportFile(t *testing.T) {
	dir := t.TempDir()
	csvPath := filepath.Join(dir, "isplate.csv")
	if err := os.WriteFile(csvPath, []byte("Šifra;Iznos\n11;300\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	xlsPath := filepath.Join(dir, "isplate.xls")
	if err := os.WriteFile(xlsPath, []byte("x"), 0o600); err != nil {
		t.Fatal(err)
	}

	tests := []struct {
		name    string
		path    string
		dlgErr  error
		want    ImportTable
		wantErr string
	}{
		{"cancelled", "", nil, ImportTable{Rows: [][]string{}}, ""},
		{"csv", csvPath, nil, ImportTable{FileName: "isplate.csv", Rows: [][]string{{"Šifra", "Iznos"}, {"11", "300"}}}, ""},
		{"old xls", xlsPath, nil, ImportTable{Rows: [][]string{}}, importBadFormat},
		{"missing file", filepath.Join(dir, "nema.csv"), nil, ImportTable{Rows: [][]string{}}, importUnreadable},
		{"dialog fails", "", errors.New("no window"), ImportTable{Rows: [][]string{}}, importUnreadable},
	}
	old := chooseImportFile
	t.Cleanup(func() { chooseImportFile = old })
	a := newTestApp(t, nil)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			chooseImportFile = func(context.Context) (string, error) { return tt.path, tt.dlgErr }
			got, err := a.OpenImportFile()
			gotErr := ""
			if err != nil {
				gotErr = err.Error()
			}
			if gotErr != tt.wantErr || !reflect.DeepEqual(got, tt.want) {
				t.Errorf("OpenImportFile = %+v, %q; want %+v, %q", got, gotErr, tt.want, tt.wantErr)
			}
		})
	}
}

func TestParseImportText(t *testing.T) {
	a := newTestApp(t, nil)
	want := [][]string{{"Šifra", "Iznos"}, {"11", "1,200.50"}}
	if got := a.ParseImportText("Šifra\tIznos\r\n11\t1,200.50\r\n"); !reflect.DeepEqual(got, want) {
		t.Errorf("ParseImportText = %q, want %q", got, want)
	}
}
