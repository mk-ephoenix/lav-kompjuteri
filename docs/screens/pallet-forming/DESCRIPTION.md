# Pallet Forming Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

A pallet sheet (*paletni list*) is one pallet of one fruit, filled with receipt-note items (the crates bought from suppliers). Its weights are worked out from those items. The pallets made here are the ones `Zamrzavanje` freezes. The screenshots next to this file show the old app (entry tab empty and filled, list tab, settings tab, printout).

## Identity

* Id / route: `pallet-forming` / `#/pallet-forming`. Opened by the `Formiranje paleta` home tile.
* Header icon: the home tile's pallet drawing. Title: `Formiranje paleta`.
* Toolbar: `Štampaj` / `paletni list`, `Nazad`.
* Record name in messages: `Paletni list` / `paletni list` (masculine: `je sačuvan`, `je obrisan`).

## Tabs

`Unos podataka` (opens first), `Listanje paletnih listova`, `Podešavanje` (`ScreenTabs`).

## Tab `Unos podataka`

### Left panel (the pallet sheet)

* `Na osnovu vrste voća menjaj broj paletnog lista` – checkbox (blue italic label), ticked at start; remembered in the settings (`pallet.numberByFruit`).
* `Vrsta voća` – dropdown of the fruits (`Voće`), by name; the first one at start. On a created sheet it can be changed only while the sheet has no items (otherwise disabled, tooltip `Paletni list ima stavke, pa se vrsta voća ne može promeniti.`); the grids switch to the new fruit once it is saved.
* `Broj paletnog lista` (bold label) – text, max 20, required, unique. Proposed whenever the fruit or the checkbox changes while the sheet is new (never for a created sheet, even when its fruit changes):
  * ticked: a prefix from the fruit's name – the first letters of its first two words in capitals without diacritics (`Sveža jagoda bez peteljke` → `SJ`), or the first letter and `_` for a one-word name (`Brkati` → `B_`);
  * unticked: `Početni tekst u broju paletnog lista` from `Podešavanje` (`SK`); when that is empty the field is cleared and `Unesite početni tekst broja paletnog lista u Podešavanju.` is shown;
  * then the next number for that prefix: the highest number after it among all pallet sheets + 1 (`SJ3` exists → `SJ4`; none → `SJ1`). Numbers are compared without regard to capitals (`sj4` = `SJ4`).
* `Datum` – `DateField`, today.
* `Težina palete` – money-style number (COMMON, Money), `Kg` after it: the empty pallet's weight.
* `Broj gajbica` (`Kom`) and `Bruto težina` (`Kg`) – read-only, grey: the sheet's crates and gross mass (see Data & Rules), updated after every `Dodaj` / `Skini`.
* `Kreiraj paletni list` – large green checkmark button with its label under it: saves the new sheet. Once the sheet exists (created here or opened from the list) the button is `Snimi paletni list` and saves the changed number, date, pallet weight (and fruit, see above); the panel stays editable and the sheet can be filled. Enter in a panel field = the button. Checks, in this order (both buttons): `Izaberite vrstu voća.`, `Unesite broj paletnog lista.`, `Paletni list sa brojem <broj> već postoji.`, `Unesite ispravan datum.`, `Težina palete mora biti broj veći ili jednak nuli.` Success: `Paletni list je sačuvan.`; the sheet is updated in place (also its row on the list tab).
* A sheet on a freezing: the whole panel is disabled, tooltip `Paletni list je na zamrzavanju <broj> i ne može se menjati.` (only `Novi paletni list` works).
* `Novi paletni list` (page icon, at the bottom) – clears the panel for a new sheet (same fruit, number proposed again, today, `0.00`) and empties the sheet's grid.

### `Popuni paletni list` (title over the grids)

