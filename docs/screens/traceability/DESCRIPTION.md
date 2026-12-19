# Traceability Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Traceability (*sledljivost*) follows a pallet of goods back to the suppliers (*proizvođači*) the fruit came from: pallet sheet of goods (`Paletni list (Presipanje)`) → the frozen pallets poured into it (`Formiranje paleta` / `Zamrzavanje`) → the receipt notes on each pallet (`Prijemni list`) → the supplier (`Dobavljači`). The screenshot next to this file shows the old app (empty).

## Identity

* Id / route: `traceability` / `#/traceability`. Opened by the `Sledljivost` home tile.
* Header icon: the home tile's arrow drawing (`ArrowBallIcon`). Title: `Sledljivost`.
* Toolbar: `Štampaj`, `Nazad`.
* Nothing is saved on this screen (read-only).

## Layout

* Top, in a rounded panel: a picture of boxes on a pallet, `Paletni list robe` (text, max 20) and the button `Sledi` (magnifier icon); Enter in the field = `Sledi`. The status message sits after the button.
* Under it, left to right, joined by big blue arrows:
  1. **`Lista zamrznutih paleta`** (title over the grid, a down arrow and snowflakes above it): the frozen pallets the sheet was made from. Red detail grid; columns `Paleta` (105 px), `Datum` (110 px).
  2. **`Lista proizvođača`** (people picture above): the suppliers whose receipt-note items are on the pallet selected on the left. Results grid (COMMON, dark: filled by `Sledi`); columns `Sifra` (75 px, right), `Ime` (250 px), `BROJ OL` (75 px, the receipt note number, right), `DATUM` (95 px, the receipt note's date).
  3. **`PROIZVOĐAČ`** (framed box with a contact-card picture): the supplier selected in the middle grid, read-only (grey): `Sifra dobavljača`, `Ime`, `Adresa`, `Mesto`, `Resenje`, `Maticni broj`, `Tekuci racun`, `Pib`, `Telefon`.
* The left grid lists the sheet's `Palete za presipanje` text split at the commas (old app: sheet `77` with `321, asd, 123` gave the rows `321`, `asd`, `123`). An entry that is not an existing formed pallet shows without a date, and selecting it leaves `Lista proizvođača` empty (seen in the old app, second screenshot).
* Selecting another pallet clears the supplier box. Default orders: TODO (preview: pallets by date, suppliers in receipt-note order).
* Messages: an unknown number `Paletni list <broj> ne postoji.`; an empty field `Unesite broj paletnog lista.` TODO: confirm.
* Export names: `zamrznute-palete` (XML root `pallets`, rows `pallet`), `proizvodjaci` (root `producers`, rows `producer`).

## Generated Documents & Printouts

* `Štampaj` prints the trace of the pallet sheet. TODO: the layout (no screenshot); probably a company report with the sheet number as subtitle and, per frozen pallet, its suppliers with receipt note number and date.

## Data & Rules

* Reads only: pallet sheets from `Paletni list (Presipanje)` (`docs/screens/pallet-sheet/`), the pallets from `Formiranje paleta` (`pallets`, `pallet_items`), receipt notes (`receipt_notes`) and suppliers (`suppliers`; the box shows `code`, `name`, `address`, `city`, `decisionNumber`, `registrationNumber`, `bankAccount`, `taxId`, `phone`).
* TODO: needs `Palete za presipanje` on the pallet sheet to be real links to pallets, not free text. TODO: can a pallet sheet from `Formiranje paleta` (not poured over) be traced too (then the left grid is just that pallet)?
* Preview sample data (`src/screens/traceability/sampleData.ts`): sheet `PR3` with five frozen pallets; one pallet has four suppliers, one has none; some suppliers are on several pallets; some suppliers have no bank account or PIB.

## Overrides of COMMON

* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši`): none; the screen only reads. `Sledi` loads the trace.
* **Printing** (COMMON: `Štampaj` prints the list): `Štampaj` prints the trace. The grids' `Print...` prints a grid as usual.

## Differences from the Old App

* Pictures are emoji / simple drawings instead of the old bitmaps.
