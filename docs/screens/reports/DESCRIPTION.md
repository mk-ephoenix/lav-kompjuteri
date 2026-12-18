# Reports Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Written from the old app's screenshots in this folder; not built yet. `TODO`s are filled in once the screens they depend on exist.

## Identity

* Id / route: `reports` / `#/reports`. Opened by the home tile `Izveštaji`. The home menu `Izveštaji` has entries for the same reports (`Robni izveštaj`, `Finansijski izveštaj`, `Kartica dobavljača`, `Stanje dobavljača`, `Pregled zaduženja ambalaže`, `Sumarni izveštaj` › `Količina otkupljenog voća` / `Vrednost otkupljenog voća` / `Isplaćeno do sada`). `Pregled zaduženja ambalaže` is only in the top menu (no button here, no screenshot): a separate report, described when it is built. A menu entry opens this screen with that report already chosen (its bubble open, as in the old app); a `Sumarni izveštaj` entry opens its sub-screen.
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
* TODO: what `Štampaj` does when no main report is chosen (nothing, or a message such as `Izaberite izveštaj.`).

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
* TODO: are `Gajbi -` / `Gajbi +` new + old crates together?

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
* TODO: leave out suppliers with all zeros? The old list is 55 pages, mostly zero rows.

## Summary reports

Each opens a sub-screen in the same window, with the usual header (title = the button's label), `Štampaj` and `Nazad` (back to `Izveštaji`). TODO: confirm sub-screens (routes such as `#/reports/quantities`) rather than dialogs.

### `Otkupljene količine po proizvodjačima i vrstama voća`

* **Bar:** `Otkupno mesto` dropdown, checkbox `Štampati sve dobavljače`, button `Štampa`.
* **Grid** (a pivot): one row per supplier who delivered (supplier name in a grey first column), one column per fruit (fruit name as header), then `Ukupno kg`. Cells are net kg, empty when 0. A fixed bottom row `Ukupno za vrstu` holds the column sums (COMMON totals row). Alternate rows are shaded.
* **Printout** `Primljene količine po vrsti voća u kg.`:
  * `Štampati sve dobavljače` not ticked: only the chosen purchase point (as the grid)
  * ticked: all suppliers from all purchase points
  * all fruit columns fitted on the page width (the old unticked printout split wide tables over pages, which isn't kept), first column header `Ime i prezime`, last `Ukupno (kg)`, sums row, `*** Kraj izveštaja ***`
* No period: all time.

### `Otkupna vrednost po proizvodjačima i vrstama voća`

* The same sub-screen and pivot as the quantities report (`Otkupno mesto`, `Štampati sve dobavljače`, `Štampa`), but each cell is the **value in dinars (RSD)** of that fruit from that supplier (`Ukupno` with VAT, as on the receipt notes), the last column the supplier's total of all fruit, and `Ukupno za vrstu` each fruit's total plus the grand total.
* Printout title: TODO (e.g. `Otkupna vrednost po vrsti voća u dinarima`).
* The old button printed `Pregled stanja sa dobavljačima` instead (an old-app bug).

### `Isplaćeni iznosi po proizvodjačima i vrstama isplate`

* No sub-screen and no parameters: the button opens the printout at once, all time, all purchase points.
* **Printout** `Ukupno isplaćeno dinara`:
  * one row per supplier with payouts
  * columns `Ime i prezime`, `Žiralno`, `Robno`, `Gotovina`, `Razlika u ceni`, `Ukupno` (the old printout had only `Žiralno` and `Robno`; our payouts have four types)
  * a sums row, then `Stavki:` with the row count

### `Otkupljene količine po proizvodjačima i trenutnim cenama`

* Sub-screen titled `Količine po otkupnim cenama`.
* **Grid** grouped by supplier: a group heading `<NAME> (<code>)` (dark red bold italic, collapsible `−`), then one row per fruit and price the supplier was paid. Columns `Art.ID`, `Artikl`, `Cena`, `Kol`.
* **Printout** `Otkupljene količine po cenama`: columns `Sifra`, `Dobavljac` (bold, only on the supplier's first row), `Artikl` (italic), `Cena`, `Kol`; `*** Kraj izveštaja ***`. (The old printout shows `++++` for some codes: a bug.)
* No period or purchase point: all time. `Štampaj` prints all suppliers. Collapsible groups need a grouping feature in `DataGrid`; a flat grid with the supplier on each row would also work.

### `Otkupljene količine u periodu`

* **Bar:** `Od datuma` / `Do datuma` (COMMON date fields), radio `Poljoprivrednici` / `Firme`, dropdown `Otkupno mesto`, buttons `Prikaži` and `Štampa`.
* **Grid** (dark header in the old app), one row per fruit:
  * columns `Naziv`, `Bruto količina`, `Neto količina`, `Osnovica`, `PDV`, `Ukupno`
  * `Osnovica` = net × price, `PDV` and `Ukupno` as on the receipt notes
* **Printout:** title `Otkupljene količine u periodu od 16.01.2020 do 18.12.2026` with the print date on the right; the table and a sums row.

## Data & Rules

* Everything comes from data other screens own: receipt notes and their items (`Prijemni list`), suppliers (`Dobavljači`), fruits (`Voće`), packaging (`Ambalaža`), purchase points (`Otkupno mesto`), payouts (`Isplate`). Nothing is saved here.
* Amounts are computed per item the way `Prijemni list` and `GetSupplierBalance` do: `base = round(net × price, 2)`, `vat = round(base × rate / 100, 2)`, `total = base + vat`.
* `Od` must not be after `do`: `Štampaj` / `Prikaži` then show `Datum od ne može biti posle datuma do.` (the old app silently did nothing).
* Default period: 1 January of the current year to today (the dates in the old screenshots were typed in to get data; this default is our choice).
* New Go bindings (one per report), computed in SQL; TODO when implementing.

## Overrides of COMMON

* **Layout** (COMMON: form, action buttons and grid): a menu of report buttons with parameter bubbles; no records are edited.
* **Printing** (COMMON: printed list of the grid): `Štampaj` prints the chosen report.

## Differences from the Old App

* The summary reports open as sub-screens in the same window, not as separate windows (Wails has one window).
* Dates use the COMMON date field.
* `Od` after `do` gives a message instead of doing nothing.
* Fix the old bugs: document numbers printed as `5,740` (thousands separator on a number), `++++` instead of codes, `Stanje` without decimals, and `Otkupna vrednost…` printing the balance report.
* VAT `Stopa` comes from the items (10 % today); the old printouts show 8 %.
