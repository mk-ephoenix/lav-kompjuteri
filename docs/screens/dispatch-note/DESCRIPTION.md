# Dispatch Note Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

A dispatch note (*otpremnica*, also *lista utovara*) lists the goods loaded onto a truck for a customer: customer, driver, vehicle, loading temperature and place, and one row per article with gross, net and number of boxes. The screenshots next to this file show the old app (entry tab, review tab scrolled sideways twice).

## Identity

* Id / route: `dispatch-note` / `#/dispatch-note`. Opened by the `Otpremnica (Lista utovara)` home tile.
* Header icon: the home tile's forklift drawing (`ForkliftIcon`). Title: `Otpremnice`, as in the old app (the home tile says `Otpremnica (Lista utovara)`).
* Toolbar: `Štampa`, `Nazad`; on `Pregled otpremnice` also `Brisanje` (red X) before them. The old app spells it `Štampa`, not `Štampaj`.
* Record name in messages: `Otpremnica` / `otpremnicu` (feminine: `je sačuvana`, `je obrisana`); items: `Stavka` / `stavku`.

## Tabs

`Unos otpremnice` (opens first) and `Pregled otpremnice` (`ScreenTabs`).

## Tab `Unos otpremnice`

Two parts side by side (the page scrolls sideways in a narrow window): the note panel (left) and the items (right).

### Note panel (left)

