# Invoice Delivery Note Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Sales invoices and delivery notes (*računi - otpremnice*) to buyers: the header (buyer, dates, transport), the items (articles or free-text items) and a printout as invoice, invoice-delivery note or delivery note. The screenshots next to this file show the old window `fAKTURE` (entry tab in its three item states, list tab scrolled sideways).

## Identity

* Id / route: `invoice-delivery-note` / `#/invoice-delivery-note`. Opened by the `Obrada` → `Račun - otpremnica` menu item (no home tile).
* Header icon: 🧾 (the old one was a cash register). Title: `Računi-Otpremnice`.
* Toolbar: `Štampa`, `Nazad`; on `Pregled računa` also `Brisanje` (red X) before them.
* Record name in messages: `Račun` / `račun` (masculine: `je sačuvan`, `je obrisan`); items `Stavka` / `stavku` (feminine).
* Code: `frontend/src/screens/InvoiceDeliveryNoteScreen.tsx` (+ `.css`), tabs, form state and sample rows in `frontend/src/screens/invoice-delivery-note/`.

## Tabs

`Unos računa` (opens first) and `Pregled računa` (`ScreenTabs`).

## Tab `Unos računa`

The invoice header left (rounded panel, 380 px), the items right.

### Header panel

* `Račun broj:` (large bold) with the number in a large right-aligned box; `0` for a new invoice. Read-only, assigned on the first `SNIMI` as the highest number + 1.
* `Ime kupca` (label above, full width; text, max 80, required). Picked with 🔍 from the `customers` list shared with `Otpremnica`, still typeable; picking fills address and PIB. Preview: no 🔍 yet.
* `Adresa i mesto kupca` (label above, full width; max 100).
* `PIB` (label left; digits, max 13).
* `Datum računa`, `DPO` (date of turnover), `Valuta` (payment due) – three `DateField`s in a row, labels above; today for a new invoice.
* Label left, text: `Broj l.k.` (20), `Mesto istovara` (50), `Prikolica` (20), `Utovarna temperatura` (20), `Mesto utovara` (50; a new invoice takes the setting `Mesto utovara`, default `Loznica` as in the old app), `Vozac ime` (50), `Vozilo registracija` (20).
* `Napomena` (label above, 3-line text box) with the hint `Pri izradi otpremnice obavezno navesti brojeve paleta koje su izdate` shown in grey italic while it is empty.
* `SNIMI` under the panel saves the header. Checks, in this order: `Unesite ime kupca.` / `Unesite ispravan datum.` / `Valuta ne može biti pre datuma.`; success `Račun je sačuvan.`

### Items

