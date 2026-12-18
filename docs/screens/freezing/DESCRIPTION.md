# Freezing Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

A freezing (*zamrzavanje*) is one run of a freezing tunnel: when it was switched on and off, the temperatures, who did it, the thawing, and the pallets that were frozen in it. The screenshots next to this file show the old app (entry tab, list tab, printout).

## Identity

* Id / route: `freezing` / `#/freezing`. Opened by the `Zamrzavanje` home tile.
* Header icon: ❄️ (the same as the home tile). Title: `Zamrzavanje`.
* Toolbar: `Štampaj`, `Nazad`; on the `Listanje zamrzavanja` tab also `Brisanje` (red X) before them.
* Record name in messages: `Zamrzavanje` / `zamrzavanje` (neuter: `je sačuvano`, `je obrisano`).

## Tabs

`Unos zamrzavanja` (opens first) and `Listanje zamrzavanja` (`ScreenTabs`).

## Tab `Unos zamrzavanja`

Three parts side by side (the page scrolls sideways in a narrow window): the form, the `Formirane palete` grid, the `Dodaj` / `Skini` buttons, and the `Palete za zamrzavanje` grid.

### Form

Heading `Zamrzavanje`, then:

* `Broj tunela` – text, max 10, required. `Broj zamrzavanja` – whole number > 0, unique; a new freezing gets the next free number (highest + 1, `1` when there are none).
* Framed box `UKLJUČENJE`: `Datum uključenja` (`DateField`, required; today for a new freezing), `Vreme ukljucenja` (time, `h` after it), `Temperatura ukljucenja` (temperature, `C°` after it), `Ime i prezime` (text, max 50).
* Framed box `ISKLJUČENJE`: `Datum iskljucenja` (`DateField`, optional), `Vreme iskljucenja` (time, `h`), `Temperatura iskljucenja` (temperature, `C°`), `Ime i prezime` (text, max 50), `Temperatura robe C°` (three temperatures in a row).
* Framed box `OTAPANJE`: `Početak` (time, `h`), `Završetak` (time, `h`), `Temperatura` (temperature, `C°`), `Uključio`, `Isključio` (text, max 50).
* `Snimi` button under the form, the status message beside it.
* **Time** fields: `hh:mm`, 5 characters, may be empty. Leaving the field completes it: `8` → `08:00`, `830` → `08:30`, `8.30` / `8,30` → `08:30`. Anything else stays as typed so `Snimi` can report it.
* **Temperature** fields: like money (COMMON, Money: `0.00` in a new record, whole text selected on entering, two decimals on leaving or Enter), but they can be negative (`-18` → `-18.00`).

### Pallets

* **`Formirane palete`** (green grid, title above it): every pallet that is not on any freezing, by `Datum`, then in the order the pallets were made. Columns: `Broj paletnog lista` (125 px), `Datum` (80 px, `dd.mm.gggg`), `Artikli` (fills; the fruit), `Bruto` (85 px, `1,200.00`).
* **`Dodaj`** (→) moves the selected formed pallet onto the freezing in the form; **`Skini`** (←) moves the selected pallet of the freezing back. Both save at once (`Paleta je dodata.` / `Paleta je skinuta.`) and are disabled until the freezing is saved (`Najpre snimite zamrzavanje.` as their tooltip) and until a row is selected in their grid. Double-click / Enter on a row does the same as the button on its side.
* **`Palete za zamrzavanje`** (red detail grid): the pallets on the freezing in the form. Columns `Broj paletnog lista` (125 px), `Bruto` (100 px), `Gajbica` (85 px); totals row `Ukupno` with the sums of `Bruto` and `Gajbica`.
* **`Novo zamrzavanje`** (under the arrow buttons) clears the form for a new freezing (next number, today, temperatures `0.00`), empties `Palete za zamrzavanje` and puts the cursor in `Broj tunela`. When the screen opens the form is already new.

### Snimi checks, in this order (messages from Go)

1. `Unesite broj tunela.`
2. `Broj zamrzavanja mora biti ceo broj veći od nule.` / `Zamrzavanje sa brojem <n> već postoji.`
3. `Unesite ispravan datum uključenja.` / `Unesite ispravan datum isključenja.` (when typed but invalid)
4. `Datum isključenja ne može biti pre datuma uključenja.`
5. `Vreme uključenja` / `Vreme isključenja` / `Početak otapanja` / `Završetak otapanja` ` mora biti u obliku hh:mm.`
6. `<field> mora biti broj.` for a temperature that isn't a number (checked in the frontend): `Temperatura ukljucenja`, `Temperatura iskljucenja`, `Temperatura robe 1` / `2` / `3`, `Temperatura otapanja`.

