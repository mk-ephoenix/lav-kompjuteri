# Turnover Ledger Screen (KEP)

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

KEP = *Knjiga evidencije prometa* (turnover ledger): per purchase point, a dated list of postings with a debit (`Zaduzenje`) and a credit (`Razduzenje`), printed as the official book for a period. The screenshots next to this file show the old app.

## Identity

* Id / route: `turnover-ledger` / `#/turnover-ledger`. Opened by the `KEP` home tile.
* Header icon: 📕 (the same as the home tile). Title: `Knjiga evidencije prometa`.
* Toolbar: `Štampaj`, `Nazad`.
* Record name in messages: `Knjiženje` / `knjiženje` (neuter: `je sačuvano`, `je obrisano`).

## Form Panel

Left column, top to bottom: `Otkupno mesto`, `Opis knjizenja`, `Zaduzenje`, `Razduzenje`. Right: `Datum knjizenja` on the first row; the checkbox box beside `Zaduzenje` / `Razduzenje`.

* `Otkupno mesto` – dropdown of the purchase points (`Otkupno mesto` screen), by `Sifra`; the first one is selected when the screen opens. It chooses **whose ledger** is shown: changing it reloads the grid with that point's entries and clears the form. New entries are saved for it. No purchase points: the dropdown is empty and the message `Najpre unesite otkupno mesto.` is shown; `Novi` / `Snimi` / `Briši` / `Štampaj` stay disabled.
* `Datum knjizenja` – `DateField` (COMMON, Dates). Today for a new entry.
* `Opis knjizenja` – multi-line text, max 200 characters, the full width of the panel (3 lines high).
* `Zaduzenje`, `Razduzenje` – money (COMMON, Money), 160 px.
* `Automatska obrada podataka za KEP` – checkbox in a thin framed box. Ticked: `Opis knjizenja`, `Zaduzenje` and `Razduzenje` are locked (grey) and are filled in by `Snimi` from the receipt notes (see Data & Rules). Unticked: they are typed by hand.

## Action Buttons

* `Novi`: `Opis knjizenja` empty, `Zaduzenje` / `Razduzenje` `0.00`, `Datum knjizenja` today, checkbox unticked, the purchase point unchanged; cursor in `Opis knjizenja`.
* `Snimi` checks, in this order (messages come from Go):
  1. `Izaberite otkupno mesto.`
  2. `Unesite ispravan datum.`
  3. Manual entry: `Unesite opis knjiženja.` / `Opis knjiženja može imati najviše 200 znakova.` / `Zaduženje mora biti broj veći ili jednak nuli.` / `Razduženje mora biti broj veći ili jednak nuli.` / `Unesite zaduženje ili razduženje.` (both 0 or empty).
  4. Automatic entry: `Nema prijemnih listova za taj datum i otkupno mesto.` / `Prijemni listovi za taj datum nemaju stavke.` / `Knjiženje za taj datum je već automatski obrađeno.`
* Messages: `Knjiženje je sačuvano.`, `Obrisati knjiženje <dd.mm.gggg> <Opis knjizenja>?`, `Izaberite knjiženje u tabeli.`, `Knjiženje je obrisano.`
* Not found: `Knjiženje ne postoji.`

## Grid

* The selected purchase point's entries. Default order: by `Datum knjizenja`, then in the order they were entered (oldest first, like a book).
* Columns:

  | Label | Field | Width | Align / format |
  |---|---|---|---|
  | `Datum knjizenja` | `date` | 100 px | `dd.mm.gggg`, sorts by date |
  | `Opis knjizenja` | `description` | fills | left |
  | `Zaduzenje` | `debit` | 135 px | right, `1,200.00` |
  | `Razduzenje` | `credit` | 145 px | right, `1,200.00` |

* Totals row: `Ukupno:` under `Datum knjizenja`, the sums of `Zaduzenje` and `Razduzenje` under their columns.
* Export file name: `kep` (XML: root `turnoverLedger`, rows `entry`).
* Grid label (for screen readers): `Knjiženja`.
* Load error: `Knjiženja nisu učitana.`

