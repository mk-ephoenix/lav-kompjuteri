# Packaging Balance Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Packaging balance (*zaduženje ambalaže*): how many crates each supplier has been given (`izdato`) and has returned (`primljeno`), new and old, from receipt notes and packaging documents, plus the opening balance and separate issue / return documents. The screenshots next to this file show the old window's five tabs.

## Identity

* Id / route: `packaging-balance` / `#/packaging-balance`. Opened by the `Izveštaji` → `Pregled zaduženja ambalaže` menu item (no home tile).
* Header icon: the red crate drawing (`CrateIcon`, as the old screen). Title: `Ambalaža - pregled`.
* Toolbar: `Štampaj`, `Nazad` on `Pregled ambalaže` and `Ambalaza zbirno stanje`; only `Nazad` on the other tabs (they have their own `Štampaj` buttons).
* Record name in messages: TODO (per tab: `Početno stanje`, `Dokument` / `Stavka`?).
* Code: `frontend/src/screens/PackagingBalanceScreen.tsx` (+ `.css`), tabs and sample rows in `frontend/src/screens/packaging-balance/`.

## Tabs

`Pregled ambalaže` (opens first), `Početno stanje`, `Ambalaza zbirno stanje`, `Izdavanje ambalaže`, `Prijem ambalaže` (`ScreenTabs`; each tab keeps its own status message).

## Tab `Pregled ambalaže`

* Heading `Zaduženje ambalaže` (large red bold italic, centered), the status message right of it.
* Left: the suppliers grid (green). Columns `Šifra` (60 px), `Ime i prezime` (190 px), `Adresa` (fills; the old grid ~150 px), in a 430 px wide part. Default order: by `Šifra` (TODO). The first supplier is selected when the tab opens (as in the old screenshot).
* A big green arrow (decoration) between the grids.
* Right: red detail grid, the selected supplier's packaging lines, by date (TODO). Columns:

  | Label | Field | Width | Align / format |
  |---|---|---|---|
  | `Dok.` | document number (receipt note `9524/15` or packaging document) | 70 px | left |
  | `Datum` | date | 82 px | right, `dd.mm.gggg` |
  | `Ambalaza` | packaging name | fills | left |
  | `Izdato novih` | new crates issued | 80 px | right, whole number |
  | `Priml. novih` | new crates received | 80 px | right |
  | `Izdato starih` | old crates issued | 80 px | right |
  | `Prim. starih` | old crates received | 80 px | right |

