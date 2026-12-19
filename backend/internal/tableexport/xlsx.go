// Package tableexport writes a grid's table as a real Excel workbook (.xlsx).
// It has no Wails imports; backend/tableexport.go asks where to save.
package tableexport

import (
	"fmt"
	"regexp"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/xuri/excelize/v2"
)

// Table is what a grid shows: header labels and rows of cell text as
// displayed (amounts formatted like "1,200.50"). Numeric marks the columns
// whose amounts become numbers in Excel. Only text with decimals counts as an
// amount (the app always shows money and weights with them); whole numbers
// stay text, because in a right-aligned column they may be codes or document
// numbers ("007", "953") that must keep their leading zeros.
type Table struct {
	Title   string     `json:"title"`
	Headers []string   `json:"headers"`
	Rows    [][]string `json:"rows"`
	Numeric []bool     `json:"numeric"`
}

// amount matches the app's number format: thousands with ",", decimals with
// "." ("1,200.50", "-0.25").
var amount = regexp.MustCompile(`^-?\d{1,3}(,\d{3})*\.\d+$`)

// number returns the value of a formatted amount and its number of decimals.
func number(text string) (float64, int, bool) {
	if !amount.MatchString(text) {
		return 0, 0, false
	}
	plain := strings.ReplaceAll(text, ",", "")
	v, err := strconv.ParseFloat(plain, 64)
	if err != nil {
		return 0, 0, false
	}
	decimals := 0
	if i := strings.IndexByte(plain, '.'); i >= 0 {
		decimals = len(plain) - i - 1
	}
	return v, decimals, true
}

// SheetName makes title a valid Excel sheet name: no []:*?/\, at most 31
// characters, not empty.
func SheetName(title string) string {
	name := strings.Map(func(r rune) rune {
		if strings.ContainsRune(`[]:*?/\`, r) {
			return ' '
		}
		return r
	}, strings.TrimSpace(title))
	name = strings.Trim(name, "' ")
	if utf8.RuneCountInString(name) > 31 {
		// Trimmed again: the cut may leave a ' at the end, which Excel refuses.
		name = strings.Trim(string([]rune(name)[:31]), "' ")
	}
	if name == "" {
		return "Tabela"
	}
	return name
}

// Write saves t as an .xlsx file at path: one sheet named after the title, a
// bold header row that stays in view, and columns about as wide as their text.
func Write(path string, t Table) error {
	f := excelize.NewFile()
	defer f.Close()

	sheet := SheetName(t.Title)
	if err := f.SetSheetName("Sheet1", sheet); err != nil {
		return fmt.Errorf("naming sheet: %w", err)
	}
	header, err := f.NewStyle(&excelize.Style{Font: &excelize.Font{Bold: true}})
	if err != nil {
		return fmt.Errorf("header style: %w", err)
	}
	// One number style per count of decimals: "#,##0.00", "#,##0.000", …
	styles := map[int]int{}
	numberStyle := func(decimals int) (int, error) {
		if id, ok := styles[decimals]; ok {
			return id, nil
		}
		format := "#,##0." + strings.Repeat("0", decimals)
		id, err := f.NewStyle(&excelize.Style{CustomNumFmt: &format})
		if err != nil {
			return 0, fmt.Errorf("number style: %w", err)
		}
		styles[decimals] = id
		return id, nil
	}

	widths := make([]int, len(t.Headers))
	measure := func(col int, text string) {
		if col < len(widths) {
			widths[col] = max(widths[col], utf8.RuneCountInString(text))
		}
	}
	sw, err := f.NewStreamWriter(sheet)
	if err != nil {
		return fmt.Errorf("opening sheet: %w", err)
	}
	if err := sw.SetPanes(&excelize.Panes{Freeze: true, YSplit: 1, TopLeftCell: "A2", ActivePane: "bottomLeft"}); err != nil {
		return fmt.Errorf("freezing header: %w", err)
	}

	// Widths must be set before the rows are streamed, so measure first.
	for i, h := range t.Headers {
		measure(i, h)
	}
	for _, row := range t.Rows {
		for i, text := range row {
			measure(i, text)
		}
	}
	for i, w := range widths {
		if err := sw.SetColWidth(i+1, i+1, float64(min(max(w, 6), 60))+2); err != nil {
			return fmt.Errorf("column width: %w", err)
		}
	}

	headerCells := make([]any, len(t.Headers))
	for i, h := range t.Headers {
		headerCells[i] = excelize.Cell{StyleID: header, Value: h}
	}
	if err := sw.SetRow("A1", headerCells); err != nil {
		return fmt.Errorf("writing header: %w", err)
	}
	for r, row := range t.Rows {
		cells := make([]any, len(row))
		for i, text := range row {
			cells[i] = text
			if i < len(t.Numeric) && t.Numeric[i] {
				if v, decimals, ok := number(text); ok {
					style, err := numberStyle(decimals)
					if err != nil {
						return err
					}
					cells[i] = excelize.Cell{StyleID: style, Value: v}
				}
			}
		}
		cell, err := excelize.CoordinatesToCellName(1, r+2)
		if err != nil {
			return err
		}
		if err := sw.SetRow(cell, cells); err != nil {
			return fmt.Errorf("writing row %d: %w", r+1, err)
		}
	}
	if err := sw.Flush(); err != nil {
		return fmt.Errorf("writing sheet: %w", err)
	}
	if err := f.SaveAs(path); err != nil {
		return fmt.Errorf("saving %s: %w", path, err)
	}
	return nil
}