* **Receipt notes** (green grid, left): the notes that still have an item of the sheet's fruit that is on no pallet, newest first (date, then number). Columns: `Broj otk. lista` (90 px, right), `Datum` (75 px), `Dobavljac` (fills). Before the sheet is created it uses the fruit chosen in `Vrsta voća`.
* **Items** (dark grid, see Overrides; at the bottom, under the arrow `Izaberi stavku otkupnog lista`): the selected note's items of that fruit that are on no pallet. Columns: `Naziv` (fills; the fruit), `Cena`, `Bruto`, `Neto` (75 px each, `1,200.00`), `Ambalaza` (140 px), `Primljeno` (95 px), `Izdato` (75 px) (whole numbers), `Datum` (80 px).
* **`Dodaj`** (→) puts the selected item (from the items grid) on the sheet; **`Skini`** (←) takes the selected row of the sheet off (COMMON, Moving Rows Between Two Grids): `Stavka je dodata.` / `Stavka je skinuta.`, tooltip `Najpre kreirajte paletni list.` (the sheet is saved with `Kreiraj paletni list`); also disabled while the sheet is on a freezing.
* **The sheet** (red grid, right): its items, in the order they were added. Columns: `Broj otk.lista` (95 px), `Dobavljač` (fills), `Neto` (85 px, `1,200.00`), `Gajbi` (70 px, whole number); totals row `Ukupno` with the sums of `Neto` and `Gajbi`.
* An item is on at most one pallet sheet. After `Dodaj` it leaves the items grid (and its note leaves the notes grid when it has no other free item of that fruit); `Skini` brings it back.
* A sheet on a freezing can't be changed: `Paletni list je na zamrzavanju <broj> i ne može se menjati.`

## Tab `Listanje paletnih listova`

* Left (green grid): every pallet sheet, newest first (date, then the order they were made). Columns: `Broj pal. lista` (90 px), `Datum` (80 px), `Artikl` (fills; the fruit), `Masa palete` (85 px), `Masa ambalaze` (105 px), `Masa robe` (75 px), `UKUPNO` (90 px) (right, `1,200.00`); totals row `ZBIR` with the sums of the four masses.
* Right (red detail grid): the selected sheet's items. Columns: `Dobavljač` (fills), `Količina` (85 px, the net mass), `Kol. ambalaze` (105 px, crates), `Otkupni list` (85 px, the note's number).
* Double-click / Enter on a sheet opens it in `Unos podataka` (its fields in the panel, its items on the right) to add or take off items.
* **`Briši paletni list`** (red X, under the left grid) deletes the selected sheet after `Obrisati paletni list <broj>?`; its items become free again. Nothing selected: `Izaberite paletni list u tabeli.` On a freezing: `Paletni list je na zamrzavanju <broj> i ne može se obrisati.` Success: `Paletni list je obrisan.` If the sheet is open in `Unos podataka`, that tab starts a new one.
* Load errors: `Paletni listovi nisu učitani.`, `Stavke nisu učitane.`; export names `paletni-listovi` (XML root `pallets`, rows `pallet`) and `stavke-paletnog-lista` (root `palletItems`, rows `item`).

## Tab `Podešavanje`

Company settings, as in the old app (one centered column, label left, value, unit right), saved with `Snimi` under them into the app settings:

| Label | Key | Default | Unit / rule |
|---|---|---|---|
| `Rešenje` | `company.decisionNumber` | empty | text, max 40 |
| `Poreska stopa` | `tax.rate` | `8` | `%`, number ≥ 0 |
| `Poreska stopa firme` | `tax.companyRate` | `10` | `%`, number ≥ 0 |
| `Rok isplate` | `payment.days` | `60` | `dana`, whole number ≥ 0 |
| `Cena gajbe 1` | `crate.price1` | `300` | `dinara`, number ≥ 0 |
| `Cena gajbe 2` | `crate.price2` | `500` | `dinara`, number ≥ 0 |
| `Početni tekst u broju paletnog lista` | `pallet.numberPrefix` | `SK` | text, max 10 |
| `Postoji više otkupnih mesta (1ili 0)` | `purchasePoints.multiple` | `1` | `1` or `0`; `DA` / `NE` after it |

* `Snimi` saves the values one by one; if one fails, the ones before it are kept and used, and the error is shown.
* A wrong value: `<label> mora biti broj veći ili jednak nuli.` (`Rok isplate`: `… ceo broj …`; the last one: `Unesite 1 ili 0.`). Success: `Podešavanja su sačuvana.`
* Where the values are used: `Rešenje` after `PIB:… , rešenje:` in the company block of reports and documents (shared through `hooks/useCompany.ts`, so a save shows at once); `Rok isplate` as the default `Rok isplate u danima` of a new `Prijemni list`; `Cena gajbe 1` / `2` as the crate prices in Ugovor o otkupu (`Član 4`: gajba 1 = malina, gajba 2 = višnja); `Početni tekst u broju paletnog lista` for pallet numbers. TODO: `Poreska stopa` / `Poreska stopa firme` (VAT for Poljoprivrednici / Firme) and `Postoji više otkupnih mesta` are saved but not used yet (docs/missing-features, part C).

