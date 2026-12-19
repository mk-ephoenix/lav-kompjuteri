# Missing and not-final features

Nothing on the home screen is a dead end: every tile and menu item opens a screen. The list has four parts:

- **A. Missing:** not built at all. It has to be added.
- **B. Built, but not final:** it works today, but it was decided "for now", taken from a guess, or may change. It may stay as it is.
- **C. Open questions:** decisions not taken yet, which block building or settling something.
- **D. Checks to do in the app:** built, but nobody has tried it in the real window yet.

---

# A. Missing

## A1. Screens that are only previews (16)
They show the layout with sample data. Nothing is saved, loaded from the database or calculated yet.

| Serbian | English |
|---|---|
| Porezi | Taxes |
| Izveštaji (main screen, the sub-screens and all menu reports) | Reports |
| Pregled zaduženja ambalaže / Ambalaža - pregled | Packaging Balance |
| Račun - otpremnica | Invoice / Delivery Note |
| Otpremnica (Lista utovara) | Dispatch Note |
| Radni nalog | Work Order |
| Paletni list (Presipanje) | Pallet Sheet |
| Dnevna evidencija rada hladnjače | Cold Storage Log |
| Sledljivost | Traceability |
| Prenos u knjigovodstvo | Accounting Export |
| Ugovor o pružanju usluga, o otkupu, o zakupu vozila | Three contracts (they print; the 🔍 picks from the descriptions aren't built) |
| O programu | About |
| Revizija | Audit |
| Reindeks baza | Reindex Database |

## A2. Data and screens that don't exist
- **Settings screen (Podešavanje):** the only settings so far are on a tab in Formiranje paleta. These are planned but have nowhere to be edited:
  - payment term (`Rok isplate`) and tax rates (`Poreska stopa`, `Poreska stopa firme`);
  - the company's `Rešenje`;
  - crate prices `Cena gajbe 1` / `2`;
  - `Postoji više otkupnih mesta`;
  - the contract place and court;
  - `Mesto utovara`.
- **One app for several clients** (from `circle back.txt`): the company's details now come from `Ostalo` → `Podaci o firmi`. Still the same for every client:
  - the fixed wording of the contracts (e.g. crate prices `300` / `500 dinara` and the company's line of business in Ugovor o otkupu and Ugovor o pružanju usluga);
  - the company's `Rešenje`, which is still on Formiranje paleta → `Podešavanje`.
- **Customers list** (`customers`), shared by Otpremnica and Računi.
- **Tables for the preview screens:** about 20 new tables in total, including tax rates, invoices, dispatch notes, work orders, poured pallets, packaging documents and opening balances, and log entries.

## A3. Missing parts of the finished screens
- **Dobavljači (Suppliers):**
  - the ID-card serial number is not stored and prints empty.
- **Voće (Fruit):** the VAT rate is fixed at 10 % until Porezi is built.
- **Prijemni list (Receipt Note):** the payment term isn't taken from settings.

## A4. Printouts with no old screenshot
- Sledljivost
- the `Račun-otpremnica` and `Otpremnica` kinds on Računi-Otpremnice
- `Štampaj` on Izdavanje / Prijem ambalaže
- Prenos u knjigovodstvo
- the grids' right-click `Print...` on the preview screens

## A5. Not covered by any spec or code
- **Moving data from the old app:** nothing imports existing suppliers, receipt notes, payouts or balances.
- **Installer:** today it's a bare exe. There is also no code signing and no update mechanism.
- **WebView2 for machines that are never online:** the fixed runtime isn't bundled (ARCHITECTURE says "Not configured yet").
- **Users or login:** none exists. I don't know whether the old app had any.
- **Frontend tests:** Go has tests; the React screens have none (only lint and the type check).

---

# B. Built, but not final

## B1. Decided "for now" by you
- **Footer** (Dobavljači, then every screen): "Copyright R-Soft" / "Version" on module screens versus "Copyright Lav Kompjuteri" on the home screen, and the version typed in by hand. You said: fixed later.
- **Version number:** the footers and O programu now show the running app's version from `wails.json` (`0.1.0`), not the old app's `2.3.94.1`. Raise `info.productVersion` there for each release, or set it to continue the old numbering.
- **Spelling:** form labels without diacritics (`Sifra dob`, `Maticni broj`) and the English right-click menu, kept as the old app had them. You said: same as the footer, later.
- **Izveštaji:** `Otkupljene količine po proizvođačima i vrstama voća` counts all time (no period), as you believe the old one did. Change it if it turns out to have a period.
- **Zamrzavanje** ("seems fine for now"):
  - only `Broj tunela` and `Datum uključenja` are required;
  - `8.5` in a time field becomes `08:50`;
  - empty names print as `()`;
  - pallets can be added or removed even after the tunnel is switched off;
  - `Formirane palete` are ordered by date;
  - the sample names.
- **Preview screens:**
  - Several keep the old window's heading instead of the menu label: `Poreske stope`, `Ambalaža - pregled`, `Računi-Otpremnice`, `Reindeksiranje baze`. `Prenos u knjigovodstvo` uses the full word.
  - `Početno stanje` on Ambalaža - pregled keeps the table edited in its cells, with every packaging as a row ("we'll change later if needed"). This needs editable cells in the shared table.
  - Reindeks baza keeps `TRS fajl`, `Prekini transakciju` and `Oslobodi slogove` until it's clear what they do.
- **The answers written into the preview descriptions on 2026-12-19:** my recommendations, which you accepted without going through each one. Examples: the next-number rule, the checks and messages, and the `Novi` buttons.

## B2. Built from a recommendation or a guess; check against the old app
- **Supplier balance (Isplate → Prijemni list):** Žiralno and Gotovina count as financial payments, Robno and Razlika u ceni as paid in goods, and all four lower the debt.
- **KEP, `Automatska obrada podataka za KEP`:** ticked, `Snimi` creates the day's entry from that day's receipt notes at the purchase point. Debit is their value with VAT, the description is `Otkup po prijemnom listu …`, and the three fields are locked. Chosen because the old screenshot showed those fields grey.
- **Prijemni list:**
  - some dates are red in the old listing and we don't know why, so all are black;
  - the IP label's barcode is guessed from one label.

  You said you'd come back to these two.
- **Barcodes** (Prijemni list IP label, Dobavljači ID cards): built from guesses. Check them with a scanner against the old app's labels and cards.
- **Prijemni list, `Novih` / `Starih`:** read as new and old (used) crates, the same split as `Stara ambalaza` on Ambalaža (description, "How the Numbers Fit Together"). Confirm against the old app.
- **Ambalaža (Packaging):** the rule for which packaging counts as `Gajbe` is an assumption.
- **Rezervna kopija (Backup):** a new screen I designed (`Ostalo` → `Rezervna kopija`): manual backup to a file you choose and restore with a safety copy. There is no automatic or scheduled backup and no reminder; tell me if you want one. Every restore keeps its safety copy (`app-pre-restore-<date-time>.db` in `%AppData%\LavKompjuteri`); none are deleted automatically, so they can pile up.
- **Podaci o firmi (Company):** a new screen I designed (no old screenshot): its fields, labels, hints and the menu place `Ostalo` → `Podaci o firmi`. A new installation starts with no company and the home screen asks for it; an existing database needs them entered once after this update.
- **Dobavljači, number checks and `Uvoz dobavljača`:** `Matični broj` must be 13 or 8 digits, `PIB` 9, `BPG` 12 (when filled in), on save and on import. If the old app's data has other values (e.g. a foreign tax id), these checks will refuse them; tell me and they become warnings. The import skips suppliers whose code already exists instead of updating them.
- **Izveštaji, `Kartica dobavljača`:** the old screenshot's supplier had no data, so the columns of its three lists (receipt notes, payments, packaging) are my suggestion, not the old layout.

## B3. Works, but could be better
- **Company details when the settings can't be read** (e.g. the database is unavailable): headers and printouts show them empty, without a warning.
- **Choosing what to print works differently on each screen** (from `circle back.txt`). It should become one COMMON rule:
  - Računi-Otpremnice: radio buttons `Štampati` + one `Štampa` button;
  - Dobavljači: toolbar buttons `Kartica` / `Ugovor` that open a menu;
  - Prijemni list: three separate buttons (`Štampaj spisak`, `Štampaj prijemni list`, `Štampaj IP`);
  - Izveštaji: pick the report first, then `Štampaj`.
- **Export to Word** (right-click menu on every grid) is an HTML file saved as `.doc`; Word opens it, but it isn't a real `.docx`. (Excel exports are real `.xlsx` files now.)
- **Print preview in its own window:** printing happens inside the one app window, so the preview's X looks like it closes only the preview (the close question warns about this). You asked whether a second window for printing would be possible later.

---

# C. Open questions
These are the **(you)** items from the questions file, still marked TODO in the descriptions:
- **Revizija:** what it checks. If it turns out to be an audit log of who changed what, it should be built early, before more screens are finished, because adding it to 20 finished screens is much harder (from `plan.txt`).
- **Reindeks baza:** what the `TRS fajl` is, and what the two transaction buttons do.
- **Prenos u knjigovodstvo:** the accounting program's file format, and which documents it gets.
- **Dnevna evidencija:** whether an entry is saved or only printed, and where the `TREBOVANO IZ KOMORE` rows come from.
- **Računi-Otpremnice:**
  - the invoice formulas and `Polj.por. %`;
  - the three small boxes on an article line;
  - which articles can be sold.
- **Radni nalog:** the work order types, and whether an order is linked to anything.
- **Otpremnica:** whether a dispatch note links to pallets.
- **Paletni list:** whether its boxes and bags count in the packaging balance.
- **Ambalaža - pregled:** how a document is looked up on Izdavanje / Prijem.
- **Porezi:** how a fruit links to a tax rate.
- **O programu:** the final copyright line, e-mail and web address.
- **Home menu:** the `Sumarni izveštaj` items, which aren't in the old screenshots.

---

# D. Checks to do in the app
- **Printing in the real window:** the new printouts have only been checked in the build, not in WebView2's print preview.
- **Isplate import:** `Uvoz isplata` → `Otvori fajl…` with an .xlsx and a .csv file, and pasting from Excel. You said you'd do it later.
- **Rezervna kopija:** make a backup to a USB disk, change a record, restore the backup: the change is gone, the `app-pre-restore-…` file named in the message has it.
- **Podaci o firmi:** after `Snimi`, the header of an open screen, the home screen and a new printout show the new details.
- **Excel export** (any grid, right-click → `Export table to Excel...`): the save dialog opens, the `.xlsx` opens in Excel without a warning, amounts are numbers you can sum, codes keep leading zeros.
- **Dobavljači import:** `Uvoz dobavljača` with a list saved from the old app; check that `Matični broj` values with a leading zero survive and that `Sabirno mesto` matches.
- **Error log:** after a failed save, `%AppData%\LavKompjuteri\app.log` has the details.
- **Supplier balance on the printed receipt note:** `Ukupno finansijsko/robno razduženje` must equal the supplier's payments on Isplate.
  - With the dev data, supplier `300084` (MARKOVIC PETAR) has a total of 515,900.50 on `Isplate dobavljaču`: Žiralno 460,000, Gotovina 50,000, Robno 3,500, Razlika u ceni 2,400.50.
  - `Štampaj prijemni list` for one of their notes should show the same amount, and the remaining debt should be lower by it.
  - Adding or deleting a payment should change it.

---

**Not a feature, but open:** pull requests #14 (KEP, Zamrzavanje, Formiranje paleta) and #15 (UI previews, which also contains #14) are not merged, and `feature/functionality` is built on top of #15.
