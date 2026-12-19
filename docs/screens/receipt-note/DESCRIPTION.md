# Receipt Note Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, lookups, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

This file describes the screen **as it is built now** (`frontend/src/screens/ReceiptNoteScreen.tsx`). The screenshots next to it show the old app; differences are listed at the end.

## Identity

* Id / route: `receipt-note` / `#/receipt-note`. Opened by the `Prijemni list` home tile and menu item.
* Header icon: 🧺. Title: `Prijemni list`.
* Toolbar: `Štampaj spisak` (🖨️), `Štampaj prijemni list` (🧾), `Štampaj IP` (🏷️), `Nazad`.
* Record names in messages: `Prijemni list` / `prijemni list` (masculine) for notes, `Stavka` / `stavku` (feminine) for items.
* Load error (all lists at once): `Prijemni listovi nisu učitani.` with `Pokušaj ponovo`.

## Tabs

Two tabs (COMMON): `Unos podataka` (opens first) and `Listanje prijemnih listova`.

## Tab `Unos podataka`

Left: the note's header (300 px panel; in a short window it scrolls, as COMMON "Window" says, and nothing in it shrinks). Right: the item form, `Novi` / `Snimi` / `Briši`, the items grid and a red italic note under it: `NAPOMENA: Na paletni list treba prijaviti samo jednu stavku voća i do dve stavke ambalaže (nova i stara)` (a reminder only; nothing is enforced).

### Header panel (left)

* `Novi prijemni list` (small button with the `Novi` icon 📄 before the text, top right of the panel): closes the open note and starts an empty one: today's date, `Rok isplate u danima` from the setting `Rok isplate` (Formiranje paleta → Podešavanje; `60` if it was never saved or isn't a whole number), `Žiralno`, a newly proposed number; cursor in `Sifra dobavljaca`.
* `Otkupno mesto` – dropdown of the purchase points; the first one is selected at start.
* `Broj dokumenta` (bold label) – text, max 20, then 🔍.
  * For a new note it is proposed as the next number only, without a slash: 1 + the highest number before the slash of all notes (`9536/2` → `9537`, `99` → `100`). The user adds `/<Otkupno mesto>` by hand. Changing `Otkupno mesto` doesn't change it; it can be overwritten and must be unique. If it can't be proposed: `Broj dokumenta nije predložen.`
  * 🔍 opens the lookup `Prijemni listovi` (columns as in the listing tab, but `Dobavljac` 240 px) with the notes of the supplier in `Sifra dobavljaca` (all notes when that is empty). Picking one opens it.
  * Enter opens the note with the typed number; if there is none while another note is open: `Prijemni list sa brojem <broj> ne postoji.`
* `Datum` – date (COMMON date field); today for a new note.
* `Sifra dobavljaca` – text, max 10, then 🔍 (lookup `Dobavljači`: `Šifra` 70 px, `Ime i prezime` 220 px, `Adresa` 160 px, `Mesto` 120 px). The green framed box under it shows the supplier's name (bold), address, city and `Matični broj: …`, each on its own line (a line is left out when empty; COMMON, "Lookup"; unknown: `Nema dobavljača sa tom šifrom.`)
* `Rok isplate u danima` – whole number, max 4 characters.
* `Tip isplate` – framed radio group `Žiralno` / `Robno` / `Gotovina`.
* `Napomena` – multi-line text, 80 px tall (can be dragged taller), max 200 (printed after `Napomena o kvalitetu zaprimljene robe:`).
* `Kreiraj prijemni list` – large green round check button at the bottom (`K` underlined). For a new note it creates it and unlocks the item form; for an open note it saves the header changes. Success: `Prijemni list je sačuvan.` Checks, in this order:
  * `Rok isplate u danima` not a whole number → `Rok isplate mora biti ceo broj veći ili jednak nuli.`
  * no `Otkupno mesto` → `Izaberite otkupno mesto.`
  * `Broj dokumenta` empty → `Unesite broj dokumenta.`; taken → `Prijemni list sa brojem <broj> već postoji.`
  * bad `Datum` → `Unesite ispravan datum.`
  * `Sifra dobavljaca` empty → `Izaberite dobavljača.`; unknown → `Dobavljač sa šifrom <šifra> ne postoji.`

### Item form (right)

