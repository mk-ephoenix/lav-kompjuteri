# Payouts Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

## Identity

* Id / route: `payouts` / `#/payouts`. Opened by the home tile `Isplate` and the home menu item `Isplate`.
* Header icon: 💰. Title: `Isplate`.
* Toolbar: `Štampaj`, `Nazad`.
* Record name in messages: `Isplata je sačuvana.`, `Isplata je obrisana.`, `Obrisati isplatu <ID> <Naziv>?`, `Izaberite isplatu u tabeli.`; load error `Isplate nisu učitane.`

## Tabs

Four tabs (COMMON): `Unos` (opens first), `Spisak svih isplata`, `Spisak dnevnih isplata`, `Isplate dobavljaču`.

## Tab `Unos`

* **Form panel** (compact, centered), as in the old app: fields on the left, `Tip isplate` in the middle, the supplier box on the right; below 900 px wide it stacks into one column.
  * `Šifra dobavljača` – digits, max 10, with `🔍` (supplier lookup: `Šifra` 70, `Ime i prezime` 220, `Adresa` 160, `Mesto` 120). The supplier box (green frame) shows the name (bold italic blue), `Mesto` and `Matični broj: …`; an unknown code shows `Nema dobavljača sa tom šifrom.` (COMMON).
  * `Isplaćeni iznos` – number, max 15, shown as `0.00`.
  * `Datum isplate` – date (COMMON date field), default today.
  * `Broj priznanice` – max 20; a new payout gets the highest number used so far + 1 (editable, not unique: the old data has duplicates). `Novi` proposes the next one; if that fails: `Broj priznanice nije predložen.`
  * `Tekuci racun` – max 40; on a new payout it takes the picked supplier's bank account when it is empty or still holds the previous supplier's account.
  * `Napomena` – max 200.
  * `Tip isplate` – radio buttons `Žiralno` (default), `Robno`, `Gotovina`, `Razlika u ceni`.
