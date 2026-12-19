# Packaging Balance Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Packaging balance (*zaduženje ambalaže*): how many crates each supplier has been given (`izdato`) and has returned (`primljeno`), new and old, from receipt notes and packaging documents, plus the opening balance and separate issue / return documents. The screenshots next to this file show the old window's five tabs.

## Identity

* Id / route: `packaging-balance` / `#/packaging-balance`. Opened by the `Izveštaji` → `Pregled zaduženja ambalaže` menu item (no home tile).
* Header icon: the red crate drawing (`CrateIcon`, as the old screen). Title: `Ambalaža - pregled`.
* Toolbar: `Štampaj`, `Nazad` on `Pregled ambalaže` and `Ambalaza zbirno stanje`; only `Nazad` on the other tabs (they have their own `Štampaj` buttons).
* Record names in messages: `Početno stanje` (neuter, `je sačuvano`) on `Početno stanje`; `Dokument` (masculine) and `Stavka` (feminine) on `Izdavanje` / `Prijem`.
* Code: `frontend/src/screens/PackagingBalanceScreen.tsx` (+ `.css`), tabs and sample rows in `frontend/src/screens/packaging-balance/`.

## Tabs

`Pregled ambalaže` (opens first), `Početno stanje`, `Ambalaza zbirno stanje`, `Izdavanje ambalaže`, `Prijem ambalaže` (`ScreenTabs`; each tab keeps its own status message).

## Tab `Pregled ambalaže`

* Heading `Zaduženje ambalaže` (large red bold italic, centered), the status message right of it.
* Left: the suppliers grid (green). Columns `Šifra` (60 px), `Ime i prezime` (190 px), `Adresa` (fills; the old grid ~150 px), in a 430 px wide part. Default order: by `Šifra`. The first supplier is selected when the tab opens (as in the old screenshot).
* A big green arrow (decoration) between the grids.
* Right: red detail grid, the selected supplier's packaging lines, by date. Columns:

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
* `Štampaj` (toolbar): the selected supplier's `Kartica ambalaže` (see Printouts).
* Export names: `dobavljaci` (root `suppliers`, rows `supplier`), `zaduzenje-ambalaze` (root `packagingMovements`, rows `packagingMovement`).

## Tab `Početno stanje`

