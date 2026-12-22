package database

import (
	"context"
	"fmt"
)

// migrations are applied in order. The schema version is stored in
// PRAGMA user_version: migration i brings the schema to version i+1.
// Only ever append; never edit or reorder a migration that has shipped.
var migrations = []string{
	// 1: key/value settings
	`CREATE TABLE settings (
		key        TEXT PRIMARY KEY,
		value      TEXT NOT NULL,
		updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT`,

	// 2: suppliers (dobavljači). id is internal; code is the user-facing,
	// unique and editable supplier code (digits only, kept as text so leading
	// zeroes survive).
	`CREATE TABLE suppliers (
		id                  INTEGER PRIMARY KEY,
		code                TEXT NOT NULL UNIQUE,
		name                TEXT NOT NULL,
		address             TEXT NOT NULL DEFAULT '',
		city                TEXT NOT NULL DEFAULT '',
		phone               TEXT NOT NULL DEFAULT '',
		registration_number TEXT NOT NULL DEFAULT '',
		decision_number     TEXT NOT NULL DEFAULT '',
		bank_account        TEXT NOT NULL DEFAULT '',
		tax_id              TEXT NOT NULL DEFAULT '',
		farm_id             TEXT NOT NULL DEFAULT '',
		collection_point    INTEGER NOT NULL DEFAULT 0,
		created_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT`,

	// 3: packaging (ambalaža): crates and boxes. The id is shown to the user,
	// so AUTOINCREMENT keeps a deleted id from being reused.
	`CREATE TABLE packaging (
		id            INTEGER PRIMARY KEY AUTOINCREMENT,
		name          TEXT NOT NULL CHECK (name <> ''),
		weight        REAL NOT NULL DEFAULT 0 CHECK (weight >= 0),
		frozen_goods  INTEGER NOT NULL DEFAULT 0 CHECK (frozen_goods IN (0, 1)),
		old_packaging INTEGER NOT NULL DEFAULT 0 CHECK (old_packaging IN (0, 1)),
		created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT`,

	// 4: purchase points (otkupna mesta). The id is the "Sifra" the user sees,
	// so AUTOINCREMENT keeps a deleted one from being reused.
	`CREATE TABLE purchase_points (
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		name       TEXT NOT NULL CHECK (name <> ''),
		created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT`,

	// 5: fruits (vrste voća) with their VAT rate in percent. Started as a
	// temporary table for Prijemni list; the Voće screen owns it since
	// migration 9 (the SQL below is unchanged, migrations are append-only).
	`CREATE TABLE fruits (
		id         INTEGER PRIMARY KEY AUTOINCREMENT,
		name       TEXT NOT NULL CHECK (name <> ''),
		vat_rate   REAL NOT NULL DEFAULT 10 CHECK (vat_rate >= 0),
		created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT`,

	// 6: payments to suppliers, financial (money) or in goods. Started as a
	// temporary dev-seed table; the Isplate screen owns it since migration 10
	// (the SQL below is unchanged, migrations are append-only).
	`CREATE TABLE supplier_payments (
		id          INTEGER PRIMARY KEY AUTOINCREMENT,
		supplier_id INTEGER NOT NULL REFERENCES suppliers (id) ON DELETE RESTRICT,
		date        TEXT NOT NULL,
		kind        TEXT NOT NULL CHECK (kind IN ('financial', 'goods')),
		amount      REAL NOT NULL CHECK (amount >= 0),
		created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT;
	CREATE INDEX supplier_payments_supplier_id ON supplier_payments (supplier_id)`,

	// 7: receipt notes (prijemni listovi). number ("Broj dokumenta") is the
	// user-facing, unique and editable number, e.g. "9525/1"; date is YYYY-MM-DD.
	`CREATE TABLE receipt_notes (
		id                INTEGER PRIMARY KEY AUTOINCREMENT,
		number            TEXT NOT NULL UNIQUE CHECK (number <> ''),
		purchase_point_id INTEGER NOT NULL REFERENCES purchase_points (id) ON DELETE RESTRICT,
		date              TEXT NOT NULL,
		supplier_id       INTEGER NOT NULL REFERENCES suppliers (id) ON DELETE RESTRICT,
		payment_days      INTEGER NOT NULL DEFAULT 60 CHECK (payment_days >= 0),
		payment_type      TEXT NOT NULL DEFAULT 'transfer' CHECK (payment_type IN ('transfer', 'goods', 'cash')),
		note              TEXT NOT NULL DEFAULT '',
		created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT;
	CREATE INDEX receipt_notes_supplier_id ON receipt_notes (supplier_id);
	CREATE INDEX receipt_notes_purchase_point_id ON receipt_notes (purchase_point_id);
	CREATE INDEX receipt_notes_date ON receipt_notes (date)`,

	// 8: receipt note items (stavke prijemnog lista). packaging_weight is grams
	// per crate; vat_rate is copied from the fruit when the item is saved.
	`CREATE TABLE receipt_note_items (
		id               INTEGER PRIMARY KEY AUTOINCREMENT,
		receipt_note_id  INTEGER NOT NULL REFERENCES receipt_notes (id) ON DELETE CASCADE,
		fruit_id         INTEGER NOT NULL REFERENCES fruits (id) ON DELETE RESTRICT,
		packaging_id     INTEGER NOT NULL REFERENCES packaging (id) ON DELETE RESTRICT,
		packaging_weight REAL NOT NULL DEFAULT 0 CHECK (packaging_weight >= 0),
		price            REAL NOT NULL DEFAULT 0 CHECK (price >= 0),
		gross            REAL NOT NULL DEFAULT 0 CHECK (gross >= 0),
		net              REAL NOT NULL DEFAULT 0 CHECK (net >= 0),
		vat_rate         REAL NOT NULL DEFAULT 0 CHECK (vat_rate >= 0),
		new_received     INTEGER NOT NULL DEFAULT 0 CHECK (new_received >= 0),
		new_issued       INTEGER NOT NULL DEFAULT 0 CHECK (new_issued >= 0),
		old_received     INTEGER NOT NULL DEFAULT 0 CHECK (old_received >= 0),
		old_issued       INTEGER NOT NULL DEFAULT 0 CHECK (old_issued >= 0),
		created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT;
	CREATE INDEX receipt_note_items_receipt_note_id ON receipt_note_items (receipt_note_id);
	CREATE INDEX receipt_note_items_fruit_id ON receipt_note_items (fruit_id);
	CREATE INDEX receipt_note_items_packaging_id ON receipt_note_items (packaging_id)`,

	// 9: the Voće screen owns the fruits table: a default price and packaging
	// (NULL = none) for new receipt note items, and a frozen-goods flag.
	// vat_rate stays; it is not editable yet.
	`ALTER TABLE fruits ADD COLUMN price REAL NOT NULL DEFAULT 0 CHECK (price >= 0);
	ALTER TABLE fruits ADD COLUMN packaging_id INTEGER REFERENCES packaging (id) ON DELETE RESTRICT;
	ALTER TABLE fruits ADD COLUMN frozen_goods INTEGER NOT NULL DEFAULT 0 CHECK (frozen_goods IN (0, 1));
	CREATE INDEX fruits_packaging_id ON fruits (packaging_id)`,

	// 10: the Isplate screen owns supplier_payments. Rebuilt (SQLite can't
	// change a CHECK in place) with four kinds, the receipt number ("Broj
	// priznanice", not unique), bank account and note; existing rows keep
	// their ids, "financial" becomes "transfer" (Žiralno). Nothing references
	// this table, so dropping it is safe with foreign keys on.
	`CREATE TABLE supplier_payments_new (
		id             INTEGER PRIMARY KEY AUTOINCREMENT,
		supplier_id    INTEGER NOT NULL REFERENCES suppliers (id) ON DELETE RESTRICT,
		date           TEXT NOT NULL,
		kind           TEXT NOT NULL CHECK (kind IN ('transfer', 'goods', 'cash', 'price_difference')),
		amount         REAL NOT NULL CHECK (amount >= 0),
		receipt_number TEXT NOT NULL DEFAULT '',
		bank_account   TEXT NOT NULL DEFAULT '',
		note           TEXT NOT NULL DEFAULT '',
		created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT;
	INSERT INTO supplier_payments_new (id, supplier_id, date, kind, amount, created_at, updated_at)
		SELECT id, supplier_id, date,
		       CASE kind WHEN 'financial' THEN 'transfer' ELSE 'goods' END,
		       amount, created_at, created_at
		FROM supplier_payments;
	DROP TABLE supplier_payments;
	ALTER TABLE supplier_payments_new RENAME TO supplier_payments;
	CREATE INDEX supplier_payments_supplier_id ON supplier_payments (supplier_id);
	CREATE INDEX supplier_payments_date ON supplier_payments (date)`,

	// 11: the KEP screen's turnover ledger (knjiga evidencije prometa), one
	// per purchase point. Automatic entries are computed from the receipt
	// notes on save; there is at most one per point and day.
	`CREATE TABLE turnover_ledger (
		id                INTEGER PRIMARY KEY AUTOINCREMENT,
		purchase_point_id INTEGER NOT NULL REFERENCES purchase_points (id) ON DELETE RESTRICT,
		date              TEXT NOT NULL,
		description       TEXT NOT NULL DEFAULT '',
		debit             REAL NOT NULL DEFAULT 0 CHECK (debit >= 0),
		credit            REAL NOT NULL DEFAULT 0 CHECK (credit >= 0),
		automatic         INTEGER NOT NULL DEFAULT 0 CHECK (automatic IN (0, 1)),
		created_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT;
	CREATE INDEX turnover_ledger_purchase_point_id ON turnover_ledger (purchase_point_id);
	CREATE INDEX turnover_ledger_point_date ON turnover_ledger (purchase_point_id, date);
	CREATE UNIQUE INDEX turnover_ledger_automatic ON turnover_ledger (purchase_point_id, date) WHERE automatic = 1`,

	// 12: the Zamrzavanje screen: freezings (one run of a freezing tunnel)
	// and pallets. pallets is TEMPORARY, filled only by the dev seed, until a
	// Formiranje paleta screen owns it. A pallet is on at most one freezing
	// (freezing_id NULL = formed, not frozen); deleting a freezing releases
	// its pallets. Empty dates and times are ''.
	`CREATE TABLE freezings (
		id                 INTEGER PRIMARY KEY AUTOINCREMENT,
		number             INTEGER NOT NULL UNIQUE CHECK (number > 0),
		tunnel             TEXT NOT NULL CHECK (tunnel <> ''),
		on_date            TEXT NOT NULL,
		on_time            TEXT NOT NULL DEFAULT '',
		on_temperature     REAL NOT NULL DEFAULT 0,
		on_person          TEXT NOT NULL DEFAULT '',
		off_date           TEXT NOT NULL DEFAULT '',
		off_time           TEXT NOT NULL DEFAULT '',
		off_temperature    REAL NOT NULL DEFAULT 0,
		off_person         TEXT NOT NULL DEFAULT '',
		goods_temperature1 REAL NOT NULL DEFAULT 0,
		goods_temperature2 REAL NOT NULL DEFAULT 0,
		goods_temperature3 REAL NOT NULL DEFAULT 0,
		thaw_start         TEXT NOT NULL DEFAULT '',
		thaw_end           TEXT NOT NULL DEFAULT '',
		thaw_temperature   REAL NOT NULL DEFAULT 0,
		thaw_on_person     TEXT NOT NULL DEFAULT '',
		thaw_off_person    TEXT NOT NULL DEFAULT '',
		created_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at         TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT;
	CREATE TABLE pallets (
		id          INTEGER PRIMARY KEY AUTOINCREMENT,
		number      TEXT NOT NULL UNIQUE CHECK (number <> ''),
		date        TEXT NOT NULL,
		fruit_id    INTEGER NOT NULL REFERENCES fruits (id) ON DELETE RESTRICT,
		gross       REAL NOT NULL DEFAULT 0 CHECK (gross >= 0),
		crates      INTEGER NOT NULL DEFAULT 0 CHECK (crates >= 0),
		freezing_id INTEGER REFERENCES freezings (id) ON DELETE SET NULL,
		created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
		updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT;
	CREATE INDEX pallets_fruit_id ON pallets (fruit_id);
	CREATE INDEX pallets_freezing_id ON pallets (freezing_id)`,

	// 13: the Formiranje paleta screen owns pallets. A pallet gets the empty
	// pallet's weight; its gross mass and crates are computed from its items
	// (pallet_items), so the stored gross and crates of migration 12 are
	// dropped (their CHECKs belong to the columns themselves, so DROP COLUMN
	// works). A receipt note item is on at most one pallet (UNIQUE) and can't
	// be deleted while it is on one (RESTRICT); deleting a pallet releases its
	// items (CASCADE).
	`ALTER TABLE pallets ADD COLUMN pallet_weight REAL NOT NULL DEFAULT 0 CHECK (pallet_weight >= 0);
	ALTER TABLE pallets DROP COLUMN gross;
	ALTER TABLE pallets DROP COLUMN crates;
	CREATE TABLE pallet_items (
		id                   INTEGER PRIMARY KEY AUTOINCREMENT,
		pallet_id            INTEGER NOT NULL REFERENCES pallets (id) ON DELETE CASCADE,
		receipt_note_item_id INTEGER NOT NULL UNIQUE REFERENCES receipt_note_items (id) ON DELETE RESTRICT,
		created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
	) STRICT;
	CREATE INDEX pallet_items_pallet_id ON pallet_items (pallet_id)`,
}

