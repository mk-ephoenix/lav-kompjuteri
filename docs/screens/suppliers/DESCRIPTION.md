# Suppliers Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

This file describes the screen **as it is built now** (`frontend/src/screens/SuppliersScreen.tsx`). The screenshots next to it show the old app: the screen with its right-click menu, the ID cards, the purchase contract (screenshots 161344–161359, the source of the contract text) and the printed list. Differences are listed at the end. Open questions are marked `TODO`.

## Identity

* Id / route: `suppliers` / `#/suppliers`. Opened by the `Dobavljači` home tile or `Šifarnik` → `Dobavljači`.
* Header icon: person (`🧑‍💼`). Title: `Dobavljači`.
* Toolbar: `Kartica` (card icon, opens a menu), `Ugovor` (scroll icon, opens a menu), `Štampaj`, `Nazad`.
* Record name in messages: `Dobavljač` / `dobavljača` (masculine: `je sačuvan`, `je obrisan`).

## Form Panel

At the left of the screen, as wide as its fields.

* Top row: `Sifra dob` (short, digits, max 10) and `Ime` (wide, max 60).
* Left column: `Adresa` (max 60), `Mesto` (max 40), `Telefon` (short, max 30).
* Right column, two fields per row: `Maticni broj` (max 13) and `PIB` (max 9); `Resenje` (max 20) and `BPG` (max 12); `Tekuci racun` (wide, max 25); `Sabirno mesto` (wide): a dropdown of the purchase points (`Otkupno mesto` screen) as `<Sifra> – <Naziv>`, with an empty first choice (none, stored as `0`). It shows `Učitavanje…` while they load; if they can't be loaded the field keeps the stored value and shows `Otkupna mesta nisu učitana.` under it in red with a `Pokušaj ponovo` button (until then `Snimi` leaves the `Sabirno mesto` check to the database).

## Action Buttons

* `Novi` proposes the next code (highest all-digit code + 1) in `Sifra dob`, selected so typing replaces it.
* `Snimi` checks, in this order:
  * `Sifra dob` empty → `Unesite šifru dobavljača.`
  * `Sifra dob` not digits only → `Šifra sme da sadrži samo cifre.`
  * `Ime` empty → `Unesite ime dobavljača.`
  * `Maticni broj` not empty and not 13 or 8 digits → `Matični broj mora imati 13 cifara (JMBG) ili 8 cifara (matični broj firme).`
  * `PIB` not empty and not 9 digits → `PIB mora imati 9 cifara.`
  * `BPG` not empty and not 12 digits → `BPG mora imati 12 cifara.`
  * `Sabirno mesto` not an existing purchase point → `Otkupno mesto sa šifrom <n> ne postoji.`
  * When an existing supplier is edited, `Maticni broj`, `PIB`, `BPG` and `Sabirno mesto` are checked only if they changed, so suppliers saved before these checks (or brought over from the old app) can be edited without fixing them first.
  * code used by another supplier → `Dobavljač sa šifrom <code> već postoji.`