* Top right: `Z.A. FRUIT d.o.o.` in red bold italic over a line, and the button `Tekstualna stavka` (notepad icon) which switches the item editor between an **article item** and a **text item**. The preview starts with the article item.
* **Article item:** `Šifra` (large bold label; article code, max 10) with the article's name in a wide box after it (`Nema artikla sa tom šifrom.` for an unknown code); `Kolicina` (money field) followed by three small boxes (the first shows the unit `JM`; the other two TODO); `Cena` (locked, the article's price with **4 decimals**, `0.0000`); `Rabat %` (money field) and a wide box at the right (TODO). `Kolicina` is locked until a known code is typed (the old app showed it greyed).
* **Text item:** `Tekst za stampu` (text box, the line printed instead of an article name), radio buttons `Po ceni bez PDV` (default), `Po prodajnoj ceni`, `Po iznosu za naplatu` (how `Cena iz fakture` is meant); `Kolicina`, `Cena iz fakture`, `Rabat %` (money fields), `Osnovica za PDV` (locked); `JM` (text, `kg`), `Procenat poreza` (money field, `10.00`), locked `Porez`, `Cena` (`0.000`, 3 decimals), `Krajnji iznos za naplatu`. TODO: formulas of the locked fields for each radio button (the preview leaves them at 0).
* Buttons `Snimi` (save the item), `Brisanje` (delete the selected item), `Novi dok.` (start a new invoice), status message beside them. They are enabled once the header is saved (disabled for a new, unsaved invoice, as in the old screenshot).
* Red detail grid, the items of the invoice in the form, by `Rb.`: `Rb.` (55 px, right), `Naziv artikla` (fills), `Količina` (85 px, `1,200.00`), `Polj.por. %` (85 px), `Cena` (85 px), `Porez%` (80 px), `PDV` (95 px, the item's VAT amount). The old grid had more columns to the right (scroll arrow); the new one adds `Osnovica` and `Vrednost` (95 px, `1,200.00`). Clicking an item loads it into the editor (in its own mode).
* Export name: `stavke-racuna` (root `invoiceItems`, rows `invoiceItem`).
* Preview: `SNIMI`, the item `Snimi` (also Enter in an item field), `Brisanje` and `Štampa` show `Još nije urađeno.`; `Novi dok.` clears the form; `Tekstualna stavka` switches the editor.
* The old window opened with an empty item area (first screenshot); the item editor appears once the header is saved with `SNIMI`.

## Tab `Pregled računa`

* Top framed panel with the selected invoice: `Kupac:`, `BROJ:`, `Datum:`, `Iznos:` (total with VAT, `1,200.00`), `Napomena:` (all read-only), and the framed group `Štampati` with radio buttons `Račun` (default), `Račun-otpremnica`, `Otpremnica`: which document `Štampa` prints. The status message is at the right end.
* Left, results grid (COMMON, dark): every invoice, newest first. It scrolls sideways. Columns: `Broj` (75 px, right), `Datum` (95 px), `Kupac` (220 px), `DPO` (95 px), `Valuta` (95 px), `Rabat` (95 px, money: the discount amount), `MestoPrometa` (130 px), `Mesto_izdavanja` (140 px), `Vozac` (110 px), `Vozilo` (100 px), `Prateci_dok` (150 px), `Napomena` (150 px), `Vrednost` (110 px, money, total with VAT), `RacunID` (85 px). `MestoPrometa` is `Mesto istovara`, `Mesto_izdavanja` is `Mesto utovara`; `Prateci_dok` has no field on `Unos računa` and is left out when implemented.
* Right, red detail grid: the items of the selected invoice: `Red. Broj` (70 px), `Naziv artikla` (fills), `Količina` (85 px), `Prodajna cena` (90 px, price with VAT); more columns to the right in the old app; the new one adds `Cena`, `Rabat %`, `PDV`, `Vrednost`.
* Double-click / Enter on an invoice opens it in `Unos računa`.
* `Brisanje` deletes the selected invoice after `Obrisati račun <broj>?`; `Štampa` prints the selected invoice as chosen in `Štampati` (none selected: `Izaberite račun u tabeli.`). Preview: `Brisanje` shows `Još nije urađeno.`; `Štampa` prints `Račun` and shows `Još nije urađeno.` for the other two.
* Export names: `racuni` (root `invoices`, rows `invoice`), `stavke-racuna`.

## Generated Documents & Printouts

* `Štampa`: `Račun`, `Račun-otpremnica` or `Otpremnica` for the invoice in the form (`Unos računa`; the `Štampati` choice applies there too, so it moves above both tabs when implemented – the preview prints `Račun` there) or the selected one (`Pregled računa`).
* **`Račun`** (`invoice-delivery-note/InvoicePrintout.tsx`), A4 portrait, as the old printout:
  * The documents' company block and the `Kupac:` box, as on the `Otpremnica` printout (`components/DocumentHeader.tsx`).
  * Right, small: `Datum:`, `Valuta:`, `DPO:` (`Datum prometa`), `Mesto izdavanja:`, `Mesto prometa:` (`Mesto izdavanja` = `Mesto utovara`, `Mesto prometa` = `Mesto istovara`).
  * `Račun broj:<broj>`, then a bordered table `Naziv`, `Količina`, `Jm`, `Cena bez PDV-a`, `Rabat %`, `Osnovica`, `PDV %`, `PDV`, `Prodajna cena`, `Vrednost` (amounts `1,200.00`).
  * `Slovima:<amount in words>` (`utils/amountInWords.ts`, e.g. `stočetiridinara 75/100 para`) left; right a box `Vrednost bez popusta`, `Obračunati popust`, `Poreska osnovica`, `PDV`, `Ukupno za naplatu` (bold).
  * `Napomena:` with the two fixed lines `-Za dane kašnjena obračunava se zakonska kamata` and `-Potpisivanjem računa kupac potvrđuje da je izvršio organoleptički i kvantitativni prijem robe. Naknadne reklamacije ne uvažavamo.`, then the invoice's note.
  * Signatures: `Robu fakturisao`, `M.P.`, `Odgovorno lice`; `Vozač:` / `Vozilo:` / `Potpis:`; `Robu primio` with `Potpis:` and `Broj l.k.:`.
* TODO: `Račun-otpremnica` and `Otpremnica` – no screenshots of those printouts yet (the preview shows `Još nije urađeno.`).

## Data & Rules

* Tables `invoices`, `invoice_items` and `customers` (shared with `Otpremnica`); numbers are highest + 1. TODO: which articles can be sold (fruits from `Voće`? packaging?); tax rates from `Porezi` (`Polj.por. %`, `Porez%`).
* Amounts in the preview: item base = quantity × price × (1 − rabat %), `PDV` = base × `Porez%`, `Prodajna cena` = price × (1 + `Porez%`), `Vrednost` = sum of base + VAT. TODO: confirm, including what `Polj.por. %` changes.
* Sample data (preview): 4 invented invoices to invented companies (one cash sale without PIB, one with a discount, one without items), with article and text items (`Prevoz do kupca`).

## Overrides of COMMON

* **Proposed number** (COMMON: proposed and editable): `Račun broj:` is read-only, `0` until the first `SNIMI` assigns the highest number + 1.
* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši` under the form): the header has only `SNIMI`; the items have `Snimi` / `Brisanje` / `Novi dok.`; deleting an invoice is the toolbar button `Brisanje` on `Pregled računa`, as in the old app.
* **Printing** (COMMON: `Štampaj` prints the list): the toolbar button is `Štampa` and prints one invoice as the chosen document. The grids' `Print...` prints a grid as usual.

## Differences from the Old App

* Title: the home menu item is `Račun - otpremnica`; the screen keeps the old heading `Računi-Otpremnice`.
* The old printout wrote `Racun broj:` and `DPD:`; here `Račun broj:` and `DPO:` (the screen's label).
* The old `Utovarna temperatura` field showed `Loznica` (a place) in a new invoice; here it starts empty.
* Double-click in `Pregled računa` opening the invoice in `Unos računa` is new (as on Zamrzavanje).