// migrate applies all pending migrations in one transaction. The transaction
// starts with BEGIN IMMEDIATE (see _txlock in OpenPath), so the schema version
// is read under the write lock and two processes cannot migrate at once.
func (db *DB) migrate(ctx context.Context) error {
	tx, err := db.sql.BeginTx(ctx, nil)
	if err != nil {
		return fmt.Errorf("starting migrations: %w", err)
	}
	defer tx.Rollback()

	var version int
	if err := tx.QueryRowContext(ctx, "PRAGMA user_version").Scan(&version); err != nil {
		return fmt.Errorf("reading schema version: %w", err)
	}
	if version > len(migrations) {
		return fmt.Errorf("database schema version %d is newer than this app supports (%d)", version, len(migrations))
	}
	if version == len(migrations) {
		return nil
	}

	for i := version; i < len(migrations); i++ {
		if _, err := tx.ExecContext(ctx, migrations[i]); err != nil {
			return fmt.Errorf("applying migration %d: %w", i+1, err)
		}
	}
	// PRAGMA does not accept bound parameters; the value is an int we control.
	if _, err := tx.ExecContext(ctx, fmt.Sprintf("PRAGMA user_version = %d", len(migrations))); err != nil {
		return fmt.Errorf("setting schema version: %w", err)
	}
	if err := tx.Commit(); err != nil {
		return fmt.Errorf("committing migrations: %w", err)
	}
	return nil
}
