package backend

import (
	"context"
	"errors"
	"log"
	"path/filepath"
	"strings"

	"github.com/wailsapp/wails/v2/pkg/runtime"

	"github.com/mk-ephoenix/lav-kompjuteri/backend/internal/tableexport"
)

const (
	exportFileTitle  = "Sačuvajte tabelu"
	exportFileFilter = "Excel (*.xlsx)"
	exportFailed     = "Tabelu nije moguće sačuvati. Ako je fajl otvoren u Excelu, zatvorite ga i pokušajte ponovo."
)

// chooseExportFile shows the native save-file dialog, proposing fileName, and
// returns the chosen path ("" if cancelled). A variable so tests can answer
// without a window.
var chooseExportFile = func(ctx context.Context, fileName string) (string, error) {
	return runtime.SaveFileDialog(ctx, runtime.SaveDialogOptions{
		Title:           exportFileTitle,
		DefaultFilename: fileName,
		Filters:         []runtime.FileFilter{{DisplayName: exportFileFilter, Pattern: "*.xlsx"}},
	})
}

// ExportExcel asks where to save and writes table there as an .xlsx file
// (a grid's "Export table to Excel..."). fileName is the proposed name
// without folder ("dobavljaci.xlsx"). It returns the saved file's name, or ""
// if the dialog was cancelled.
func (a *App) ExportExcel(fileName string, table tableexport.Table) (string, error) {
	path, err := chooseExportFile(RuntimeContext(a), fileName)
	if err != nil {
		log.Printf("export file dialog: %v", err)
		return "", errors.New(exportFailed)
	}
	if path == "" {
		return "", nil
	}
	if !strings.EqualFold(filepath.Ext(path), ".xlsx") {
		path += ".xlsx"
	}
	if err := tableexport.Write(path, table); err != nil {
		log.Printf("export file: %v", err)
		return "", errors.New(exportFailed)
	}
	return filepath.Base(path), nil
}
