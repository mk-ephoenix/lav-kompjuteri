# Reports Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Written from the old app's screenshots in this folder; not built yet. `TODO`s are filled in once the screens they depend on exist.

## Identity

* Id / route: `reports` / `#/reports`. Opened by the home tile `Izveštaji`. The home menu `Izveštaji` has entries for the same reports (`Robni izveštaj`, `Finansijski izveštaj`, `Kartica dobavljača`, `Stanje dobavljača`, `Pregled zaduženja ambalaže`, `Sumarni izveštaj` › `Količina otkupljenog voća` / `Vrednost otkupljenog voća` / `Isplaćeno do sada`). `Pregled zaduženja ambalaže` is only in the top menu (no button here, no screenshot): a separate report, described when it is built. A main report entry opens this screen with that report already chosen (its bubble open, as in the old app). A `Sumarni izveštaj` entry opens this screen and at once the print page (system print dialog) of its printout, as in the old app; after printing (or cancelling) the app goes back to the home screen, since the user never opened Izveštaji: `Količina otkupljenog voća` prints `Primljene količine po vrsti voća u kg.`, `Vrednost otkupljenog voća` prints `Vrednost primljenih količina po vrsti voća u din.`, `Isplaćeno do sada` prints `Ukupno isplaćeno dinara`, all three for all suppliers from all purchase points, all time. The entry `Količine po cenama` opens the sub-screen `Količine po otkupnim cenama`; its `Nazad` then goes back to the home screen, not to this screen's menu.
* Header icon: a bar chart over a building (old app). Title: `Izveštaji`.
* Toolbar: `Štampaj`, `Nazad`.
* No records, no form and no grid of its own: the screen is a menu of reports. Every report is read-only.

## Layout

* **Main reports** (top, in a rounded panel): four large buttons with an icon on the left, one under another:
  * `Robni izveštaj` (cherries)
  * `Finansijski izveštaj` (safe)
  * `Kartica dobavljača` (card with a photo)
  * `Stanje dobavljača` (farmer)
* Clicking one of the first three opens a **speech-bubble panel** to the right of the buttons, pointing at the button, with that report's parameters. `Štampaj` then prints that report. `Stanje dobavljača` has no parameters.
* **Summary reports** (bottom): a large Σ picture on the left and five wide buttons, each with a small icon:
  * `Otkupljene količine po proizvodjačima i vrstama voća` (kg weight)
  * `Otkupna vrednost po proizvodjačima i vrstama voća` (cash register)
  * `Isplaćeni iznosi po proizvodjačima i vrstama isplate` (coins)
  * `Otkupljene količine po proizvodjačima i trenutnim cenama` (bar chart)
  * `Otkupljene količine u periodu` (calendar)
