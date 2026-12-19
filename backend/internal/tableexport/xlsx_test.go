package tableexport

import (
	"path/filepath"
	"testing"

	"github.com/xuri/excelize/v2"
)

func TestWrite(t *testing.T) {
	path := filepath.Join(t.TempDir(), "dobavljaci.xlsx")
	table := Table{
		Title:   "Dobavljači: spisak/2026",
		Headers: []string{"Šifra", "Matični broj", "Iznos", "Komada"},
		Rows: [][]string{
			{"007", "0101970771018", "1,200.50", "3"},
			{"8", "", "-0.25", "1,000.000"},
			{"9", "x", "abc", "953"},
		},
		Numeric: []bool{false, false, true, true},
	}
	if err := Write(path, table); err != nil {
		t.Fatalf("Write: %v", err)
	}
	f, err := excelize.OpenFile(path)
	if err != nil {
		t.Fatalf("open: %v", err)
	}
	defer f.Close()
	sheet := f.GetSheetName(0)
	if sheet != "Dobavljači  spisak 2026" {
		t.Errorf("sheet = %q", sheet)
	}
	check := func(cell, want string, wantType excelize.CellType) {
		t.Helper()
		got, err := f.GetCellValue(sheet, cell, excelize.Options{RawCellValue: true})
		if err != nil || got != want {
			t.Errorf("%s = %q (%v), want %q", cell, got, err, want)
		}
		typ, _ := f.GetCellType(sheet, cell)
		if typ != wantType {
			t.Errorf("%s type = %v, want %v", cell, typ, wantType)
		}
	}
	check("A1", "Šifra", excelize.CellTypeInlineString)
	check("A2", "007", excelize.CellTypeInlineString)
	check("B2", "0101970771018", excelize.CellTypeInlineString)
	check("C2", "1200.5", excelize.CellTypeUnset)
	check("D3", "1000", excelize.CellTypeUnset)
	check("D2", "3", excelize.CellTypeInlineString)
	check("D4", "953", excelize.CellTypeInlineString)
	check("C3", "-0.25", excelize.CellTypeUnset)
	check("C4", "abc", excelize.CellTypeInlineString)
}

func TestSheetName(t *testing.T) {
	for in, want := range map[string]string{
		"":                                    "Tabela",
		"  'a'  ":                             "a",
		"Isplate":                             "Isplate",
		"12345678901234567890123456789012345": "1234567890123456789012345678901",
		"123456789012345678901234567890'x":    "123456789012345678901234567890",
	} {
		if got := SheetName(in); got != want {
			t.Errorf("SheetName(%q) = %q, want %q", in, got, want)
		}
	}
}
