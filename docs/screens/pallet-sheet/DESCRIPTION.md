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

* `Broj paletnog lista` (bold label) – text, max 20, required, unique ignoring case; a new sheet proposes prefix + next number, like `Formiranje paleta`.
* `Datum formiranja paletnog lista` – `DateField`, today for a new sheet.
* `Palete za presipanje` – multi-line text, label above, max 200: the numbers of the frozen pallets poured over (e.g. `SJ1, SJ4`). When implemented they are picked from the frozen pallets and stored as links (so `Sledljivost` can follow them), shown as a comma list. Preview: free text.
* `Naziv robe` – dropdown of `Voće`.
* `Kvalitet` – radio buttons in a framed group, two columns: `Rolend`, `Bruh`, `Griz`, `Blok` | `Kupina konfitura`, `Kupina pire`, `Kupina blok`; the first is selected for a new sheet. A fixed list.
* `Težina ram palete` (the empty pallet's weight) and `Bruto tezina` – money-style numbers (`0.00`).
* `Kutije` and `Kese` – each a dropdown of `Ambalaža`, then `N` (new) and `P` (used, *polovne*) counts, whole numbers, `0` for a new sheet.
* `Snimi` (under the frame), status message beside it.
* `Snimi` checks, in this order: `Unesite broj paletnog lista.` / `Paletni list sa brojem … već postoji.` / `Izaberite vrstu robe.` / `Unesite ispravan datum.` / `Težina mora biti broj veći ili jednak nule.`; success `Paletni list je sačuvan.`
* `Novi` (new, the old app had none) next to `Snimi` starts a new sheet. Preview: not there yet.

## Grid

* Every pallet sheet (green grid). Clicking a row loads it into the form. Default order: newest first (date, then number). Preview: by number.
* Columns: `Broj` (60 px), `Datum` (85 px), `Palete za presipanje` (125 px), `Sifra robe` (75 px), `Naziv robe` (150 px), `Kvalitet` (110 px), `Tezina ram palete` (105 px), `Bruto tezina` (85 px), `Tezina ambalaze` (105 px), `Šifra kutija` (80 px), `Šifra kesa` (75 px), `Naziv kutija` (145 px), `Naziv kesa` (145 px), `Novih kutija` (80 px), `Polovnih kutija` (90 px), `Novih kesa` (75 px), `Polovnih kesa` (90 px). Weights `1,200.00`, counts whole numbers.
* `Tezina ambalaze` is not in the form: it is computed from the boxes and bags (count × packaging weight). The preview label computes it that way. The printed `NETO:` is `Bruto tezina` − `Tezina ram palete` − `Tezina ambalaze` (old printout: 4 − 5 − 4.5 = `-5.5`).
* `Brisanje` deletes the sheet in the form / selected in the grid after `Obrisati paletni list <broj>?`. Nothing selected: `Izaberite paletni list u tabeli.` Success: `Paletni list je obrisan.`
* Export name: `presipanje` (XML root `palletSheets`, rows `palletSheet`). Load error: `Paletni listovi nisu učitani.`

## Generated Documents & Printouts

* `Štampaj` prints the pallet label of the sheet in the form (`pallet-sheet/PalletSheetPrintout.tsx`), A4 portrait, as the old printout. Empty `Broj paletnog lista`: `Unesite broj paletnog lista.`
* Layout, centered, about 145 mm wide: `PL <broj>` in very large bold type; the goods name in a bordered box (large bold); a bordered box with `NETO:` (small bold italic) and the net weight (large bold); then a bordered table: `Datum:`, `Sledljivost:` (the `Palete za presipanje` text, small), `Naziv robe:`, `Kvalitet:` (value bold), `Težina ram palete`, `Bruto težina:`, `Kutija ( <box name>)` with `N: <new>` / `P: <used>`, `Kese (<bag name>)` with `N:` / `P:`, and a tall last row with a Code 128 barcode and its text under it. Weights as plain numbers (`5`, `4.5`, `-5.5`). Under the table, a rule and the print time in italics (`Subota, 19 Decembar 2026 u 01:06:45`).
* The barcode is the sheet number padded with `0` to 4 characters + the **print** date as ddmmyyyy (`77` printed on 19.12.2026 → `007719122026`), as in the old printout (the `Formiranje paleta` barcode uses the pallet's date). Shared helper `utils/palletBarcode.ts`.

## Data & Rules

* Own tables: `poured_pallets` (the sheet) and `poured_pallet_sources` (links to the frozen pallets in `pallets`).
* `Naziv robe` comes from `Voće` (`fruits`), `Kutije` / `Kese` from `Ambalaža` (`packaging`). TODO: whether new / used boxes and bags count in the packaging balance.
* The sheet number is what `Sledljivost` (`Paletni list robe`) traces back to the frozen pallets and their suppliers, and what `Otpremnica` names when the pallet is dispatched.
* Preview sample data (`src/screens/pallet-sheet/sampleData.ts`): packaging with a weight per piece (0.012–0.5 kg) for the label's `NETO:`; six sheets `PR1`–`PR6` of four fruits and six qualities, from one to three source pallets each, pallet weights 0 / 20 / 22.5 / 25 / 100 kg, some with used boxes or bags.

## Overrides of COMMON

* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši` under the form): only `Snimi` under the form; deleting is the toolbar button `Brisanje`, as in the old app.
* **Printing** (COMMON: `Štampaj` prints the list): `Štampaj` prints one pallet label. The grid's `Print...` prints the grid as usual.

## Differences from the Old App

* `Kupina konfitura` was misspelled `Kupuna konfitura`; the grid header `PaleteZaPresipanje` is written `Palete za presipanje`.
* Weights had four decimals (`0.0000`); here money-style two decimals, like `Formiranje paleta`.
