// Package tableimport reads a table (rows of text cells) from a spreadsheet
// file or from pasted text, for the import dialogs (Uvoz isplata, later
// Dobavljači). It only reads cells; matching columns and checking values is
// up to the caller. Plain Go, no Wails imports, no network.
package tableimport

import (
	"bytes"
	"encoding/csv"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"unicode/utf8"

	"github.com/xuri/excelize/v2"
	"golang.org/x/text/encoding/charmap"
)

var (
	// ErrUnsupportedFormat is returned for a file that is not .xlsx, .csv or
	// .txt (old .xls and .ods included).
	ErrUnsupportedFormat = errors.New("unsupported file format")
	// ErrUnreadable is returned when the file can't be opened or parsed.
	ErrUnreadable = errors.New("file is not readable")
)

// ReadFile returns the cells of the table in path: the first sheet of an
// .xlsx file (as Excel shows the values), or a .csv / .txt file whose
// separator (";", tab or ",") is detected from its first line. Cells are
// trimmed, rows padded to the same width, empty trailing rows dropped.
func ReadFile(path string) ([][]string, error) {
	switch strings.ToLower(filepath.Ext(path)) {
	case ".xlsx":
		return readXLSX(path)
	case ".csv", ".txt":
		data, err := os.ReadFile(path)
		if err != nil {
			return nil, fmt.Errorf("reading %s: %w: %v", filepath.Base(path), ErrUnreadable, err)
		}
		text := decode(data)
		return parse(text, detectSeparator(text)), nil
	}
	return nil, fmt.Errorf("%s: %w", filepath.Base(path), ErrUnsupportedFormat)
}

// ParseText splits text copied from a spreadsheet, a web page or a document
// (tab separated, one row per line, cells with line breaks in quotes) with
// the same clean-up as ReadFile.
func ParseText(text string) [][]string {
	return parse(strings.TrimPrefix(text, "\uFEFF"), '\t')
}

func readXLSX(path string) ([][]string, error) {
	f, err := excelize.OpenFile(path)
	if err != nil {
		return nil, fmt.Errorf("opening %s: %w: %v", filepath.Base(path), ErrUnreadable, err)
	}
	defer f.Close()
	sheets := f.GetSheetList()
	if len(sheets) == 0 {
		return [][]string{}, nil
	}
	rows, err := f.GetRows(sheets[0])
	if err != nil {
		return nil, fmt.Errorf("reading %s: %w: %v", filepath.Base(path), ErrUnreadable, err)
	}
	return clean(rows), nil
}

// decode returns data as text: UTF-8 (without a BOM) if it is valid UTF-8,
// otherwise Windows-1250, which older Serbian Windows programs write.
func decode(data []byte) string {
	data = bytes.TrimPrefix(data, []byte("\xEF\xBB\xBF"))
	if utf8.Valid(data) {
		return string(data)
	}
	out, err := charmap.Windows1250.NewDecoder().Bytes(data)
	if err != nil { // can't happen: every byte maps to a rune
		return string(data)
	}
	return string(out)
}

// detectSeparator returns the most frequent of ';', tab and ',' in the first
// line (ties in that order; ';' if there is none).
func detectSeparator(text string) rune {
	first, _, _ := strings.Cut(text, "\n")
	best, bestCount := ';', 0
	for _, sep := range []rune{';', '\t', ','} {
		if n := strings.Count(first, string(sep)); n > bestCount {
			best, bestCount = sep, n
		}
	}
	return best
}

// parse splits text into rows of cells separated by sep, allowing quoted
// cells. If the text is not valid CSV even with lazy quotes, each line is
// split on sep without quote handling.
func parse(text string, sep rune) [][]string {
	r := csv.NewReader(strings.NewReader(text))
	r.Comma = sep
	r.LazyQuotes = true
	r.FieldsPerRecord = -1
	rows, err := r.ReadAll()
	if err != nil {
		rows = nil
		for line := range strings.Lines(text) {
			line = strings.TrimRight(line, "\r\n")
			rows = append(rows, strings.Split(line, string(sep)))
		}
	}
	return clean(rows)
}

// clean trims every cell, drops empty rows at the end and pads the rows to
// the width of the widest one, so the caller can index columns freely.
func clean(rows [][]string) [][]string {
	width := 0
	for _, row := range rows {
		for i := range row {
			row[i] = strings.TrimSpace(row[i])
		}
	}
	for len(rows) > 0 && emptyRow(rows[len(rows)-1]) {
		rows = rows[:len(rows)-1]
	}
	for _, row := range rows {
		width = max(width, len(row))
	}
	out := make([][]string, len(rows))
	for i, row := range rows {
		out[i] = append(row, make([]string, width-len(row))...)
	}
	return out
}

func emptyRow(row []string) bool {
	for _, cell := range row {
		if cell != "" {
			return false
		}
	}
	return true
}