## Generated Documents & Printouts

* **`Štampaj paletni list`** prints the sheet open in `Unos podataka` (once it is created), or on the list tab the selected sheet; none: `Izaberite paletni list u tabeli.`
* Layout (A4 portrait, as the old printout):
  * Top: the company block with `Tekući račun` (`CompanyBlock`), right `Datum štampe` / `Vreme štampe`; a rule.
  * `Formiranje palete:` (large bold italic) and the sheet's number very large.
  * `Opis` and the fruit's name large and bold, centered.
  * Left: `Popunjenost kom.` (crates), `Datum` (the sheet's date), `Artikl` `(<fruit id>) <fruit name>`. Right: `Masa neto robe`, `Masa palete`, `Masa ambalaže`, `Bruto masa` (bold, rounded to whole kg).
  * Table with black borders and a grey header: `Otkupni list`, `Komintent sifra`, `Komintent ime`, `Neto kolicina`, `Ambalaža` (crates); under it `Broj stavki: <n>` and the sums of `Neto kolicina` and `Ambalaža`.
  * At the bottom: `Potpis` with a signature line, a Code 128 barcode of the sheet number padded with leading `0` to at least 4 characters + the sheet's date as `ddmmyyyy` (`SJ4`, 18.12.2026 → `0SJ418122026`; letters with diacritics become plain, `Š` → `S`, because the barcode can't hold them) with the same text under it, the page `<n> / <pages>` at the bottom right of every page, a rule and the print date and time (`Petak, 18 Decembar 2026 u 15:17:49`, as on the IP label).

## Data & Rules

* Tables `pallets` (number, date, fruit, pallet weight, the freezing it is on) and `pallet_items` (pallet ↔ receipt-note item, each item at most once). `pallets` was temporary for `Zamrzavanje`; this screen owns it now.
* A sheet's masses are always computed from its items (so they follow later changes of a receipt note, as long as the sheet is not frozen): `Masa robe` = the items' `Neto`; crates = the items' received crates (new + old); `Masa ambalaze` = per item crates × the item's packaging weight (grams) / 1000; `UKUPNO` / `Bruto težina` = robe + ambalaža + palete, 2 decimals. Each item's packaging mass is rounded to 2 decimals and the sheet adds those up, so the sheet, its items, the list tab, `Zamrzavanje` and the printout always show the same numbers.
* On `Prijemni list`, a receipt-note item on a pallet sheet can't be deleted (`Stavka je na paletnom listu <broj> i ne može se obrisati.`), nor its note, and its fruit can't be changed. While the sheet is on a freezing the item can't be changed at all (`Stavka je na paletnom listu <broj> koji je na zamrzavanju i ne može se menjati.`); once the freezing releases the pallet it can be edited again.
* Sample data (`wails dev`): the pallets `Zamrzavanje` uses (`SJ…`, `MA…`, `KU…`), filled with 1–3 items each from the sample receipt notes of their fruit, with pallet weights 0 / 20 / 22.5 / 25 / 100 kg; `SJ7` and `MA9` are empty, and every pallet fruit keeps some free items. 14 sample receipt notes were added for pallet fruits that had none.

## Overrides of COMMON

* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši` under the form): `Kreiraj paletni list` (`Snimi paletni list` for a created sheet) and `Novi paletni list` in the left panel, `Dodaj` / `Skini` between the grids, `Briši paletni list` on the list tab, as in the old app.
* **Printing** (COMMON: `Štampaj` prints the list): it prints one pallet sheet. The grids' `Print...` prints a grid as usual.
* **Grid totals labels** (COMMON example `UKUPNO`): `Ukupno` and `ZBIR`, as in the old app.
* **Grid color** (COMMON: a detail grid has a red header): the receipt-note items grid on `Unos podataka` has a dark header, as in the old app.

## Differences from the Old App

* The old app let the same receipt-note item be added several times and to sheets of another fruit; here each item goes on one sheet, of its own fruit.
* A sheet on a freezing is locked. Otherwise a created sheet stays editable (its fruit only while it is empty).
* `Bruto težina` showed many decimals (`5362.8800964`); here 2.