* `Otpremnica broj:` – large bold label, whole number, right-aligned, max 9. Proposed number (COMMON, Form Panel); the old app showed `0`.
* `Ime kupca` – text, label above the input, max 100, required. Picked with 🔍 from a customers list shared with `Računi-Otpremnice` (new `customers` table), still typeable. Preview: no 🔍 yet.
* `Adresa i mesto kupca` – text, label above, max 150.
* `PIB` – text, max 13 (short input at the right).
* `Datum otpremnice` – `DateField`, today for a new note.
* `Vozac ime` (max 50), `Broj l.k.` (driver's ID card, max 20), `Vozilo registracija` (max 20), `Prikolica` (trailer plates, max 20) – text.
* `Utovarna temperatura` – temperature like on `Zamrzavanje` (money-style, may be negative, `-18` → `-18.00`), `C°` after it.
* `Mesto utovara`, `Mesto istovara` – text, max 50.
* `Napomena` – multi-line text, label above, max 500, grey italic placeholder `Pri izradi otpremnice obavezno navesti brojeve paleta koje su izdate`.
* `SNIMI` (under the panel) saves the note; status message under it. Checks, in this order: `Unesite broj otpremnice.` / `Otpremnica sa brojem … već postoji.` / `Unesite ime kupca.` / `Unesite ispravan datum.`; success `Otpremnica je sačuvana.`

### Items (right)

* Heading `Z.A. FRUIT d.o.o.` (red bold italic, the company name) over a rule.
* `Šifra` (bold) – the article's code, with 🔍 (`LookupDialog` `Artikli`: `Šifra` 70 px, `Naziv artikla` 260 px); the article's name is shown in the grey box after it (`Nema artikla sa tom šifrom.` when nothing matches). A small grey box follows the name: the unit (`kg`).
* `Bruto`, `Neto` – money-style numbers (`0.00`). `Broj kutija` – whole number.
* The item fields are disabled (grey) until the note is saved with `SNIMI`, as in the old app; the preview leaves them enabled.
* Buttons: `Snimi` (green checkmark) saves the item, `Brisanje` (red `−`) deletes the selected item, `Novi dok.` (`+`) starts a new dispatch note (empty panel, empty items, cursor in `Šifra`). There is no separate "new item" button: after `Snimi` the item fields clear for the next item; clicking an item loads it into the fields.
* **Items grid** (red detail grid): the items of the note in the panel, in the order they were added. Columns: `Rb.` (55 px, position 1, 2, …), `Šifra` (80 px, right), `Naziv artikla` (fills), `Bruto`, `Neto` (100 px, `1,200.00`), `Broj kutija` (90 px, whole number). Totals row `UKUPNO` with `Bruto`, `Neto`, `Broj kutija` (as on the printout; new).

## Tab `Pregled otpremnice`

* Top, in a thin frame: the selected note's `Kupac:`, `BROJ:`, `Datum:` and `Napomena:` (read-only boxes).
* Left: every note (results grid, COMMON, dark), newest first. Columns: `Broj` (75 px, right), `Datum` (120 px), `Kupac` (290 px), then (scrolled sideways) `Adresa i mesto kupca` (200 px), `PIB` (90 px), `Vozac` (115 px), `Broj l.k.` (125 px), `Vozilo` (125 px), `Prikolica` (125 px), `Utovarna temperatura` (125 px, `-18.00`), `Mesto utovara` (125 px), `Mesto istovara` (125 px), `Napomena` (200 px). The grid takes the width the items grid leaves (the frame above and both grids span the window, no blank strip on either side); where that is narrower than its columns it scrolls sideways, as in the old app.
* Right: the selected note's items (red detail grid). Columns: `Red. Broj` (70 px), `Naziv artikla` (fills), `Bruto` (85 px), `Neto` (92 px), `Broj kutija` (80 px).
* Double-click / Enter on a note opens it in `Unos otpremnice` (as on `Zamrzavanje`; new).
* `Brisanje` deletes the selected note after `Obrisati otpremnicu <broj>?`. Nothing selected: `Izaberite otpremnicu u tabeli.` Success: `Otpremnica je obrisana.`
* Export names: `otpremnice` (XML root `dispatchNotes`, rows `dispatchNote`), `stavke-otpremnice` (root `dispatchNoteItems`, rows `item`).
* Load errors: `Otpremnice nisu učitane.` / `Stavke nisu učitane.`

## Generated Documents & Printouts

* `Štampa` prints the dispatch note (on `Unos otpremnice` the note in the panel with its items, on `Pregled otpremnice` the selected one; none selected: `Izaberite otpremnicu u tabeli.`), one A4 portrait page, as the old printout (`dispatch-note/DispatchNotePrintout.tsx`):
  * Top left the documents' company block (`DocumentCompanyBlock`, `components/DocumentHeader.tsx`: name, street and town, `Telefon/fax:`, `PIB:`, `Delatnost:`, `Tekući račun:`); top right a rounded box `Kupac:` with the customer's name (bold italic), address and, under a rule, `PIB:`.
  * Right, small: `Datum:`, `Utovarna temperatura: <t> C°`, then `Mesto utovara:`, `Mesto istovara:`.
  * `Otpremnica broj:<broj>`, then a bordered table `R.b.`, `Naziv`, `Jm` (`kg`), `Bruto`, `Neto`, `Broj kutija` (grey header) and an `UKUPNO:` row with the three sums; the note under it.
  * At the bottom of the page: `Prevoznik` and `PIB prevoznika` lines; `Vozač:`, `BrojLK:`, `Vozilo:` (underlined values) and `Potpis:`; `Robu primio` with `Potpis:` and `Broj l.k.:`; `Robu izdao` with a line.
  * Footer under a rule: `Vreme: hh:mm dd.mm.gggg` left, the company name in the middle.

## Data & Rules

* Tables `dispatch_notes` and `dispatch_note_items`; the number is unique.
* Items are articles from `Voće` (`fruits`); TODO: whether a dispatch note is linked to pallet sheets (`Formiranje paleta`, `Paletni list (Presipanje)`) or only names them in `Napomena`, as the placeholder suggests, and whether it reduces the cold-storage stock.
* The customer comes from the `customers` table shared with `Računi-Otpremnice` (name, address, PIB); a typed name that isn't in it is kept as typed.
* Preview sample data (`src/screens/dispatch-note/sampleData.ts`): four notes (99, 102–104), one without items, a foreign customer without PIB, temperatures 0 / -18 / -20 / -21.50.

## Overrides of COMMON

* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši` under the form): `SNIMI` under the note panel; `Snimi` / `Brisanje` / `Novi dok.` for the items; deleting a note is the toolbar button `Brisanje` on `Pregled otpremnice`, as in the old app.
* **Printing** (COMMON: `Štampaj` prints the list): `Štampa` prints one dispatch note. The grids' `Print...` prints a grid as usual.
* **Toolbar label** (COMMON: `Štampaj`): `Štampa`, as in the old app.

## Differences from the Old App

* The review grid's raw database headers (`BrojLK`, `MestoUtovara`, `MestoIstovara`) are written like the form's labels (`Broj l.k.`, `Mesto utovara`, `Mesto istovara`); the internal `OtpremnicaID` column is left out.
* `Neto` had four decimals (`0.0000`) and `Broj kutija` two; here money-style two decimals and a whole number.
* Double-click on a note in `Pregled otpremnice` opening it in `Unos otpremnice` is new.