Success: `Zamrzavanje je sačuvano.`; the freezing stays in the form, so pallets can be added. Not found: `Zamrzavanje ne postoji.`

## Tab `Listanje zamrzavanja`

* Left, title `Zamrzavanja`: every freezing, newest first (`Broj zamrzavanja` descending). Columns: `Broj` (60 px), `Tunel` (65 px), `Datum uključenja` (110 px), `Vreme uklj.` (75 px), `Temp.` (70 px, right, `-18.00`), `Uključio` (130 px), `Datum isklj.` (90 px), `Vreme isklj.` (75 px), `Temp.` (70 px), `Isključio` (130 px), `Otapanje` (90 px, start time), `Otapanje završetak` (105 px). It scrolls sideways.
* Right, title `Zamrznute palete` (red detail grid): the pallets of the selected freezing, columns and `Ukupno` totals as `Palete za zamrzavanje`.
* Double-click / Enter on a freezing opens it in `Unos zamrzavanja` to change it or its pallets.
* **`Brisanje`** deletes the selected freezing after `Obrisati zamrzavanje <broj>?`; its pallets go back to `Formirane palete`. Nothing selected: `Izaberite zamrzavanje u tabeli.` Success: `Zamrzavanje je obrisano.` If that freezing is open in `Unos zamrzavanja`, the form becomes a new one.
* Load error: `Zamrzavanja nisu učitana.`; pallets: `Palete nisu učitane.`
* Export names: `zamrzavanja` (XML root `freezings`, rows `freezing`), `palete` (root `pallets`, rows `pallet`).

## Generated Documents & Printouts

* **`Štampaj`** prints the freezing record (*Evidencija zamrzavanja*): on `Unos zamrzavanja` what the form shows (also before it is saved), on `Listanje zamrzavanja` the selected freezing (none: `Izaberite zamrzavanje u tabeli.`).
* Layout (A4 landscape, as the old printout): centered bold italic title `Evidencija zamrzavanja broj <broj> za dan: <Datum uključenja> i tunel <Broj tunela>`; then three framed boxes with a grey bold italic heading:
  * `Uključenje`: `Datum uključenja`, `Vreme uključenja` (boxed values), `Temperatura` (`-18.00 C°` boxed), `Uključio` on a line with the name in brackets under it.
  * `Isključenje`: the same with `Datum isključenja`, `Vreme isključenja`, `Isključio`, plus `Temp. robe [ C°]` with the three goods temperatures in boxes.
  * `Otapanje` (full width under them): `Početak`, `Završetak`, `Temperatura` on the left; `Uključio` and `Isključio` on lines with the names in brackets on the right.
  * An empty date prints as `__.__.____`, an empty time as `__:__`.
* No `*** Kraj izveštaja ***` (it's a record, not a list).

## Data & Rules

* Tables `freezings` (one row per freezing) and `pallets` (`freezing_id` = the freezing a pallet is on; empty = formed, not frozen). A pallet is on at most one freezing.
* `pallets` is owned by `Formiranje paleta` (`docs/screens/pallet-forming/`), which creates the pallets and fills them with receipt-note items; `Bruto` and `Gajbica` are computed from those items (net + packaging + the pallet's weight; received crates). A pallet on a freezing can't be changed or deleted there.
* Deleting a freezing releases its pallets.
* Sample data (`wails dev`): ~24 pallets (`SJ1`…, `MA1`…, `KU1`… — invented numbers) of several fruits over 2025–2026, filled with items from the sample receipt notes, with different pallet weights; 6 freezings in tunnels `1`, `2` and `3` over 2025–2026, some with pallets, one without, one with no switch-off yet, one with negative temperatures and thawing filled in; about 8 pallets not on any freezing.

## Overrides of COMMON

* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši` under the form): `Unos zamrzavanja` has only `Snimi` under the form and `Novo zamrzavanje` next to the pallet grids; deleting is the toolbar button `Brisanje` on `Listanje zamrzavanja`, as in the old app.
* **Printing** (COMMON: `Štampaj` prints the list): `Štampaj` prints one freezing's record, A4 landscape. The grids' `Print...` prints a grid as usual.
* **Grid totals label** (COMMON example `UKUPNO`): `Ukupno`, as in the old app.

## Differences from the Old App

* The old printout's title had an empty number and tunnel when printed from an empty form; here the form's values are printed.
* `Vreme isklj.` was `Vreme siklj.` in the old list header; `Datum isključenja` was `Datum isljučenja` on the printout.
* Double-click in `Listanje zamrzavanja` opening the freezing in `Unos zamrzavanja` is new.