* Heading `Unos početnog stanja ambalaže`; the same suppliers grid and arrow as `Pregled ambalaže`.
* Right: red detail grid with one row per packaging for the selected supplier: `Dok.` `1`, `Datum` today, then the same columns and `UKUPNO` totals as `Pregled ambalaže`. The four counts are the opening balance.
* The red grid lists every packaging (all `Ambalaža` records), one row each, and its counts are typed right in the grid cells, as in the old app (the user's decision; may change later). This needs editable cells in the shared `DataGrid` when the screen is implemented; the preview grid is read-only.
* Under the grid: `Štampaj poc.st. (izdato)` (printer) prints the `REVERS ZA POČETNO STANJE AMBALAŽE`, `Štampaj razduženje` (printer) the `REVERS ZA VRAĆENU AMBALAŽU` (see Printouts), then `Snimi`, `Briši`. `Briši` deletes the supplier's whole opening balance after `Obrisati početno stanje za <ime>?`. Preview: `Snimi` and `Briši` show `Još nije urađeno.`
* Export name: `pocetno-stanje-ambalaze` (root `openingBalances`, rows `openingBalance`).

## Tab `Ambalaza zbirno stanje`

* Filter row: `Od` and `do` (`DateField`, empty at start; the old screen started with the first date in the data and today), `Vrsta ambalaze` (dropdown of all packaging, empty = all), the status message.
* Grid (green, main): per supplier and packaging, the totals in the period. Default order: by supplier code, then packaging. Columns: `RBR` (70 px, row number), `Šifra dobavljača` (115 px, right), `Ime` (fills), `Naziv ambalaže` (260 px), `Ukupno izdato` (130 px, right), `Ukupno primljeno` (130 px, right), `Razlika` (110 px, right; izdato − primljeno).
* The totals include old crates (new + old). The grid reloads when a filter changes. The grid has no totals row (the old screen had none; its printout has one).
* `Štampaj` (toolbar): the `Pregled izdate i primljene ambalaže` of the rows shown (see Printouts); an empty `Od` prints the first date in the data, an empty `do` today. Preview: changing a filter shows `Još nije urađeno.` (the rows are fixed sample rows); `Vrsta ambalaze` does filter the printout.
* Export name: `ambalaza-zbirno-stanje` (root `packagingSummary`, rows `packagingSummaryRow`).

## Tabs `Izdavanje ambalaže` and `Prijem ambalaže`

The same layout; `Izdavanje` records crates given to a supplier, `Prijem` crates returned.

* Left panel (rounded, light): `Otkupno mesto` (dropdown of purchase points), `Broj dokumenta` (text, max 20), `Datum` (`DateField`, today on both tabs; the old `Prijem` started empty), `Sifra dobavljača` (digits, with 🔍 opening the suppliers `LookupDialog`: `Šifra` 60 px, `Ime i prezime` 220 px, `Adresa` 150 px, `Mesto` 110 px). Under it a green framed box with the picked supplier's name, address and place; `Nema dobavljača sa tom šifrom.` for an unknown code.
* Right: `Ambalaza` (dropdown of packaging) and `Izdato` / `Vraćeno` (whole number, `0` at start), then `Snimi`, `Briši`, `Štampaj` (printer), then a red detail grid with the document's lines: `Dok.` (82 px), `Datum` (110 px), `Ambalaza` (fills), `Izdato novih` / `Prim. novih` (130 px, right); totals row `UKUPNO` with the count's sum.
* Clicking a line loads its packaging and count into the fields.
* A document is a receipt note (or a packaging document): typing an existing `Broj dokumenta` loads it, and the grid shows its issued (`Izdavanje`) / received (`Prijem`) packaging lines. A document without such lines shows the message `Ovaj dokument ne sadrzi izdatu ambalazu` (old app, an OK box; TODO the `Prijem` wording and how the document is looked up: by number alone or with `Otkupno mesto`).
* The grid shows only this document's lines; `Snimi` adds the line (or changes the selected one) on the document. Checks: `Izaberite otkupno mesto.` / `Unesite broj dokumenta.` / `Izaberite dobavljača.` / `Izaberite ambalažu.` / `Broj ambalaže mora biti ceo broj veći od nule.` TODO: what `Štampaj` prints (an issue / return slip?).
* Preview: the grid shows the sample lines of the supplier in `Sifra dobavljača` (issued or received ones); `Snimi` (also Enter), `Briši` and `Štampaj` show `Još nije urađeno.`
* Export names: `izdata-ambalaza` / `primljena-ambalaza` (root `packagingMovements`, rows `packagingMovement`).

## Generated Documents & Printouts

All in `packaging-balance/Printouts.tsx`, A4 portrait, as the old printouts. The company block is the reports' one (`CompanyBlock`: name in bold italic, activity, `PIB:…, rešenje:`, address).

* **`Kartica ambalaže`** (`Štampaj` on `Pregled ambalaže`): company block, the title `Kartica ambalaže` under it, and right a rounded box with the supplier's code, name (bold italic), `<place>, <address>` and `Br.reš:<decision number>`. Then one bordered table per packaging, in the order of its first line: `Broj dokumenta`, `Datum`, `Naziv:`, `Primljeno novih`, `Izdato novih`, `Primljeno starih`, `Izdato starih` (grey header), its lines, then a row with `Stanje <n>` left and the four sums in boxes; `Stanje` = received (new + old) − issued (new + old). At the end `Ukupno stanje ambalaže <sum of the Stanje>`.
* **`REVERS ZA POČETNO STANJE AMBALAŽE`** (`Štampaj poc.st. (izdato)`) and **`REVERS ZA VRAĆENU AMBALAŽU`** (`Štampaj razduženje`): printed twice on the page, separated by a dashed cut line. Each copy: company block with `Tekući račun:`, the supplier box (code, name, place), `Datum:<today>` right, the title, a small table `Ambalaža` / `Izdato` (or `Vraćeno`) with the opening balance's packaging whose issued (new + old) or received (new + old) count is not 0 – with none, the selected row – padded with empty rows to at least three, then the lines `(ambalažu izdao)`, `M.P.`, `(ambalažu preuzeo)`.
* **`Pregled izdate i primljene ambalaže`** (`Štampaj` on `Ambalaza zbirno stanje`): no company block; the title, `U periodu od <od> do <do>`, a table `RBR`, `Šifra dobavljača`, `Ime`, `Naziv ambalaže`, `Ukupno izdato`, `Ukupno primljeno`, `Razlika` (amounts `1,200.00`, Razlika = izdato − primljeno), a row with the three sums under the last columns, `*** Kraj izveštaja ***` (a report, COMMON; not in the old printout) and `n / N` in the bottom-right page margin.
* TODO: `Štampaj` on `Izdavanje ambalaže` / `Prijem ambalaže` – no screenshot of its printout yet (the preview shows `Još nije urađeno.`).

## Data & Rules

* The counts come from receipt note items (`receipt_note_items.new_received`, `new_issued`, `old_received`, `old_issued`, see ARCHITECTURE schema 8), plus new tables `packaging_opening_balances`, `packaging_documents` and `packaging_document_items` for opening balances and issue / return documents.
* `Dok.` of a receipt note line is the receipt note number (`9524/15`).
* Sample data (preview): 12 invented suppliers (three with a decision number), 7 packaging types, 3 purchase points, ~22 lines over Sep–Dec 2026 (one supplier with large counts, some with old crates, some with no lines), opening balances for three suppliers.

## Overrides of COMMON

* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši` under a form): `Početno stanje` has `Snimi` / `Briši` and two print buttons under its grid; `Izdavanje` / `Prijem` have `Snimi` / `Briši` / `Štampaj` above their grid, as in the old app. No `Novi`.
* **Toolbar** (COMMON: `Štampaj` in the toolbar): only on `Pregled ambalaže` and `Ambalaza zbirno stanje`.

## Differences from the Old App

* Title: the home menu item is `Pregled zaduženja ambalaže`; the screen keeps the old heading `Ambalaža - pregled`.
* The old `Izdato starih` / `Prim. starih` columns showed `0.00`; here all counts are whole numbers.
* `Štampaj raduženje` in the old app is written `Štampaj razduženje`.
* The old `Kartica ambalaže` and summary printed document numbers and supplier codes as amounts (`9,524`, `1,181`); here they are printed as typed (`9524/15`, `1181`).
* The `Ambalaza zbirno stanje` grid is green (a main grid, COMMON); the old one was red.
* The old `Sifra dobavljača` field looked locked; here it can be typed (COMMON, Lookup).