Locked (greyed) until the note exists. Row 1: `Vrsta voća` (dropdown of fruits), `Ambalaža` (dropdown of packaging), `Tezina` + `grama`. Then `Cena`, `Bruto` + `Kg`, `Neto` + `Kg` on the left and the crate counters on the right: titles `Novih` and `Starih` (bold italic, underlined), each with `Primljeno` and `Izdato`. Number fields are right-aligned (max length: `Tezina` 10, `Cena` / `Bruto` / `Neto` 12, counters 6); `Tezina` and `Neto` have an orange frame.

* Choosing `Vrsta voća` (listed by name) fills in the fruit's defaults from `Voće`: `Cena` when it is not `0`, and `Ambalaža` with its `Tezina` when the fruit has a `Šifra ambalaže`.
* Choosing `Ambalaža` fills `Tezina` with that packaging's weight (grams); it can be changed per item.
* **Neto** = `Bruto` − (`Primljeno` novih + `Primljeno` starih) × `Tezina` / 1000, never below 0. It is recalculated when `Bruto`, `Tezina`, `Ambalaža` or a `Primljeno` field changes, and can be typed over afterwards.
* New item: fruit and packaging empty, `0.00` in the decimal fields, `0` in the counters.
* `Snimi` checks, in this order: no fruit → `Izaberite vrstu voća.`; no packaging → `Izaberite ambalažu.`; `Tezina` / `Cena` / `Bruto` / `Neto` not a number ≥ 0 → `<Polje> mora biti broj veći ili jednak nuli.`; a counter not a whole number → `Broj ambalaže mora biti ceo broj veći ili jednak nuli.`
* Messages: `Stavka je sačuvana.`, `Obrisati stavku <Vrsta voća> <Neto> kg?`, `Izaberite stavku u tabeli.`, `Stavka je obrisana.`; not found: `Stavka ne postoji.`
* The item's VAT rate is taken from its fruit when it is saved.

### Items grid

Detail grid (red header; COMMON, "Grid"). Default order: as entered. Export name `stavke-prijemnog-lista`. Load error: `Stavke nisu učitane.`

| Label | Field | Width | Align / format |
|---|---|---|---|
| `Artikl` | fruit name | fills | left |
| `Bruto` | gross | 76 px | right, `1,200.00` |
| `Neto` | net | 76 px | right, `1,200.00` |
| `Cena` | price | 84 px | right, `1,200.00` |
| `Ambalaza` | packaging name | 140 px | left |
| `Prim. novih` / `Izdato novih` / `Prim. starih` / `Izdato starih` | counters | 80 px each | right |

## Tab `Listanje prijemnih listova`