* Totals row `UKUPNO` with the sums of the four count columns.
* `Štampaj` (toolbar): TODO (probably the selected supplier's packaging card). Preview: `Još nije urađeno.`
* Export names: `dobavljaci` (root `suppliers`, rows `supplier`), `zaduzenje-ambalaze` (root `packagingMovements`, rows `packagingMovement`).

## Tab `Početno stanje`

* Heading `Unos početnog stanja ambalaže`; the same suppliers grid and arrow as `Pregled ambalaže`.
* Right: red detail grid with one row per packaging for the selected supplier: `Dok.` `1`, `Datum` today, then the same columns and `UKUPNO` totals as `Pregled ambalaže`. The four counts are the opening balance.
* The red grid lists every packaging (all `Ambalaža` records), one row each, and its counts are typed right in the grid cells, as in the old app (the user's decision; may change later). This needs editable cells in the shared `DataGrid` when the screen is implemented; the preview grid is read-only.
* Under the grid: `Štampaj poc.st. (izdato)` (printer), `Štampaj razduženje` (printer), `Snimi`, `Briši`. TODO: what each printout contains; whether `Briši` deletes the whole opening balance of the supplier or one row. Preview: all four show `Još nije urađeno.`
* Export name: `pocetno-stanje-ambalaze` (root `openingBalances`, rows `openingBalance`).

## Tab `Ambalaza zbirno stanje`

* Filter row: `Od` and `do` (`DateField`, empty at start), `Vrsta ambalaze` (dropdown of all packaging, empty = all), the status message.
* Grid (green, main): per supplier and packaging, the totals in the period. Default order: by supplier code, then packaging (TODO). Columns: `RBR` (70 px, row number), `Šifra dobavljača` (115 px, right), `Ime` (fills), `Naziv ambalaže` (260 px), `Ukupno izdato` (130 px, right), `Ukupno primljeno` (130 px, right), `Razlika` (110 px, right; izdato − primljeno).
* TODO: whether old crates are included in the totals (the preview adds new and old); whether the grid reloads when a filter changes or on a button; totals row (none in the old screenshot).
* `Štampaj` (toolbar): the list printout of the rows shown (TODO: confirm). Preview: changing a filter and `Štampaj` show `Još nije urađeno.`; the rows are fixed sample rows.
* Export name: `ambalaza-zbirno-stanje` (root `packagingSummary`, rows `packagingSummaryRow`).

## Tabs `Izdavanje ambalaže` and `Prijem ambalaže`

The same layout; `Izdavanje` records crates given to a supplier, `Prijem` crates returned.

* Left panel (rounded, light): `Otkupno mesto` (dropdown of purchase points), `Broj dokumenta` (text, max 20, TODO), `Datum` (`DateField`; today on `Izdavanje`, the old `Prijem` started empty – the preview uses today on both, TODO), `Sifra dobavljača` (digits, with 🔍 opening the suppliers `LookupDialog`: `Šifra` 60 px, `Ime i prezime` 220 px, `Adresa` 150 px, `Mesto` 110 px). Under it a green framed box with the picked supplier's name, address and place; `Nema dobavljača sa tom šifrom.` for an unknown code.
* Right: `Ambalaza` (dropdown of packaging) and `Izdato` / `Vraćeno` (whole number, `0` at start), then `Snimi`, `Briši`, `Štampaj` (printer), then a red detail grid with the document's lines: `Dok.` (82 px), `Datum` (110 px), `Ambalaza` (fills), `Izdato novih` / `Prim. novih` (130 px, right); totals row `UKUPNO` with the count's sum.
* Clicking a line loads its packaging and count into the fields.
* TODO: whether the grid shows the lines of this document only or all the supplier's documents; whether `Snimi` adds a line to the document; `Snimi` checks and messages; what `Štampaj` prints (an issue / return slip?).
* Preview: the grid shows the sample lines of the supplier in `Sifra dobavljača` (issued or received ones); `Snimi` (also Enter), `Briši` and `Štampaj` show `Još nije urađeno.`
* Export names: `izdata-ambalaza` / `primljena-ambalaza` (root `packagingMovements`, rows `packagingMovement`).

## Generated Documents & Printouts

* TODO: `Štampaj` on `Pregled ambalaže`, `Štampaj poc.st. (izdato)`, `Štampaj razduženje`, `Štampaj` on the issue / return tabs. No screenshots of the printouts yet.

## Data & Rules

* The counts come from receipt note items (`receipt_note_items.new_received`, `new_issued`, `old_received`, `old_issued`, see ARCHITECTURE schema 8), plus new tables for opening balances and issue / return documents (TODO).
* `Dok.` of a receipt note line is the receipt note number (`9524/15`).
* Sample data (preview): 12 invented suppliers, 7 packaging types, 3 purchase points, ~22 lines over Sep–Dec 2026 (one supplier with large counts, some with old crates, some with no lines), opening balances for three suppliers.

## Overrides of COMMON

* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši` under a form): `Početno stanje` has `Snimi` / `Briši` and two print buttons under its grid; `Izdavanje` / `Prijem` have `Snimi` / `Briši` / `Štampaj` above their grid, as in the old app. No `Novi`.
* **Toolbar** (COMMON: `Štampaj` in the toolbar): only on `Pregled ambalaže` and `Ambalaza zbirno stanje`.

## Differences from the Old App

* Title: the home menu item is `Pregled zaduženja ambalaže`; the screen keeps the old heading `Ambalaža - pregled`.
* The old `Izdato starih` / `Prim. starih` columns showed `0.00`; here all counts are whole numbers.
* `Štampaj raduženje` in the old app is written `Štampaj razduženje`.
* The `Ambalaza zbirno stanje` grid is green (a main grid, COMMON); the old one was red.
* The old `Sifra dobavljača` field looked locked; here it can be typed (COMMON, Lookup).
