# Purchase Point Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

This file describes the screen **as it is built now** (`frontend/src/screens/PurchasePointScreen.tsx`). The screenshots next to it show the old app; differences are listed at the end.

## Identity

* Id / route: `purchase-point` / `#/purchase-point`. Opened by the `Otkupno mesto` home tile.
* Header icon: 🗺️ (the same as the home tile). Title: `Otkupno mesto`.
* Toolbar: `Štampaj`, `Nazad`.
* Record name in messages: `Otkupno mesto` / `otkupno mesto` (neuter: `je sačuvano`, `je obrisano`).

## Form Panel

Row 1: `Sifra`. Row 2: `Naziv`.

* `Sifra` – read-only, right-aligned, 100 px wide, grey background; not reachable with Tab. Shows the record's number when one is loaded and is empty for a new record until it is saved.
* `Naziv` – text, max 60 characters, fills the rest of the panel. Required.
* The panel is already one column, so below 900 px only its padding gets smaller.

## Action Buttons

* `Novi`: `Sifra` and `Naziv` empty; cursor in `Naziv`.
* `Snimi` checks: `Naziv` empty → `Unesite naziv otkupnog mesta.` A new record is added at the end of the list; the database gives it the next `Sifra`.
* Messages: `Otkupno mesto je sačuvano.`, `Obrisati otkupno mesto <Sifra> <Naziv>?`, `Izaberite otkupno mesto u tabeli.`, `Otkupno mesto je obrisano.`
* Not found: `Otkupno mesto sa šifrom <Sifra> ne postoji.`

## Grid

* Default order: by `Sifra`, ascending.
* Columns:

  | Label | Field | Width | Align / format |
  |---|---|---|---|
  | `Sifra` | `id` | 70 px | left; sorts as a number |
  | `Naziv` | `name` | fills | left |

* Export file name: `otkupna-mesta` (XML: root `purchasePoints`, rows `purchasePoint`).
* Grid label (for screen readers): `Otkupna mesta`.
* Load error: `Otkupna mesta nisu učitana.`

## Generated Documents & Printouts

* **List printout** (`Štampaj`, grid `Print...`): title `Otkupna mesta`, columns `Sifra`, `Naziv`.

## Data & Rules

* Stored in table `purchase_points`: `Sifra` is the id the database assigns (1, 2, 3, …). A deleted `Sifra` is never given out again.
* `Naziv` is required; spaces at the start and end are removed. Names don't have to be unique.
* Sample data (`wails dev` only): `Subotica`, `Caric`, `KOTRAZA`, from the old app's screenshot.
* A purchase point used by a receipt note can't be deleted: `Otkupno mesto ima prijemne listove ili knjiženja u KEP-u i ne može se obrisati.`
* Nor one that is a supplier's `Sabirno mesto` (Dobavljači): `Otkupno mesto je sabirno mesto dobavljača i ne može se obrisati.` (checked first).
* Dobavljači picks a supplier's `Sabirno mesto` from these purchase points; a point that is one can't be deleted.
* TODO: the site label under the company's short name (`Lokacija` on `Podaci o firmi`) may become the chosen purchase point.

## Overrides of COMMON

* **Layout** (COMMON: grid as wide as the window): one centered 560 px column (narrower if the window is narrower) for buttons and grid, because the list has only two columns; the compact form panel (`Sifra` 100 px, `Naziv` 260 px) is centered above it.

## Differences from the Old App

* The old app had two windows: `Otkup_OM_izbir`, a list with a `Prijavi otkupno mesto` button that only opened the second window, and `Otkup_sifra_OM`, with the `Sifra` / `Naziv` form, `Novi` / `Snimi` / `Briši` and the list. The new app merges them into one screen, without `Prijavi otkupno mesto`.
* `Sifra` is assigned automatically and can't be edited.
* `Naziv` is required; the old list shows a row (`4`) with no name. That row is not in the sample data.
* `Štampaj` is new; the old screen had no print button.
