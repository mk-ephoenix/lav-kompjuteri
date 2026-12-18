# Pallet Sheet Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

A pallet sheet of goods (*paletni list robe*) made by pouring frozen goods over (*presipanje*): frozen pallets (from `Formiranje paleta` / `Zamrzavanje`) are repacked into boxes and bags of one quality (`Rolend`, `Blok`, …) on a new pallet. The screenshots next to this file show the old app (the grid scrolled to the left and to the right).

## Identity

* Id / route: `pallet-sheet` / `#/pallet-sheet`. Opened by the `Paletni list (Presipanje)` home tile.
* Header icon: the home tile's barcode drawing (`BarcodeIcon`). Title: `Presipanje`, as in the old app (the home tile says `Paletni list (Presipanje)`).
* Toolbar: `Brisanje` (red X), `Štampaj`, `Nazad`.
* Record name in messages: `Paletni list` / `paletni list` (masculine: `je sačuvan`, `je obrisan`).

## Layout

No tabs. Left: the form column; right: the grid of all pallet sheets (it fills the rest of the width and scrolls sideways).

## Form

Over the form: `Presipanje zamrzavanja` (large grey serif) and `FORMIRANJE PALETNOG LISTA ROBE` (bold serif, two lines). The fields are in a frame with a thin blue border:

* `Broj paletnog lista` (bold label) – text, max 20. TODO: required, unique, proposed (like `Formiranje paleta`: prefix + next number)?
* `Datum formiranja paletnog lista` – `DateField`, today for a new sheet.
* `Palete za presipanje` – multi-line text, label above, max 200: the numbers of the frozen pallets poured over (e.g. `SJ1, SJ4`). TODO: free text, or picked from the frozen pallets (and then linked, so `Sledljivost` can follow them)?
* `Naziv robe` – dropdown of `Voće`.
* `Kvalitet` – radio buttons in a framed group, two columns: `Rolend`, `Bruh`, `Griz`, `Blok` | `Kupina konfitura`, `Kupina pire`, `Kupina blok`; the first is selected for a new sheet. TODO: fixed list or a table?
* `Težina ram palete` (the empty pallet's weight) and `Bruto tezina` – money-style numbers (`0.00`).
* `Kutije` and `Kese` – each a dropdown of `Ambalaža`, then `N` (new) and `P` (used, *polovne*) counts, whole numbers, `0` for a new sheet.
* `Snimi` (under the frame), status message beside it.
* TODO: `Snimi` checks and messages; how a new sheet is started (no `Novi` in the old app).

## Grid

* Every pallet sheet (green grid). Clicking a row loads it into the form. Default order: TODO (preview: by number).
* Columns: `Broj` (60 px), `Datum` (85 px), `Palete za presipanje` (125 px), `Sifra robe` (75 px), `Naziv robe` (150 px), `Kvalitet` (110 px), `Tezina ram palete` (105 px), `Bruto tezina` (85 px), `Tezina ambalaze` (105 px), `Šifra kutija` (80 px), `Šifra kesa` (75 px), `Naziv kutija` (145 px), `Naziv kesa` (145 px), `Novih kutija` (80 px), `Polovnih kutija` (90 px), `Novih kesa` (75 px), `Polovnih kesa` (90 px). Weights `1,200.00`, counts whole numbers.
* `Tezina ambalaze` is not in the form. TODO: computed from the boxes and bags (count × packaging weight)? And is there a net weight (`Bruto tezina` − ram palete − ambalaža)?
* `Brisanje` deletes the sheet in the form / selected in the grid after `Obrisati paletni list <broj>?`. Nothing selected: `Izaberite paletni list u tabeli.` Success: `Paletni list je obrisan.`
* Export name: `presipanje` (XML root `palletSheets`, rows `palletSheet`). Load error: `Paletni listovi nisu učitani.`

## Generated Documents & Printouts

* `Štampaj` prints the pallet sheet in the form. TODO: the layout (no screenshot); probably like the `Formiranje paleta` pallet sheet (number, date, goods and quality, weights, boxes / bags, barcode of the number).

## Data & Rules

* TODO: own table (e.g. `poured_pallet_sheets`) or part of `pallets` (`Formiranje paleta`)?
* `Naziv robe` comes from `Voće` (`fruits`), `Kutije` / `Kese` from `Ambalaža` (`packaging`). TODO: whether new / used boxes and bags count in the packaging balance.
* The sheet number is what `Sledljivost` (`Paletni list robe`) traces back to the frozen pallets and their suppliers, and what `Otpremnica` names when the pallet is dispatched.
* Preview sample data (`src/screens/pallet-sheet/sampleData.ts`): six sheets `PR1`–`PR6` of four fruits and six qualities, from one to three source pallets each, pallet weights 0 / 20 / 22.5 / 25 / 100 kg, some with used boxes or bags.

## Overrides of COMMON

* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši` under the form): only `Snimi` under the form; deleting is the toolbar button `Brisanje`, as in the old app.
* **Printing** (COMMON: `Štampaj` prints the list): `Štampaj` prints one pallet sheet. The grid's `Print...` prints the grid as usual.

## Differences from the Old App

* `Kupina konfitura` was misspelled `Kupuna konfitura`; the grid header `PaleteZaPresipanje` is written `Palete za presipanje`.
* Weights had four decimals (`0.0000`); here money-style two decimals, like `Formiranje paleta`.
