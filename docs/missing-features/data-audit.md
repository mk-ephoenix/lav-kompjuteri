# Data audit (2026-12-19)

A pass over every stored field, setting and preview screen. It asks two things: does each piece of data lead somewhere, and does it have a known source? Each row says what was done, or where the open part is tracked in [missing-features.md](missing-features.md) (C1.n are the numbered decisions in part C1, sorted by impact; C2 are the questions from the screen descriptions).

## 1. Data that is stored but leads nowhere

| Data | Entered on | Used by | Status |
|---|---|---|---|
| Setting `Rok isplate` (`payment.days`) | Formiranje paleta → Podešavanje | default `Rok isplate u danima` of a new receipt note | **Done** (was a fixed 60) |
| Setting `Rešenje` (`company.decisionNumber`) | Podešavanje | `PIB:…, rešenje:…` in the company block of reports and documents | **Done** (printed empty before) |
| Settings `Cena gajbe 1` / `2` (`crate.price1` / `2`) | Podešavanje | Ugovor o otkupu, `Član 4` | **Done** (was a fixed 300 / 500); the mapping is a guess, B2 |
| Settings `Poreska stopa` = 8, `Poreska stopa firme` = 10 | Podešavanje | nothing | C1.1, C1.3; where settings live: C1.4 |
| Setting `Postoji više otkupnih mesta` | Podešavanje | nothing | C1.5 |
| Receipt note `Rok isplate` | Prijemni list | only printed | C1.6 (due dates) |
| Receipt note `Tip isplate` (Žiralno / Robno / Gotovina) | Prijemni list | only printed; not linked to the payout types | C1.6 |
| Supplier `Sabirno mesto` | Dobavljači | only displayed | C1.7 |
| Supplier `BPG` | Dobavljači | only stored | C1.2 (farmer or company) |
| Packaging `Stara ambalaza` | Ambalaža | nothing (receipt note items count used crates as numbers instead) | C1.8 |
| `Zamrznuta roba` on fruit and packaging | Voće, Ambalaža | only filters those two screens' lists | C1.9 |
| KEP `Razduženje` (credit) | KEP | typed by hand only | C1.10 |
| `Status()` binding | – | no screen | B3 |
| Supplier `Telefon` | Dobavljači | only the list | fine: contact information |
| Freezing goods temperatures, thawing fields | Zamrzavanje | only the printout | fine: the temperature record kept for food-safety (HACCP) inspections |

## 2. Data without a known source

**Preview screens:** all 15 show invented data and call no Go method. Where their data could come from:

| Screen | Missing source | Could come from | Tracked |
|---|---|---|---|
| Izveštaji | everything | receipt notes, items, payouts and packaging counts already stored; only the farmer / company split is missing | A1, C1.1–C1.2 |
| Ambalaža - pregled | balances, movements | receipt note items (`Novih` / `Starih`); only opening balances need a table | A1, C2 |
| Sledljivost | traced pallets and farmers | already stored for formed pallets: pallet → items → receipt notes → suppliers | A1, C1.11 |
| Porezi | tax rates | new table | A1, C1.1, C1.3, C2 |
| Paletni list (Presipanje) | `Izvorne palete` is free text; quality; boxes and bags | the formed / frozen pallets, so the trail continues | C1.11 |
| Otpremnica, Račun - otpremnica | customers, drivers, vehicles, "articles"; `farmerTaxRate` on a sales invoice | no tables yet; what an "article" is isn't decided | A2, C2 |
| Radni nalog, Dnevna evidencija | order types, labour, requisition rows | unknown | C2 |
| Prenos u knjigovodstvo | document type, `JMBG` of companies, file format | unknown; `dueDate` would be note date + `Rok isplate` | C2 |
| Revizija, Reindeks baza | everything | unknown | C2 |

**On finished screens:**
- the ID card's `ID :` number (A3);
- the barcodes (B2);
- the fruit's VAT rate, a hidden fixed 10 (C1.1);
- O programu's vendor details (C2).

## 3. Irregularities

| # | What | Where it is tracked |
|---|---|---|
| 1 | VAT is 10 % on everything; the old printouts show 8 % | C1.1 |
| 2 | Editing a saved receipt note item re-reads the VAT rate from the fruit, so old notes change when a rate changes | C1.12 |
| 3 | `Neto` can be typed over by hand, and the money is paid on it, with no trace | C1.13 |
| 4 | Automatic KEP entries go stale when receipt notes change | B3 |
| 5 | Money is stored as floating-point numbers, not whole cents. Correct today, because both sides round the same way | B3 |
| 6 | `Razlika u ceni` counted as paid in goods | B2 (already) |
| 7 | The `/<purchase point>` typed into a receipt note number can disagree with its purchase point | C1.14 |
| 8 | Receipt note items dated after the pallet can be put on it | C1.15 |
| 9 | An empty pallet can go into a freezing; freezing and pallet dates aren't compared | C1.15 |
| 10 | Payout receipt numbers (`Priznanica`) may repeat | C1.16 |
| 11 | Payouts aren't linked to receipt notes (`Akontacija` / `Konačni obračun` only in the note text) | C1.6 |
| 12 | Changing a supplier's code changes the contract number and card code of every reprint | C1.17 |
| 13 | Any date from year 1 to 9999 is accepted | C1.18 |
| 14 | Stale docs: Otkupno mesto (Sabirno mesto TODO), home (company "fixed text"), CONTRIBUTING (Status card), missing-features A3 (payment term) | **Done** |
| 15 | `Progam` in O programu, kept from the old app | C2 (O programu) |
| 16 | No backup reminder, no log of who changed what | B2 (backup), C2 (Revizija) |
