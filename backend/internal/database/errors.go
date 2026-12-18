package database

import (
	"errors"
	"math"
	"strings"

	"modernc.org/sqlite"
	sqlite3 "modernc.org/sqlite/lib"
)

// ErrInUse is returned when a row can't be deleted because other rows
// reference it (a FOREIGN KEY constraint), e.g. a supplier with receipt notes.
var ErrInUse = errors.New("in use")

// isForeignKeyViolation reports whether err is SQLite's FOREIGN KEY
// constraint failure. SQLite reports a NO ACTION violation as
// SQLITE_CONSTRAINT_FOREIGNKEY (787) but an ON DELETE RESTRICT one, which
// fires like a trigger, as SQLITE_CONSTRAINT_TRIGGER (1811) with the same
// "FOREIGN KEY constraint failed" message.
func isForeignKeyViolation(err error) bool {
	var se *sqlite.Error
	if !errors.As(err, &se) {
		return false
	}
	switch se.Code() {
	case sqlite3.SQLITE_CONSTRAINT_FOREIGNKEY:
		return true
	case sqlite3.SQLITE_CONSTRAINT_TRIGGER:
		return strings.Contains(se.Error(), "FOREIGN KEY constraint failed")
	}
	return false
}

// round2 rounds to two decimals; + 0 turns -0 into 0, so it is never shown
// as "-0.00".
func round2(x float64) float64 {
	return math.Round(x*100)/100 + 0
}

// validAmount reports whether x is a finite number >= 0.
func validAmount(x float64) bool {
	return !math.IsNaN(x) && !math.IsInf(x, 0) && x >= 0
}
