package backend

import (
	"context"
	"errors"
	"os"
	"path/filepath"
	"testing"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/tableexport"
)

func TestExportExcel(t *testing.T) {
	dir := t.TempDir()
	answer := ""
	var answerErr error
	old := chooseExportFile
	chooseExportFile = func(context.Context, string) (string, error) { return answer, answerErr }
	t.Cleanup(func() { chooseExportFile = old })

	a := NewApp()
	table := tableexport.Table{Title: "Isplate", Headers: []string{"Iznos"}, Rows: [][]string{{"1,200.00"}}, Numeric: []bool{true}}

	// Cancelled: nothing saved, no error.
	if name, err := a.ExportExcel("isplate.xlsx", table); err != nil || name != "" {
		t.Fatalf("cancelled = %q, %v", name, err)
	}

	// A name without the extension gets it.
	answer = filepath.Join(dir, "spisak")
	name, err := a.ExportExcel("isplate.xlsx", table)
	if err != nil || name != "spisak.xlsx" {
		t.Fatalf("saved = %q, %v", name, err)
	}
	if _, err := os.Stat(answer + ".xlsx"); err != nil {
		t.Fatalf("file not written: %v", err)
	}

	// A folder that doesn't exist: the Serbian message.
	answer = filepath.Join(dir, "missing", "x.xlsx")
	if _, err := a.ExportExcel("x.xlsx", table); err == nil || err.Error() != exportFailed {
		t.Fatalf("bad path error = %v", err)
	}

	// The dialog fails.
	answer, answerErr = "", errors.New("no window")
	if _, err := a.ExportExcel("x.xlsx", table); err == nil || err.Error() != exportFailed {
		t.Fatalf("dialog error = %v", err)
	}
}
