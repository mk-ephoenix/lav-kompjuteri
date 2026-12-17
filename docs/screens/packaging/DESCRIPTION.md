# Packaging Screen

This file describes the screen **as it is built now** (`frontend/src/pages/PackagingScreen.tsx`), detailed enough to build it again from scratch. The screenshots next to it show the old app; every place where the new screen differs from them is listed under [Differences from the Old App](#differences-from-the-old-app). Open questions are marked `TODO`.

## Navigation

* Opened from the home screen by the `Ambalaža` tile (left column) or the menu `Šifarnik` → `Ambalaza`. Route: `#/packaging` (home tile / menu id `packaging`).
* `Nazad` returns to the home screen.

## Window Chrome & Header

* **Title Bar:** The desktop window's own title bar (title `Lav Kompjuteri`, standard minimize / maximize / close). The screen has no title bar of its own.
* **Header Banner** (shared with all module screens, `components/ScreenChrome`):
  * Left: crate icon (the same picture as the `Ambalaža` home tile), then `Z.A. FRUIT` in red italic with the site label underneath. The site label is the shared company setting, currently `Caric` (see Differences).
  * Screen title: `Ambalaža`.
  * Top-right toolbar buttons:
    * `Štampaj` (printer icon) – prints the list, see [Printout](#generated-documents--printouts). Disabled until the list has loaded.
    * `Nazad` (red back arrow icon) – back to the home screen.

## Footer & Metadata

* Bottom-left: `Copyright R-Soft`.
* Bottom-right: `Version 2.3.94.1`. Currently a fixed value shared by all screens (`utils/appInfo.ts`); TODO: take it from the running app's version.

## Layout

* The form panel, the `Novi` / `Snimi` / `Briši` row, the filter bar and the grid form one centered column, 740 px wide (narrower if the window is narrower).
* Below 900 px window width the form panel stacks: label + input per row, each checkbox on its own row.

## Form Panel

Rounded panel. Row 1: `Naziv`. Row 2: `Tezina`, then the two checkboxes, each in a thin framed box.

* `Naziv` – text input, the packaging name. Max 60 characters. Required.
* `Tezina` – text input for the weight, right-aligned, max 12 characters. Shows `0.00` for a new record and the weight with two decimals and **no** thousands separator when a record is loaded (e.g. `1200.00`), so it can be edited as is. Accepted input (non-negative numbers only):
  * `1200`, `1200.5`, `1200,5`
  * `1,200.50` and `1.200,50` – when both `.` and `,` appear, the last one is the decimal separator
  * `1,200` – a comma followed by groups of three digits is a thousands separator (the way the grid shows it)
  * `1.200.000` – two or more dot-separated groups of three digits are thousands
  * anything else (letters, negative numbers, `-0`) is rejected
* `Zamrznuta roba` – checkbox: packaging for frozen goods. (In the old app this column was called `Proizvod` but was used for frozen goods.)
* `Stara ambalaza` – checkbox: old / used packaging.

## Action Buttons

Centered under the form panel; the status message appears to the right of `Briši` without moving the buttons. All three are disabled while the list loads and while a save or delete is running.

* `Novi` (page icon) – clears the form for a new record (`Naziv` empty, `Tezina` `0.00`, both checkboxes unticked) and puts the cursor in `Naziv`.
* `Snimi` (green round checkmark) – saves the form. Enter in a form field does the same. Creates a new record if the form was cleared with `Novi`, otherwise updates the record loaded into the form. Checks, in this order, with these messages:
  * `Naziv` empty (after trimming spaces) → `Unesite naziv ambalaže.`
  * `Tezina` not a number ≥ 0 → `Težina mora biti broj veći ili jednak nuli.`
  * On success → `Ambalaža je sačuvana.` The saved record stays in the form and selected in the grid; a new record is added at the end of the list with its new `ID`.
* `Briši` (red X) – deletes the record loaded into the form, after the confirmation `Obrisati ambalažu <ID> <Naziv>?` (OK / Cancel).
  * Nothing loaded → `Izaberite ambalažu u tabeli.`
  * On success → `Ambalaža je obrisana.` and the form is cleared.

## Filter Bar

Radio buttons in a framed bar between the buttons and the grid; they decide which rows the grid shows (and what `Štampaj` prints):

* `Sve` (default) – all packaging.
* `Gajbe` – packaging with `Zamrznuta roba` **not** ticked.
* `Ambalaža zamrznute robe` – packaging with `Zamrznuta roba` ticked.

## Grid

Shared grid component (`components/DataGrid`), same look and behavior as on the Suppliers screen (`Dobavljači`): green header, striped rows, selected row highlighted.

* **Columns** (header labels wrap onto a second line at spaces when they don't fit; each has a 🔍 search button):

  | Column | Width | Content |
  |---|---|---|
  | `ID` | 60 px | record id; sorts as a number |
  | `Naziv` | the rest | name |
  | `Tezina` | 110 px | right-aligned, two decimals with thousands separator (`500.00`, `1,200.00`); sorts as a number |
  | `Zamrznuta roba` | 100 px | checkbox, centered |
  | `Stara ambalaza` | 100 px | checkbox, centered |

  After the last column, a narrow header cell holds the table options button `⧉` (tooltip `Opcije tabele`), which opens the same menu as a right-click.
* **Order:** by `ID` until a header is clicked.
* **Checkboxes in the grid save immediately:** ticking or unticking `Zamrznuta roba` / `Stara ambalaza` in a row saves that one field at once (`Ambalaža je sačuvana.`), without loading the row into the form, so many rows can be marked quickly (e.g. when a batch of packaging becomes old). If that row is the one in the form, its checkbox there follows; other unsaved edits in the form are kept. If saving fails, the box stays as it was and the error is shown. While a save runs, the grid checkboxes are disabled.
* **Selecting:** clicking a row (or moving with ↑ / ↓ / Home / End when the grid has focus) loads it into the form, the same as on `Dobavljači`. Clicks are ignored while a save or delete runs.
* **Sorting:** clicking a header label sorts by that column; clicking it again reverses the order. The active column shows ▲ / ▼. Text sorts in Serbian alphabetical order.
* **Search:** 🔍 opens a search box under that header label. Rows stay whose value in that column contains the typed text, ignoring capitals and Serbian diacritics (`č`/`ć` → `c`, `š` → `s`, `ž` → `z`, `đ` → `dj`). Several column searches combine. Escape or 🔍 again closes the box and clears that search. Checkbox columns search on `Da` / `Ne`.
* **Context Menu (right-click on the grid, or `⧉`):**
  * `Cut` (disabled)
  * `Copy row` – copies the selected row, tab-separated → `Red je kopiran.`
  * `Copy All` – copies the rows shown, with a header line → `Tabela je kopirana.` (if copying fails: `Kopiranje nije uspelo.`)
  * `Paste` (disabled)
  * `Export table to Excel...` → file `ambalaza.xls`
  * `Export table to Word...` → file `ambalaza.doc`
  * `Export table to XML...` → file `ambalaza.xml` (root element `packaging`, one `item` per row)
  * `Select columns...` – submenu with a tick per column to hide / show it; the last visible column cannot be hidden. A hidden column's search and sort are cleared.
  * `Print...` – prints the rows the grid shows (filter bar + searches) in the grid's current order, same layout as `Štampaj`.
  * `Charts...` (disabled)
  * `Background color` (disabled)
  * Copy and export use the visible columns, with checkbox columns as `Da` / `Ne`.
* **States:** `Učitavanje…` while loading; on failure `Ambalaža nije učitana.` with a `Pokušaj ponovo` button; `Nema podataka.` when no row matches.

## Generated Documents & Printouts

* **`Štampaj`** prints the rows the filter bar selects (`Sve` / `Gajbe` / `Ambalaža zamrznute robe`), in `ID` order. Column searches and sorting do not affect it. (`Print...` in the grid menu prints exactly what the grid shows.)
* Printed with the system print dialog, A4 portrait, 12 mm margins. Only the report is printed, not the screen.
* **Report layout:**
  * Title in a rounded box: `Ambalaža`
  * Table columns: `ID`, `Naziv`, `Tezina` (right-aligned, `1,200.00` format), blue header row, alternating grey / light yellow rows
  * Last row: `*** Kraj izveštaja ***`
  * `Zamrznuta roba` and `Stara ambalaza` are not printed (as in the old app's printout).

## Data & Rules

* **Stored fields** (SQLite table `packaging`): `id`, `name`, `weight`, `frozen_goods`, `old_packaging`.
* `ID` is assigned automatically, shown in the grid and the printout, and **never reused** after a delete, so a printed ID always means the same packaging.
* `Naziv` is required and saved without leading/trailing spaces. It does not have to be unique.
* `Tezina` is a number ≥ 0, saved rounded to two decimals; default `0`. TODO: confirm the unit (grams?).
* Both checkboxes default to unticked.
* Other errors from saving or deleting are shown as `Čuvanje nije uspelo.` / `Brisanje nije uspelo.`; a record that no longer exists gives `Ambalaža sa ID <ID> ne postoji.`
* **Sample data (development only):** `wails dev` fills an empty packaging table with: `Gajba 6/1` 500.00; `Gajba 12/1` 1,200.00; `Kartonska kutija` 500.00; `Drvena gajbica` 500.00; `GAJBA 4/1` 400.00 (old); `Gajbe 3/1-za organsku-` 400.00 (old); `Kartonska kutija 10 kg` 350.00 (frozen, invented so the frozen filter shows something). The installed app starts empty.
* **Used by:** the Fruit screen (`Voće`) needs packaging, so this screen comes first. TODO: confirm the exact relationship (e.g. default packaging per fruit).
* TODO: confirm other links to data (e.g. receipt notes / `prijemnice` and packaging balance / `stanje ambalaže` per supplier).

## Differences from the Old App

Where the new screen knowingly differs from the screenshots:

* **Site label** under `Z.A. FRUIT`: the old Ambalaža screen shows `Subotica`, the old Dobavljači screen `Caric`. The new app uses one shared value, currently `Caric`. TODO: decide where the site comes from (probably a setting).
* **Window title bar:** the old app had a small icon per window; the new app is one desktop window titled `Lav Kompjuteri`.
* **`Proizvod` column / checkbox** is called `Zamrznuta roba`, which is what it was used for.
* **Grid checkboxes** can be ticked directly and save immediately.
* **Version** in the footer is fixed text for now instead of the running app's version.
* **Filter rule for `Gajbe`** ("everything that isn't frozen-goods packaging") is an assumption; TODO: confirm against the old app.
* **Messages** (`Unesite naziv ambalaže.`, `Težina mora biti broj veći ili jednak nuli.`, `Ambalaža je sačuvana.`, `Ambalaža je obrisana.`, `Izaberite ambalažu u tabeli.`, the delete confirmation and the loading / error texts) are not in the screenshots and were written for the new app.
* **Column widths** differ slightly from the old screen; `Naziv` stretches so there is no empty space after the last column.