* **Actions:** `Novi` / `Snimi` / `Briši` as in COMMON (the old app had only `SNIMI`); `Novi` and `Briši` clear the whole form, supplier included. Plus `Uvoz isplata` (see [Import](#import-uvoz-isplata)).
* **Grid:** the payouts of the supplier in `Šifra dobavljača` (empty without a known supplier). Clicking a row loads it into the form. Grid name `Isplate izabranog dobavljača`. Taken from the same list as `Spisak svih isplata`, so changing the supplier code of an open payout still updates it.

## Tab `Spisak svih isplata`

* Filter bar (COMMON): `Sve isplate` (default) / `Isplate u godini:` with a year dropdown (the years that have payouts plus the current one, newest first; current year preselected; picking a year selects that option).
* Grid of the payouts shown, read-only (clicking only selects). The status line under the filter bar only takes space when it has a message.

## Tab `Spisak dnevnih isplata`

* Bar: `Spisak isplata za dan:` and a date (COMMON date field; today when the screen opens). Picking a day in the calendar opens its table at once; a typed date (e.g. `17122026`) opens on Enter. Until then the table and the printout keep the day last opened. A bad date: `Unesite ispravan datum.`
* Grid of that day's payouts, and `Briši` (deletes the selected payout after the COMMON confirmation; nothing selected: `Izaberite isplatu u tabeli.`).

## Tab `Isplate dobavljaču`

* Bar: `Šifra dobavljača` (max 10) + `🔍`, then the supplier's name in large blue italic. Picking from `🔍`, or typing the code and pressing Enter, opens the table; typing alone changes nothing. The name next to the field is the supplier whose table is shown. Empty code: `Izaberite dobavljača.`; unknown: `Dobavljač sa šifrom X ne postoji.` Starts empty.
* Grid of that supplier's payouts.

The daily and supplier tables reload after any save, delete or import.

## Grid

* Default order: newest first (date, then ID).
* Every grid has a `UKUPNO` row under it (COMMON totals row) with the sum of `Iznos` of the rows shown.
* Columns (Napomena fills the rest):

  | Column | Field | Width | Align / format | Tabs |
  |---|---|---|---|---|
  | `ID` | id | 60 | right | Unos |
  | `Datum` | date | 90 | right, `18.12.2026` | all but Unos |
  | `Šifra` | supplier code | 70 | right, numeric sort | all |
  | `Naziv` | supplier name | 200 | | all but Isplate dobavljaču |
  | `Iznos` | amount | 110 | right, `1,200.00` | all |
  | `Tip` | type label | 110 | | all |
  | `Priznanica` / `Priz.` | receipt number | 100 / 70 | | `Priz.` on Spisak svih |
  | `tekuci` | bank account | 150 | | all but Unos |
  | `Napomena` | note | fills | | all |

* Export file name `isplate`, XML `payouts` / `payout`.

## Import (`Uvoz isplata`)

Records many payouts at once from a table, e.g. a bank's list or a spreadsheet. It replaces the old `Button`, which only tried to open a fixed `Dobavljaci.XLS` path on one user's desktop and failed everywhere else.

* **Dialog** `Uvoz isplata` over the screen (shared `components/ImportDialog`, reusable for other imports):
  * `Otvori fajl…` (Windows open dialog `Izaberite tabelu`, filter `Tabele (*.xlsx, *.csv, *.txt)`; shows the file name) or a text area `Nalepite tabelu ovde (Ctrl+V)`.
  * Hint: `Excel (.xlsx), .csv i .txt; stari .xls sačuvajte kao .xlsx ili nalepite.`
  * Errors: `Format fajla nije podržan. Sačuvajte ga kao .xlsx ili .csv, ili nalepite tabelu.` / `Fajl nije moguće pročitati.` / `Tabela nema redova.`
* **Sources:** pasted tab-separated text (Excel, LibreOffice, Word, web pages); `.csv` / `.txt` (separator `;`, tab or `,`, whichever is most common in the first line; UTF-8 or Windows-1250); `.xlsx` (first sheet, values as Excel shows them). Old `.xls` / `.ods` are refused.
* **Columns:** the first row is the header. Each column gets a dropdown, matched by name ignoring capitals, diacritics, spaces and punctuation: `Šifra` (šifra, šifra dobavljača), `Iznos` (iznos, isplaćeni iznos), `Datum`, `Tip`, `Priznanica` (priznanica, broj priznanice, br.prizn., priz.), `Tekući račun` (tekući račun, tekuci, tekuci r.), `Napomena`, or `Preskoči`. Choosing a field for one column frees it from any other. `Šifra` and `Iznos` are required: `Izaberite kolonu za: Šifra, Iznos.`
* **Preview:** a grid with `Red` (row number in the file, header = 1), the matched fields and `Greška` (in red): `Nema šifre dobavljača.`, `Dobavljač sa šifrom X ne postoji.`, `Iznos mora biti broj veći od nule.`, `Neispravan datum: …`, `Nepoznat tip isplate: …`, `Isplata već postoji.` (a saved payout has the same supplier, date, amount and receipt number, e.g. the same file imported twice; the row is skipped), `Isto kao red <n>.` (an earlier row of the same file has the same supplier, date, amount and receipt number; the later one is skipped). Status `Ispravnih redova: N, sa greškom: M.`
  * Amounts: `1,200.50`, `1.200,50`, `1200`; dots in groups of three without a comma are thousands (`150.000` = 150000). Codes formatted by Excel (`2,855`) are read as `2855`. Dates: `18.12.2026`, `18.12.2026.`, `2026-12-18`, `d/m/yyyy` (day first), Excel serial numbers. Types: the Serbian labels or `transfer` / `goods` / `cash` / `price_difference`.
  * Empty `Datum` / `Tip` take the form's `Datum isplate` (today if empty) and `Tip isplate`; empty `Tekući račun` takes the supplier's account. Text is imported whole.
* **`Uvezi`** saves all valid rows in one transaction (all or nothing); rows with errors are skipped. Then e.g. `Uvezena 1 isplata.`, `Uvezene 42 isplate, 3 reda preskočena.`, `Uvezeno 5 isplata, 1 red preskočen.` (Serbian plural forms; the skipped part is left out when 0). A save error names the file row: `Red n: …`. `Otkaži` closes.

## Generated Documents & Printouts

`Štampaj` prints the company report (`CompanyReport`, ending with `*** Kraj izveštaja ***`) of the active tab, with the rows that tab shows. Nothing to print: `Izaberite dobavljača.` (no supplier) or `Nema podataka.` (no rows). The grid's right-click `Print` prints the same report.

1. **`Spisak svih isplata`** → `Isplate u godini:` with the underlined year for `Isplate u godini:`, or the title `Spisak svih isplata` (no year) for `Sve isplate`; the rows shown. Columns `Datum`, `Broj`, `Šifra`, `Ime`, `Isplaćeni iznos`, `Tip`, `Tekuci racun`, `Napomena`; total box under `Isplaćeni iznos`.
2. **`Spisak dnevnih isplata`** → `Isplata za dan:` with the underlined date. Columns `Šifra`, `Naziv`, `Iznos`, `Tip`, `Br.prizn.`, `Tekuci r.`, `Napomena`; total under `Iznos`.
3. **`Unos`** (supplier in the form) and **`Isplate dobavljaču`** → `Isplate za dobavljača:` with a rounded box on the right: code, name (bold italic), `<Mesto>, <Adresa>`, `Br.reš: <Broj rešenja>`. Columns `Datum`, `Isplaćeni iznos`, `Tip isplate`, `Tekuci racun`, `Broj priznanice`, `Napomena`; total.

All three end with `Ukupan dinarski deo:` (sum of `Gotovina`), `Ukupan žiralni deo:` (`Žiralno`), `Ukupan robni deo:` (`Robno`), `Razlika u ceni:` (`Razlika u ceni`).

## Data & Rules

* Table `supplier_payments`: supplier, date, type, amount, receipt number, bank account, note.
* `Snimi` checks, in this order: `Izaberite dobavljača.` / `Dobavljač sa šifrom X ne postoji.` / `Iznos mora biti broj veći od nule.` / `Unesite ispravan datum.` / `Izaberite tip isplate.`; a payout deleted meanwhile: `Isplata ne postoji.`
* Payout types and the supplier balance on `Prijemni list`: `Žiralno` and `Gotovina` count as financial payments, `Robno` and `Razlika u ceni` as payments in goods; all four lower the debt.
* A supplier with payouts can't be deleted (`Dobavljač ima prijemne listove ili isplate i ne može se obrisati.`).

## Overrides of COMMON

* **Layout** (COMMON: one form, buttons and one grid): four tabs; the form and `Novi` / `Snimi` / `Briši` are on `Unos` only, the other tabs are read-only lists loaded by a date or a supplier, `Spisak dnevnih isplata` with its own `Briši`.
* **Grid headers** (COMMON: green main grids, red detail grids): all four grids have red headers, so the screen looks the same on every tab.
* **Printing** (COMMON: printed list of the grid): `Štampaj` prints the company report of the active tab.

## Differences from the Old App

* `Novi` / `Briši` on `Unos` besides `Snimi`, and clicking a row opens it for editing (the old app could only add).
* `Uvoz isplata` replaces the broken `Button`.
* The old `Unos` grid showed the last entries; here it shows the selected supplier's payouts.
* All four grids have red headers (in the old app `Spisak svih isplata` was green).
* No `Otvori tabelu` buttons: the daily table opens on a calendar pick or Enter after typing a date, the supplier table on Enter or a 🔍 pick.
* A payout must be greater than 0 (the old app saved `0.00`).
