package tableimport

import (
	"errors"
	"os"
	"path/filepath"
	"reflect"
	"testing"

	"github.com/xuri/excelize/v2"
)

func writeFile(t *testing.T, name string, data []byte) string {
	t.Helper()
	path := filepath.Join(t.TempDir(), name)
	if err := os.WriteFile(path, data, 0o600); err != nil {
		t.Fatal(err)
	}
	return path
}

func TestReadFileText(t *testing.T) {
	tests := []struct {
		name string
		file string
		data string
		want [][]string
	}{
		{
			"semicolon with BOM, CRLF and quotes", "isplate.csv",
			"\xEF\xBB\xBFŠifra;Iznos;Napomena\r\n 11 ; 1.200,50 ;\"avans; jun\"\r\n12;300\r\n;;\r\n\r\n",
			[][]string{{"Šifra", "Iznos", "Napomena"}, {"11", "1.200,50", "avans; jun"}, {"12", "300", ""}},
		},
		{
			"comma", "isplate.csv",
			"Šifra,Iznos,Datum\n11,\"1,200.50\",18.12.2026\n",
			[][]string{{"Šifra", "Iznos", "Datum"}, {"11", "1,200.50", "18.12.2026"}},
		},
		{
			"tab beats the comma in a cell", "isplate.txt",
			"Šifra\tIznos\tNapomena, dodatno\n11\t1,200.50\tx\n",
			[][]string{{"Šifra", "Iznos", "Napomena, dodatno"}, {"11", "1,200.50", "x"}},
		},
		{
			"Windows-1250", "ISPLATE.TXT",
			"\x8Aifra;Napomena\n11;\x8A\x9A\xC8\xE8\xC6\xE6\xD0\xF0\x8E\x9E\n",
			[][]string{{"Šifra", "Napomena"}, {"11", "ŠšČčĆćĐđŽž"}},
		},
		{
			"bare quote in a cell", "a.csv",
			"Napomena;Iznos\n5\" sanduk;10\n",
			[][]string{{"Napomena", "Iznos"}, {"5\" sanduk", "10"}},
		},
		{"empty file", "a.csv", "", [][]string{}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := ReadFile(writeFile(t, tt.file, []byte(tt.data)))
			if err != nil || !reflect.DeepEqual(got, tt.want) {
				t.Errorf("ReadFile = %q, %v; want %q", got, err, tt.want)
			}
		})
	}
}

func TestParseText(t *testing.T) {
	text := "\uFEFFŠifra\tIznos\tNapomena\r\n11\t300\t\"dva\nreda\"\r\n12\t5\r\n\t\t\r\n"
	want := [][]string{{"Šifra", "Iznos", "Napomena"}, {"11", "300", "dva\nreda"}, {"12", "5", ""}}
	if got := ParseText(text); !reflect.DeepEqual(got, want) {
		t.Errorf("ParseText = %q, want %q", got, want)
	}
	if got := ParseText("a;b\n"); !reflect.DeepEqual(got, [][]string{{"a;b"}}) {
		t.Errorf("ParseText splits only on tabs, got %q", got)
	}
	if got := ParseText(""); got == nil || len(got) != 0 {
		t.Errorf("ParseText empty = %#v, want empty non-nil", got)
	}
}

func TestReadFileXLSX(t *testing.T) {
	path := filepath.Join(t.TempDir(), "Isplate.XLSX")
	f := excelize.NewFile()
	sheet := f.GetSheetName(0)
	cells := map[string]any{
		"A1": "Šifra", "B1": "Iznos", "C1": "Napomena",
		"A2": 11, "B2": 1200.5, "C2": " avans ",
		"A3": "12", "B3": 300,
	}
	for cell, v := range cells {
		if err := f.SetCellValue(sheet, cell, v); err != nil {
			t.Fatal(err)
		}
	}
	// A second sheet must be ignored.
	if _, err := f.NewSheet("Drugi"); err != nil {
		t.Fatal(err)
	}
	if err := f.SetCellValue("Drugi", "A1", "x"); err != nil {
		t.Fatal(err)
	}
	if err := f.SaveAs(path); err != nil {
		t.Fatal(err)
	}
	f.Close()

	got, err := ReadFile(path)
	want := [][]string{{"Šifra", "Iznos", "Napomena"}, {"11", "1200.5", "avans"}, {"12", "300", ""}}
	if err != nil || !reflect.DeepEqual(got, want) {
		t.Errorf("ReadFile xlsx = %q, %v; want %q", got, err, want)
	}
}

func TestReadFileErrors(t *testing.T) {
	tests := []struct {
		name string
		path func(t *testing.T) string
		want error
	}{
		{"old xls", func(t *testing.T) string { return writeFile(t, "a.xls", []byte("x")) }, ErrUnsupportedFormat},
		{"ods", func(t *testing.T) string { return writeFile(t, "a.ods", []byte("x")) }, ErrUnsupportedFormat},
		{"no extension", func(t *testing.T) string { return writeFile(t, "a", []byte("x")) }, ErrUnsupportedFormat},
		{"missing csv", func(t *testing.T) string { return filepath.Join(t.TempDir(), "nema.csv") }, ErrUnreadable},
		{"broken xlsx", func(t *testing.T) string { return writeFile(t, "a.xlsx", []byte("not a zip")) }, ErrUnreadable},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := ReadFile(tt.path(t)); !errors.Is(err, tt.want) {
				t.Errorf("err = %v, want %v", err, tt.want)
			}
		})
	}
}