* `Otkupno mesto` dropdown above the left grid; empty at first, and empty shows no notes.
* **Left grid** (`Prijemni listovi`, newest first): `Broj Prijemnice` 115 px right (label on two lines), `Datum` 90 px right (`14.6.2021`), `Dobavljac` fills (`(<šifra>) <ime>`). Export name `prijemni-listovi`. Clicking a note shows its items on the right (`Učitavanje…` meanwhile; they are reloaded whenever this tab is opened) (it does not open it for editing; that is done in `Unos podataka` with the 🔍 next to `Broj dokumenta`).
* Under it: `Briši prijemni list` (red X) deletes the selected note with its items after `Obrisati prijemni list <broj> <dobavljač>?` → `Prijemni list je obrisan.`; nothing selected: `Izaberite prijemni list u tabeli.` If that note was open in `Unos podataka`, a new note is started there.
* **Right grid** (items of the selected note; detail grid, red header): `Datum` 90 px (the note's date), `Naziv` fills, `Cena` / `Bruto` / `Neto` 70 px, `Ambalaza` 124 px, `Primljeno novih` 95 px, `Izdato novih` 80 px, `Primljeno starih` 95 px, `Izdato starih` 80 px; `Datum` and numbers right-aligned. Export name `stavke-prijemnog-lista`.

## Generated Documents & Printouts

The print buttons act on the note open in `Unos podataka`, or on the note selected in `Listanje prijemnih listova`, depending on the active tab. An error while preparing a printout is shown in that tab's status line (`Štampa nije uspela.` if Go gives no message).

1. **`Štampaj spisak`** – company report (`CompanyReport`, COMMON.md) `Finansijski izveštaj zaduženja za dan:` with the date underlined (`14.06.2021`): all notes of that date (any purchase point) in creation order. Columns `Broj`, `Datum`, `Osnovica`, `Stopa` (`10 %`), `Pdv`, `Ukupno`; `Ukupno:` row with the sums of `Osnovica`, `Pdv`, `Ukupno`; signature `(dokument obradio)`. The date is the `Datum` field (Unos) or the selected note's date (Listanje).
2. **`Štampaj prijemni list`** – one A4 page:
   * **Top: `Priznanica - Otkupni list <broj>`.** Company block with `Tekući račun`, the purchase point's name (italic) top right; supplier box (code, name bold italic, address and city, `PIB:`, `Tekući račun:`); table `Naziv`, `Bruto:`, `Neto:`, `Cena bez PDV`, `Osnovica`, `stopa`, `Pdv`, `Ukupno` with a totals row (Bruto, Neto, Osnovica, Pdv, Ukupno); `<datum>, <otkupno mesto>`, `Način isplate: <tip>`, `Rok isplate: <n> dana.`, `Prosečna težina gajbica: <Neto ukupno / gajbe primljene> kg.`; on the right `Ukupna vrednost predate robe:`, `Ukupno finansijsko/robno razduženje:`, `Trenutno stanje prema dobavljaču:` (with `+` when positive); `M.P.`, signatures `(robu primio)` / `(robu predao)`; `Napomena o kvalitetu zaprimljene robe: <Napomena>`.
   * **Bottom: `REVERS BROJ: <broj>`.** Company block, supplier box (without account), `Datum:<datum>`; table `Ambalaža` | `Primljeno` (`Nova`, `Stara`) | `Izdato` (`Nova`, `Stara`), one row per packaging kind (`1.Gajba 6/1`, …, in packaging order); on the right `Ukupno izdato ambalaže:`, `Ukupno primljeno ambalaže:`, `Trenutno stanje:`, `Od toga:` `Novih:` / `Starih:`; `M.P.`, signatures `(ambalažu izdao)` / `(ambalažu preuzeo)`.
   * Balances are over **all** the supplier's notes: goods value = sum of item totals with VAT; razduženje = the supplier's payments (financial + goods); stanje = value − payments. Packaging: sums of the four counters; stanje = received − issued.
3. **`Štampaj IP`** – pallet label for the selected item (grid row in Unos, right grid in Listanje): `IP <broj>`, the fruit name, the net weight very large, `NETO TEŽINA`, a table `Datum:` / `<fruit>` `<neto> kg.` / `Broj gajbica:` **Izdato novih**, a Code 128 barcode of the note number's leading digits (before any `/`, at least 4, e.g. `0099`, `9525`) + the print date as `ddmmyyyy`, and the print time in the footer (`Četvrtak, 17 Decembar 2026 u 17:58:08`).

Amounts: `Osnovica` = round(Neto × Cena, 2); `Pdv` = round(Osnovica × stopa / 100, 2); `Ukupno` = Osnovica + Pdv. Sums add the rounded values.

## How the Numbers Fit Together

What each number on an item means, and what changes when it is edited.

* **Crates, `Novih` / `Starih`:** `Novih` are new crates and `Starih` old (used) ones, the same split as the `Stara ambalaza` flag on `Ambalaža`. My reading, not confirmed against the old app.
  * `Primljeno` = crates the supplier brought in, full of fruit.
  * `Izdato` = empty crates handed to the supplier to take away.
* **Weights:**
  * `Tezina` is one empty crate's weight in grams.
  * `Bruto` is the weighed fruit with its crates.
  * `Neto` = `Bruto` − crates received (new + old) × `Tezina` / 1000, in kg. It is recalculated when `Bruto`, `Tezina`, `Ambalaža` or a `Primljeno` counter changes, and can be typed over afterwards.
  * `Izdato` doesn't change the weights: empty crates given out aren't weighed with the fruit.
* **Money:** per item `Osnovica` = round(`Neto` × `Cena`, 2), `Pdv` = round(`Osnovica` × the fruit's VAT rate / 100, 2), `Ukupno` = `Osnovica` + `Pdv`. A note's total is the sum of its items' rounded values.
* **Where an item's numbers go:**
  * **Supplier balance** (printed receipt note, `Kartica` / `Stanje dobavljača`): goods value = Σ `Ukupno` over all the supplier's notes, minus the payments on `Isplate` (Žiralno and Gotovina as financial, Robno and Razlika u ceni as goods). Read fresh every time, so editing an item changes it at once.
  * **Packaging balance** (`Revers` on the printed note, `Pregled zaduženja ambalaže`): per packaging, received (new + old) − issued (new + old). Also read fresh.
  * **Daily report and KEP:** `Štampaj spisak` sums the day's notes when printed. An automatic KEP entry stores its debit when saved, so after editing a note's items the KEP entry has to be saved again to follow.
  * **Pallets** (`Formiranje paleta`): a pallet's `Masa robe` = its items' `Neto`, its crates = received new + old, `Masa ambalaže` = crates × `Tezina` / 1000, `Bruto` = these + the pallet's weight. They are computed when read, so editing an item changes the pallet. An item on a pallet can't change its fruit or be deleted; while that pallet is on a freezing it can't be changed at all.
* **Changing the fruit** of an item takes the fruit's default `Cena` and `Ambalaža` / `Tezina` again (which recalculates `Neto`); the VAT rate is the fruit's at the time the item is saved.

## Data & Rules

* Tables `receipt_notes` (number unique, purchase point, date, supplier by internal id, payment days and type, note) and `receipt_note_items` (fruit, packaging and its weight, price, gross, net, VAT rate, four counters). Deleting a note deletes its items.
* Suppliers, packaging and purchase points used by a note can't be deleted (`Dobavljač ima prijemne listove ili isplate i ne može se obrisati.`, `Ambalaža se koristi na prijemnim listovima i ne može se obrisati.`, `Otkupno mesto ima prijemne listove ili knjiženja u KEP-u i ne može se obrisati.`).
* Fruits come from the `Voće` screen, supplier payments from `Isplate` (`supplier_payments`).
* Sample data (`wails dev`): 36 notes at `Subotica`, `Caric` and `KOTRAZA`: 30 dated 10.–24.6.2021, numbered both ways (`95`–`108`, `9524/2`–`9536/2`, and `166/1`, `166/2`, `166/3` entered out of order to try sorting), plus `109`–`113` and `9537/2` in 2025 and 2026 (the KEP screen's automatic entries come from them); every one has 1–3 items; supplier `300084` has thirteen, `300083` five (so the `Broj dokumenta` 🔍 lists several). Note `99` has the three items from the old screenshot. Payments for `300084`, `300083` and `30099`. Only seeded into an empty `receipt_notes` table.
* Items on a pallet sheet (`Formiranje paleta`) can't be deleted (`Stavka je na paletnom listu <broj> i ne može se obrisati.`), nor their note (`Prijemni list ima stavke na paletnom listu <broj> i ne može se obrisati.`), nor change their fruit (`Stavka je na paletnom listu <broj>, pa se vrsta voća ne može promeniti.`); while that pallet is on a freezing they can't be changed at all (`Stavka je na paletnom listu <broj> koji je na zamrzavanju i ne može se menjati.`).
* TODO: in the old listing some dates are red; what that means is unknown, so all dates are black.

## Overrides of COMMON

* **Toolbar** (COMMON: one `Štampaj` for the list): three print buttons, `Štampaj spisak`, `Štampaj prijemni list` and `Štampaj IP`.
* **Layout** (COMMON: one form, buttons and one grid): two tabs; `Unos podataka` has a header form with its own save button (`Kreiraj prijemni list`) beside the item form with `Novi` / `Snimi` / `Briši`; `Listanje prijemnih listova` has two grids (notes and their items) and its own `Briši prijemni list`.
* **`Štampaj spisak`** (COMMON: every report ends with `*** Kraj izveštaja ***`): no end row; it ends with the `Ukupno:` row and the signature line, as in the old report.

## Differences from the Old App

* `Novi prijemni list` is new: the old screen had no visible way to start another note.
* The old screen showed the supplier lookup in its own window; here it is a dialog over the screen. The 🔍 next to `Broj dokumenta` is new.
* `Broj gajbica` on the IP label shows `Izdato novih` (the old label printed `0`).
* The listing's number column is `Broj Prijemnice` (old: `Broj pr. lista`).
* A new note's `Broj dokumenta` is proposed without the `/<otkupno mesto>` part; it is typed by hand.
* The listing's dates are all black (see TODO).
