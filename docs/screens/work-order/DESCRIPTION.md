# Work Order Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

A work order (*radni nalog*) records one job in the cold storage (freezing, dispatch, …): when it ran, the packaging it used, the work done (workers × hours) and what it produced. The screenshots next to this file show the old app (entry tab with each item tab, list tab).

## Identity

* Id / route: `work-order` / `#/work-order`. Opened by the `Radni nalog` home tile.
* Header icon: 📋 (the same as the home tile). Title: `Radni nalog`.
* Toolbar: `Štampaj`, `Nazad`.
* Record name in messages: `Radni nalog` / `radni nalog` (masculine: `je sačuvan`, `je obrisan`); items: `Stavka` / `stavku`.

## Tabs

`Unos radnog naloga` (opens first) and `Listanje radnih naloga` (`ScreenTabs`). Inside both, the order's items are on a second row of tabs: `Ambalaza` (opens first), `Rad`, `Ucinci` (also `ScreenTabs`).

## Tab `Unos radnog naloga`

### Order panel (left)

* `Broj radnog naloga` (bold label) – whole number, max 9. Proposed number (COMMON, Form Panel).
* `Datum pocetka`, `Datum završetka` – `DateField`, today for a new order. `Datum završetka` may be empty; otherwise it must be on or after `Datum pocetka`.
* `Tip radnog naloga` – dropdown; the old app showed `Zamrzavanje` and `Otprema`. TODO: the full list (the preview adds `Presipanje`, `Sortiranje` as examples) and whether it is fixed or a table.
* `Opis` – multi-line text, max 500.
* `Kreiraj radni nalog` – large green checkmark with its label under it, at the bottom: creates the order. For an open order the same button reads `Snimi radni nalog`; `Novi` next to it starts a new order (new). Checks: `Unesite broj radnog naloga.` / `Radni nalog sa brojem … već postoji.` / `Unesite ispravan datum.` / `Datum završetka ne može biti pre datuma početka.` Preview: only `Kreiraj radni nalog`.

### Items (right)

Each item tab has a panel, `Novi` / `Snimi` / `Briši` under it and a grid of the order's items of that kind (red detail grid). Clicking a row loads it into the panel. The item tabs are disabled until the order is created.

* **`Ambalaza`**: `Ambalaža` (dropdown of `Ambalaža`), `Količina` (whole number). Grid: `Naziv ambalaze` (fills), `Kolicina` (185 px).
* **`Rad`**: `Broj radnika`, `Cena sata`, `Broj sati`, `Ukupan broj sati` (money-style numbers, `0.00`). Grid: `Broj radnika` (200 px), `Cena sata` (180 px), `Broj sati` (215 px), `Ukupan broj sati` (fills), all `1,200.00`. `Ukupan broj sati` is computed (`Broj radnika` × `Broj sati`) and locked. Preview: typed.
* **`Ucinci`** (outputs): `Artikli` (dropdown of `Voće`), `Količina` (money-style, kg). Grid: `Naziv artikla` (fills), `Kolicina` (185 px, `1,200.00`).

## Tab `Listanje radnih naloga`

* Left: every work order (green grid), newest first. Columns: `Broj radnog naloga` (115 px, right), `Datum` (125 px, `Datum pocetka`), `Tip radnog naloga` (125 px).
* Right: the item tabs `Ambalaza` / `Rad` / `Ucinci` with the selected order's items (red detail grids, columns as on `Unos radnog naloga`), read-only.
* Double-click / Enter on an order opens it in `Unos radnog naloga` (as on `Zamrzavanje`; new).
* `Briši radni nalog` (new) on `Listanje radnih naloga` deletes the selected order and its items after `Obrisati radni nalog <broj>?`.
* Export names: `radni-nalozi` (XML root `workOrders`, rows `workOrder`), `radni-nalog-ambalaza`, `radni-nalog-rad`, `radni-nalog-ucinci` (roots `packaging` / `labor` / `outputs`, rows `item`).
* Load errors: `Radni nalozi nisu učitani.` / `Stavke nisu učitane.`

## Generated Documents & Printouts

* `Štampaj` prints the work order (on `Unos radnog naloga` the open one, on `Listanje radnih naloga` the selected one; none selected: `Izaberite radni nalog u tabeli.`), A4 portrait, as the old printout (`work-order/WorkOrderPrintout.tsx`):
  * The documents' company block (`DocumentCompanyBlock` with `, rešenje:`, `components/DocumentHeader.tsx`), then right, small: `Datum početka: <datum>`, `Datum završetka: <datum>`.
  * `Radni nalog broj: <broj>` (large bold), then `Tip radnog naloga: <tip>` and `Opis: <opis>`.
  * Three bordered sections, each a bold heading and a table with a grey header row: `Ambalaža:` (`Naziv ambalaže`, `Količina`), `Rad:` (`Broj radnika`, `Cena sata`, `Broj sati`, `Ukupan broj sati`, all `1,200.00`), `Učinci:` (`Naziv artikla`, `Količina` `1,200.00`). No totals rows.

## Data & Rules

* Tables `work_orders`, `work_order_packaging`, `work_order_labor`, `work_order_outputs`.
* `Ambalaža` comes from the `Ambalaža` screen (`packaging`), `Artikli` from `Voće` (`fruits`). TODO: whether an order is linked to a freezing (`Zamrzavanje`), a pallet sheet or a dispatch note (`Otpremnica`), and whether packaging used here changes the packaging balance.
* Preview sample data (`src/screens/work-order/sampleData.ts`): six orders of four types over 2025–2026, one with no items, one with only labor.

## Overrides of COMMON

* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši` under the form): the order is saved with `Kreiraj radni nalog` in its panel; `Novi` / `Snimi` / `Briši` belong to the item tabs, as in the old app.
* **Printing** (COMMON: `Štampaj` prints the list): `Štampaj` prints one work order. The grids' `Print...` prints a grid as usual.
* **Detail grids**: the item grids are green in the old app; here they are red detail grids (COMMON, Grid), because their rows belong to the order.

## Differences from the Old App

* The item grids have red headers (detail grids).
* Double-click on an order in `Listanje radnih naloga` opening it in `Unos radnog naloga` is new.
* The old printout showed a wrong `Cena sata` (`2.00` for 100); here it prints the stored value. Its headers `Kolicina` / `Datum pocetka` are written `Količina` / `Datum početka`.
* The old list showed dates without leading zeros (`12.6.2021`); here `12.06.2021` like every grid.
