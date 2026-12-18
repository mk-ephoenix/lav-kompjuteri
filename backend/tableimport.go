package backend

import (
	"context"
	"errors"
	"log"
	"path/filepath"

	"github.com/wailsapp/wails/v2/pkg/runtime"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/tableimport"
)

// ImportTable is a table read for an import dialog (e.g. Uvoz isplata): the
// file's name (without folder) and its rows of trimmed text cells, all of
// the same width. The first row is usually the headers.
type ImportTable struct {
	FileName string     `json:"fileName"`
	Rows     [][]string `json:"rows"`
}

const (
	importFileTitle  = "Izaberite tabelu"
	importFileFilter = "Tabele (*.xlsx, *.csv, *.txt)"
	importUnreadable = "Fajl nije moguće pročitati."
	importBadFormat  = "Format fajla nije podržan. Sačuvajte ga kao .xlsx ili .csv, ili nalepite tabelu."
)

// chooseImportFile shows the native open-file dialog and returns the chosen
// path ("" if cancelled). A variable so tests can answer without a window.
var chooseImportFile = func(ctx context.Context) (string, error) {
	return runtime.OpenFileDialog(ctx, runtime.OpenDialogOptions{
		Title:   importFileTitle,
		Filters: []runtime.FileFilter{{DisplayName: importFileFilter, Pattern: "*.xlsx;*.csv;*.txt"}},
	})
}

// OpenImportFile lets the user pick an .xlsx, .csv or .txt file and returns
// its table. A cancelled dialog returns an empty table (fileName "") without
// an error.
func (a *App) OpenImportFile() (ImportTable, error) {
	path, err := chooseImportFile(RuntimeContext(a))
	if err != nil {
		log.Printf("import file dialog: %v", err)
		return ImportTable{Rows: [][]string{}}, errors.New(importUnreadable)
	}
	if path == "" {
		return ImportTable{Rows: [][]string{}}, nil
	}
	rows, err := tableimport.ReadFile(path)
	switch {
	case errors.Is(err, tableimport.ErrUnsupportedFormat):
		return ImportTable{Rows: [][]string{}}, errors.New(importBadFormat)
	case err != nil:
		log.Printf("import file: %v", err)
		return ImportTable{Rows: [][]string{}}, errors.New(importUnreadable)
	}
	return ImportTable{FileName: filepath.Base(path), Rows: rows}, nil
}

// ParseImportText splits a table pasted from the clipboard (tab separated,
// e.g. copied from Excel) the same way OpenImportFile reads files.
func (a *App) ParseImportText(text string) [][]string {
	return tableimport.ParseText(text)
}