* In the old app the summary buttons open their own windows; here they are sub-screens (see [Summary reports](#summary-reports)).
* `Štampaj` with no main report chosen: `Izaberite izveštaj.`

## Main reports

### `Robni izveštaj`

* **Parameters** (bubble): `Od` / `do` dates (COMMON date fields), radio `Poljoprivrednici` / `Firme`, dropdown `Otkupno mesto` (purchase points).
* **Printout** (company report): title `Otkup za period:` with the underlined range `03.01.2021 - 18.12.2026`.
  * One row per receipt note item in the period, for the chosen purchase point and supplier kind, ordered by date.
  * Columns: `Br. dok.`, `Datum`, `Naziv` (`<fruit>,<supplier name>,<place>`), `Bruto:`, `Neto:`, `Tip gajbe` (packaging), `Gajbi -` (crates issued), `Gajbi +` (crates received).
  * A totals row under `Bruto:` / `Neto:` and `Gajbi -` / `Gajbi +`.
  * Then a packaging table: `Ambalaža` (`1.Gajba 6/1`, numbered), `Izdato`, `Vraćeno`, `SALDO` (= `Vraćeno` − `Izdato`).
  * Signature: `M.P.` and `(dokument obradio)`.
* `Poljoprivrednici` / `Firme`: a supplier with a `PIB` is a registered legal entity (`Firme`); one without a `PIB` is a farmer (`Poljoprivrednici`), with or without a `BPG` (Broj poljoprivrednog gazdinstva). Used the same way wherever these radio buttons appear.
* `Gajbi -` / `Gajbi +` are new + old crates together.

### `Finansijski izveštaj`

* **Parameters** (bubble): `Od` / `do`.
* **Printout:** title `Finansijski izveštaj zaduženja za period:` with the underlined range. The same table as `Prijemni list`'s `Štampaj spisak` (`Finansijski izveštaj zaduženja za dan:`), but for a period:
  * one row per receipt note, by date then number
  * columns `Broj`, `Datum`, `Osnovica`, `Stopa`, `Pdv`, `Ukupno`
  * `Ukupno:` row with the sums of `Osnovica`, `Pdv`, `Ukupno`
  * signature `(dokument obradio)`
* TODO: all purchase points (like the daily report), or a purchase point to choose?

### `Kartica dobavljača`

* **Parameters** (bubble): `Sifra` + `🔍` (supplier lookup, COMMON), the supplier's name under it (blue bold italic), `Od` / `do`.
* **Printout:** title `Kartica dobavljača`, with the rounded supplier box on the right (code, name bold italic, place, `Br.reš:`), as in `Isplate`'s supplier report. Three sections, each a heading in bold italic:
  * `Lista predatih artikala` – the supplier's receipt note items in the period
  * `Lista ambalaže` – crates received / issued
  * `Lista isplata` – payouts in the period
  * then `*** Kraj izveštaja ***`
* The lists (the old screenshot's supplier had no data; columns follow the matching reports of other screens), all for the period:
  * `Lista predatih artikala`: one row per receipt note item, by date: `Br. dok.`, `Datum`, `Artikl`, `Bruto`, `Neto`, `Cena`, `Osnovica`, `Pdv`, `Ukupno`; sums row.
  * `Lista ambalaže`: one row per packaging: `Ambalaža`, `Izdato`, `Vraćeno`, `SALDO` (as in `Robni izveštaj`).
  * `Lista isplata`: as `Isplate`' supplier report: `Datum`, `Isplaćeni iznos`, `Tip isplate`, `Tekuci racun`, `Broj priznanice`, `Napomena`; sum, and the four lines `Ukupan dinarski deo:` / `Ukupan žiralni deo:` / `Ukupan robni deo:` / `Razlika u ceni:`.
  * Closing lines as on the printed receipt note: `Ukupna vrednost predate robe:`, `Ukupno finansijsko/robno razduženje:`, and the balance.
  * An empty list keeps its heading (as in the old app).

### `Stanje dobavljača`

* No parameters: clicking it chooses it, `Štampaj` prints.
* **Printout:** title `Pregled stanja sa dobavljačima`.
  * One row per supplier, all suppliers, ordered by name.
  * Columns: `Sifra dobavlj` (header on two lines), `Ime i prezime`, `Vrednost primljene robe`, `Uplaćeni iznos`, `Stanje`.
  * Values as `GetSupplierBalance` computes them: goods value with VAT, paid (all four payout types), and balance.
  * A totals box under the three amount columns, then `*** Kraj izveštaja ***`.
* Suppliers with all zeros are left out, unless the checkbox `Prikaži i dobavljače bez prometa` (off by default, new) is ticked. The old list was 55 pages, mostly zero rows.

## Summary reports

Each opens a sub-screen in the same window, with the usual header (title = the button's label), `Štampaj` and `Nazad` (back to `Izveštaji`; to the home screen when the sub-screen was opened from the top menu, see Identity). They are sub-screens (routes such as `#/reports/quantities`), not dialogs.

### `Otkupljene količine po proizvodjačima i vrstama voća`

* **Bar:** `Otkupno mesto` dropdown, checkbox `Štampati sve dobavljače`, button `Štampa`.
* **Grid** (a pivot): one row per supplier who delivered (supplier name in a grey first column), one column per fruit (fruit name as header), then `Ukupno kg`. A fruit column is 125 px; a longer fruit name follows COMMON's header label rule (wider column or a third line). The sample fruits `Smrznuta malina Vilamet rolend` (wider column) and `Smrznuta kupina bez peteljke prve klase` (three lines) show both cases. Cells are net kg, empty when 0. A fixed bottom row `Ukupno za vrstu` holds the column sums (COMMON totals row). Alternate rows are shaded.
* **Printout** `Primljene količine po vrsti voća u kg.`:
  * `Štampati sve dobavljače` not ticked: only the chosen purchase point (as the grid)
  * ticked: all suppliers from all purchase points
  * all fruit columns fitted on the page width (the old unticked printout split wide tables over pages, which isn't kept), first column header `Ime i prezime`, last `Ukupno (kg)`, sums row, `*** Kraj izveštaja ***`
* No period: all time.

### `Otkupna vrednost po proizvodjačima i vrstama voća`

* The same sub-screen and pivot as the quantities report (`Otkupno mesto`, `Štampati sve dobavljače`, `Štampa`), but each cell is the **value in dinars (RSD)** of that fruit from that supplier (`Ukupno` with VAT, as on the receipt notes), the last column the supplier's total of all fruit, and `Ukupno za vrstu` each fruit's total plus the grand total.
* **Printout** `Vrednost primljenih količina po vrsti voća u din.`: laid out like the quantities printout (same `Štampati sve dobavljače` rule), cells in dinars, last column `Ukupno (din)`.
* The old button printed `Pregled stanja sa dobavljačima` instead (an old-app bug).

### `Isplaćeni iznosi po proizvodjačima i vrstama isplate`

* No sub-screen and no parameters: the button (and the menu entry `Isplaćeno do sada`) opens the printout at once, all time, all purchase points.
* **Printout** `Ukupno isplaćeno dinara`:
  * one row per supplier with payouts
  * columns `Ime i prezime`, `Žiralno`, `Robno`, `Gotovina`, `Razlika u ceni`, `Ukupno` (the old printout had only `Žiralno` and `Robno`; our payouts have four types)
  * a sums row, then `Stavki:` with the row count, then `*** Kraj izveštaja ***` (COMMON, Printing; the old printout had none)

### `Otkupljene količine po proizvodjačima i trenutnim cenama`

* Sub-screen titled `Količine po otkupnim cenama`.
* **Grid** grouped by supplier (COMMON, Grid, Row groups): a group heading `<NAME> (<code>)` (dark red bold italic) with its `−` / `+` button, groups expanded at start and ordered by supplier name; under it one row per fruit and price the supplier was paid. Columns `Art.ID`, `Artikl`, `Cena`, `Kol` (the supplier is only in the heading).
* **Printout** `Otkupljene količine po cenama`: columns `Sifra`, `Dobavljac` (bold, only on the supplier's first row), `Artikl` (italic), `Cena`, `Kol`; `*** Kraj izveštaja ***`. (The old printout shows `++++` for some codes: a bug.)
* No period or purchase point: all time. `Štampaj` prints all suppliers, collapsed or not.

### `Otkupljene količine u periodu`

* **Bar:** `Od datuma` / `Do datuma` (COMMON date fields), radio `Poljoprivrednici` / `Firme`, dropdown `Otkupno mesto`, buttons `Prikaži` and `Štampa`.
* **Grid** (results grid, COMMON), one row per fruit:
  * columns `Naziv`, `Bruto količina`, `Neto količina`, `Osnovica`, `PDV`, `Ukupno`
  * `Osnovica` = net × price, `PDV` and `Ukupno` as on the receipt notes
* **Printout:** title `Otkupljene količine u periodu od 16.01.2020 do 18.12.2026` with the print date on the right; the table and a sums row.

## Data & Rules

* Everything comes from data other screens own: receipt notes and their items (`Prijemni list`), suppliers (`Dobavljači`), fruits (`Voće`), packaging (`Ambalaža`), purchase points (`Otkupno mesto`), payouts (`Isplate`). Nothing is saved here.
* Amounts are computed per item the way `Prijemni list` and `GetSupplierBalance` do: `base = round(net × price, 2)`, `vat = round(base × rate / 100, 2)`, `total = base + vat`.
* Periods (`Od` / `do`) follow COMMON, Date range: `Štampaj` / `Prikaži` check them (the old app silently did nothing; the dates in the old screenshots were typed in to get data).
* New Go bindings, one per report, computed in Go from the same per-item amounts as `DailyReceiptReport` (`itemAmounts`), not in SQL, so rounding matches.

## UI preview notes

Layout choices the preview made where this description is silent (confirm or change when implementing):

* The status line of the menu sits centered between the main panel and the summary buttons.
* Each main report keeps its own `Od` / `do` (the old screenshots show different periods per bubble); `Poljoprivrednici` / `Firme` starts on `Poljoprivrednici`, `Otkupno mesto` on the first purchase point.
* The chosen main button stays pressed (darker blue) while its bubble is open.
* The bubble's tail points at the chosen button; `Robni izveštaj`'s bubble starts at the top of the panel because it is taller than the button.
* The pivot's first column is headed `Ime i prezime` (empty in the old grid, named as on the printout) so the right-click menu's `Select columns...` and the search can name it.
* `Otkupljene količine u periodu`: the grid is empty until `Prikaži` and has no totals row (the sums are on the printout only).
* An unreadable date in `Prikaži` shows `Unesite ispravan datum.`
* Every printout with an old screenshot prints the sample rows (COMMON, UI Previews): the four main reports (`Štampaj` with the chosen report and its parameters; `Kartica dobavljača` needs a known supplier code, else `Izaberite dobavljača.`; an unreadable date gives `Unesite ispravan datum.`), the `Sumarni izveštaj` menu entries, the `Isplaćeni iznosi…` button, the pivots' `Štampa` and `Štampaj` (ticked `Štampati sve dobavljače`: all purchase points; else the chosen one), `Količine po otkupnim cenama`' `Štampaj` and `Otkupljene količine u periodu`' `Štampa` / `Štampaj` (its period, kind and point as set, `Prikaži` not needed). The grids' `Print...` show `Još nije urađeno.`; `Štampaj` with no report chosen does too (when implemented: `Izaberite izveštaj.`).
* Printouts as built: totals rows start with `Ukupno:` (company report template). `Robni izveštaj` puts `*** Kraj izveštaja ***` after the packaging table, then `M.P.` and the signature. `Kartica dobavljača` shows `Br.reš:` empty (sample suppliers have no decision number); each list is a bordered table with its sums, an empty list only its heading; `Lista isplata` is followed by the four payout-type lines; the closing lines end with `Trenutno stanje prema dobavljaču:` (with `+` when positive, as on the printed receipt note). `Otkupljene količine u periodu` has no company block (as in the old printout), the print date `dd/mm/yyyy` right of the title. Sample receipt notes: one per supplier, day and purchase point, numbered from `9501` by date; crates per item computed from the gross mass, some with none issued.
* The two pivot printouts print A4 landscape with every column on one page width (twelve columns with all purchase points: `Ime i prezime`, the ten sample fruits, `Ukupno`; checked, they fit), the header labels in small type; the sums row starts with `Ukupno:` (company report template; the old one had an empty cell).

## Overrides of COMMON

* **Layout** (COMMON: form, action buttons and grid): a menu of report buttons with parameter bubbles; no records are edited.
* **Printing** (COMMON: printed list of the grid): `Štampaj` prints the chosen report.

## Differences from the Old App

* The summary reports open as sub-screens in the same window, not as separate windows (Wails has one window).
* Dates use the COMMON date field.
* `Od` after `do` gives a message instead of doing nothing.
* Fix the old bugs: document numbers printed as `5,740` (thousands separator on a number), `++++` instead of codes, `Stanje` without decimals, and `Otkupna vrednost…` printing the balance report.
* VAT `Stopa` comes from the items (10 % today); the old printouts show 8 %.