## Generated Documents & Printouts

* **`Štampaj`** opens the dialog `Selekcija parametara za štampanje KEPU knjige` over the screen: `Od datuma` and `Do datuma` (COMMON, Date range; the message shows in the dialog), buttons `Stampa` and `Nazad` (Escape = `Nazad`). `Stampa` closes the dialog and prints.
* **KEP printout** (the selected purchase point, entries from `Od datuma` to `Do datuma`, in the grid's default order):
  * Title, left, large bold capitals: `KNJIGA EVIDENCIJE PROMETA ZA <year> GODINU`; `<year>` is the year of the period (`2026`), or `<year of Od datuma>-<year of Do datuma>` when the period spans several years (`2015-2026`), over a rule.
  * Left: `Odgovorno lice:` with an empty line to sign on; `Prodajni objekat:` and the purchase point's name. Right: `Z.A. FRUIT d.o.o.`, `14000 Valjevo`, `Branka Miljkovica 8/A`, `PIB: 100076813` (from `utils/appInfo.ts`).
  * Table with black borders and a grey header row (repeated on every page): `Redni broj` (1, 2, 3, … within the printout), `Datum knjizenja`, `Opis knjizenja`, `Zaduzenje`, `Razduzenje`.
  * First row, bold: `Promet do: <dd/mm/gggg, the day before Od datuma>` with the sums of all entries before `Od datuma` in grey boxes (the carry-over; `0.00` when there are none).
  * Last row, bold: `UKUPNO ZA DOKUMENT:` with carry-over + the period's sums in grey boxes.
  * `Strana: <n>` at the bottom right of every page.

## Data & Rules

* Stored in table `turnover_ledger`; each entry belongs to one purchase point (a point with entries can't be deleted: `Otkupno mesto ima prijemne listove ili knjiženja u KEP-u i ne može se obrisati.`).
* **Manual entry:** `Opis knjizenja` required (trimmed); `Zaduzenje` and `Razduzenje` ≥ 0, rounded to 2 decimals, not both 0.
* **Automatic entry** (`Automatska obrada podataka za KEP` ticked): `Snimi` computes it from the receipt notes (`Prijemni list`) with that date and purchase point: `Zaduzenje` = their total value with VAT (the same per-item amounts as the daily report and the supplier balance), `Razduzenje` = 0, `Opis knjizenja` = `Otkup po prijemnom listu <broj>` (one note) or `Otkup po prijemnim listovima <first> – <last>` (several). One automatic entry per purchase point and day. Saving an automatic entry again recomputes it, so after a receipt note changes, open the entry and press `Snimi`. Unticking it turns it into a manual entry with the values shown.
* Sample data (`wails dev` only): entries for several purchase points over 2021–2026 (one point has none), manual debits and credits and automatic entries computed from the sample receipt notes.

## Overrides of COMMON

* **Printing** (COMMON: `Štampaj` prints the whole list in the company report layout, ending with `*** Kraj izveštaja ***`): `Štampaj` first asks for the period, and the printout has the old KEP layout above (carry-over row, `UKUPNO ZA DOKUMENT:`, `Strana: n`) without `*** Kraj izveštaja ***`. The grid's `Print...` prints the grid as usual.
* **Grid totals label** (COMMON example: `UKUPNO`): `Ukupno:`, as in the old app.
* **Grid color** (COMMON: a main grid has a green header): the entries grid has a dark header, as in the old app.

## Differences from the Old App

* The second date in the print dialog was also labelled `Od datuma`; it is `Do datuma` now.
* The old form showed `Otkupno mesto` and the posting fields greyed out; here the purchase point can be changed (it chooses the ledger) and the fields are editable unless the entry is automatic.
* The old printout title showed a year unrelated to the chosen dates (`ZA 2021 GODINU` for 2017–2026) and `Promet do:` with the end date; here it is the period's year, or its first and last year (`2015-2026`), and `Promet do:` is the carry-over up to the day before `Od datuma`.
* Messages are new (COMMON, Differences).