* The code of an existing supplier may be changed. A new supplier appears at the **top** of the list; an edited one stays in place. If a ticked supplier's code changes, it stays ticked.
* `Briši` also removes the supplier's tick.
* `Uvoz dobavljača` (📥, after `Briši`; disabled until the purchase points are loaded) opens the import dialog (see [Import](#import-uvoz-dobavljača)).
* Not found: `Dobavljač sa šifrom <code> ne postoji.`

## Suppliers Grid

* **Default order:** newest supplier first.
* **Columns:**

  | Column | Width | Field |
  |---|---|---|
  | (checkbox) | 32 px | ticks a row for `Kartica` → `Označeni`; the header checkbox ticks / unticks all rows shown (tooltip `Označi sve`). Ticking doesn't load the row; Space ticks / unticks the selected row. |
  | `Šifra` | 70 px | code |
  | `IME` | 250 px | name |
  | `Adresa` | 200 px | address |
  | `Mesto` | 120 px | city |
  | `Telefon` | 110 px | phone |
  | `Tekući račun` | 150 px | bank account |
  | `BPG` | 125 px | farm registration number |
  | `PIB` | 110 px | tax id |
  | `Broj rešenja` | 130 px | decision number |
  | `Matični broj` | 125 px | registration number (JMBG / company number) |
  | `Sabirno mesto` | 140 px | the purchase point's name (its number if it no longer exists; empty for none) |

* **Export:** name `dobavljaci`; XML root `suppliers`, one `supplier` per row.
* **Load error:** `Dobavljači nisu učitani.`

## Import (`Uvoz dobavljača`)

Adds many suppliers at once from a table (e.g. the old app's list saved from Excel). Same dialog as `Uvoz isplata` on Isplate (shared `components/ImportDialog`: file or paste, column dropdowns, preview with `Red` / `Greška`, `Ispravnih redova: N, sa greškom: M.`, `Štampaj`, `Uvezi` / `Otkaži`).

* **Columns:** `Šifra` (šifra dobavljača, šifra dob.), `Ime` (ime i prezime, naziv, dobavljač), `Adresa`, `Mesto` (grad), `Telefon` (tel.), `Matični broj` (jmbg, mb), `PIB`, `Rešenje` (broj rešenja), `BPG` (broj gazdinstva), `Tekući račun` (tekuci, račun, žiro račun), `Sabirno mesto` (otkupno mesto), or `Preskoči`. `Šifra` and `Ime` are required columns.
* **Values:** codes formatted by Excel (`2,855`) are read as `2855`. Spaces and dashes in `Matični broj`, `PIB` and `BPG` are dropped; a 12-digit `Matični broj` gets back the leading `0` Excel drops from a JMBG (7 digits → 8 for a company number). `Sabirno mesto` is a purchase point's `Sifra` or its name (ignoring capitals and diacritics); empty or `0` = none.
* **Row errors**, in this order: `Nema šifre dobavljača.`, the form's messages (`Šifra sme da sadrži samo cifre.`, `Unesite ime dobavljača.`, `Matični broj …`, `PIB …`, `BPG …`), `Dobavljač sa šifrom X već postoji.` (already saved: skipped, never overwritten), `Nepoznato sabirno mesto: …`, `Isto kao red <n>.` (same code earlier in the file).
* **`Uvezi`** saves all valid rows in one transaction (all or nothing), in file order, so the last row becomes the newest. Then e.g. `Uvezen 1 dobavljač.`, `Uvezena 3 dobavljača, 1 red preskočen.`, `Uvezeno 25 dobavljača.` A save error names the file row: `Red n: …`.

## Generated Documents & Printouts

### Suppliers List (`Štampaj`, grid `Print...`)

* Title `Dobavljači`. Columns: `Šifra`, `Ime i prezime`, `Adresa`, `Mesto`, `Telefon`, `Broj rešenja`, `Tekući račun`, `Matični broj`, `Sabirno mesto`.

### Supplier ID Cards (`Kartica`)

* Menu under `Kartica`:
  * `Izabrani dobavljač` – the card of the supplier loaded into the form (disabled if none).
  * `Označeni (<n>)` – cards of the ticked suppliers, in the grid's order; ticked suppliers hidden by a search come last (disabled if none).
  * `Svi u tabeli (<n>)` – cards of all rows the grid shows (disabled if none).
  * `Prazne kartice` – a sheet of 8 blank cards to fill in by hand.
* A4 portrait, 8 cards per page (2 columns × 4 rows), each 85 × 54 mm with a rounded border.
* Card content: `ID :` (card serial number – not stored yet, printed empty), `Matični`, `Rešenj`, `Tekući` at the top left; a Code 128 barcode of the card code at the top right; `Z.A. FRUIT d.o.o.` as a light grey watermark; the supplier's name large in the middle; address and city under it; `Šifra :` with the card code at the bottom.
* Card code = supplier code `/` two-digit current year, e.g. `300075/26`.
* On a filled card, missing fields stay empty; on a blank card every field is a line to write on.

### Purchase Contract (`Ugovor`)

* Menu under `Ugovor`:
  * `Izabrani dobavljač` – the contract filled in for the supplier loaded into the form (disabled if none).
  * `Prazan ugovor` – the contract with blank lines where the seller's details go.
* A4 portrait. Title `UGOVOR O KUPOPRODAJI VOĆA BROJ <number>`, the parties, sections `1. PREDMET UGOVORA` through `7. TRAJANJE I RASKID UGOVORA, REŠAVANJE SPOROVA I OSTALO`, and signature blocks `Za kupca` (with the director's name), `M.P.`, `Za prodavca`. The full text is transcribed from the old contract (screenshots 161344–161359), with obvious typing errors corrected and the wording unchanged (`components/PurchaseContract.tsx`).
* Filled in from the supplier and the company:
  * number: supplier code `/` current year, e.g. `300075/2026`
  * date: today, `15.12.2026`; place: `Subotici` ("u Subotici")
  * seller: name, city (or the address if the city is empty), `Matični broj`, decision number, bank account; land-tax year: current year
  * fruit: `Sveža malina i višnja roda <current year>.`; approximate quantity: blank line to fill in
  * buyer: `Z.A. FRUIT d.o.o. 14000 Valjevo, Branka Miljkovica 8/A`, registration number `17283898`, represented by director `Aleksandar Cupic`
  * empty values print as blank lines
* The company details, contract place and fruit are fixed values (`utils/appInfo.ts`). TODO: take them from settings.

## Data & Rules

* Stored fields (table `suppliers`): code, name, address, city, phone, registration number, decision number, bank account, tax id (PIB), farm id (BPG), collection point. An internal id (not shown) gives the newest-first order.
* `Šifra` is required, digits only, unique, and kept as text so leading zeroes survive.
* `Ime` is required. All other fields are optional; `Matični broj` (13 or 8 digits), `PIB` (9) and `BPG` (12) are checked when filled in, the rest is free text limited only by the form's lengths.
* Sample data: 26 invented suppliers.
* `Sabirno mesto` stores a purchase point's `Sifra` (0 = none). A purchase point that is a supplier's collection point can't be deleted (`Otkupno mesto je sabirno mesto dobavljača i ne može se obrisati.`, on the Otkupno mesto screen).
* Sample data: several suppliers have a collection point, most have none.
* A supplier with receipt notes or payouts can't be deleted: `Dobavljač ima prijemne listove ili isplate i ne može se obrisati.`

## Overrides of COMMON

* **List printout** (COMMON: A4 portrait): A4 **landscape**, because the list has nine columns.

## Differences from the Old App

(In addition to the ones in COMMON.)

* **Checkbox column** in the grid and the `Kartica` menu (`Izabrani dobavljač` / `Označeni` / `Svi u tabeli` / `Prazne kartice`) are new: the old app printed cards without a choice. Same for the `Ugovor` menu (`Izabrani dobavljač` / `Prazan ugovor`).
* **ID card serial number** (`ID :`) is not stored yet and prints empty. TODO: find out where the old app's number came from.
* **Company details, contract place, fruit and director** are fixed values for now instead of settings.
