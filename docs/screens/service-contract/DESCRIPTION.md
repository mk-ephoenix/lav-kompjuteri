# Service Contract Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Built as `frontend/src/screens/ServiceContractScreen.tsx` (sample fill-ins in `screens/service-contract/sampleData.ts`). The page, blanks and frame are shared by the three contract screens: `screens/service-contract/ContractPaper.tsx` (+ `.css`) and `useContractFields.tsx`. The screenshot shows the old report preview `RPT_Ugovor_usluge`, whose blank fields could be typed into before printing.

## Identity

* Id / route: `service-contract` / `#/service-contract`. Opened by the menu item `Ugovori` → `Ugovor o pružanju usluga`.
* Header icon: 📝 (all contracts). Title: `Ugovor o pružanju usluga`.
* Toolbar: `Štampaj`, `Nazad`.

## Layout (all three contracts)

* Under the header: the preview notice, then the hint `Podatke upišite direktno u ugovor; štampaju se zajedno sa njim.` (the old app's green bar said this in English).
* A grey scrolling area with the contract as white A4 pages (210 mm wide; they keep their size and the area scrolls in a small window).
* Each blank of the document is an input (light yellow box with an underline) that can be typed into.
* `Štampaj` prints the contract pages with what was typed (COMMON, UI Previews: the old printout is the screenshot): a typed blank prints as text on its line, an empty one as an empty line; nothing else of the screen is printed.

## Document

Title `UGOVOR` / `O PRUŽANJU USLUGA`, one page. Fixed text transcribed from the screenshot; company data from `utils/appInfo.ts`.

* `zaključen u Subotici dana` **[date]**`, između:`
* `1.` the company (name, street, PIB, tekući račun, director) `s jedne strane (kao primalac usluga), i`
* `2.` **[service provider: name, address, ID; one long blank]** `sa druge strane (kao pružalac usluga).`
* `Član 1.` – the company buys fruit and vegetables from farmers (fixed text).
* `Član 2.` **[provider]** helps organize the purchase from other farmers and delivery to the collection point.
* `Član 3.` the farmer **[provider]** uses a vehicle owned by the company, leased to the provider.
* `Član 4.` when taking fruit from other farmers, **[provider]** keeps receipt notes / dispatch notes for the suppliers.
* `Član 5.` payment through a stimulating purchase price; `Član 6.` court in Loznica; `Član 7.` two copies.
* Signatures: left `Primalac usluga` with **[name]** and a line; right `Pružalac usluga` / `Z.A. FRUIT d.o.o.` and a line.
* Preview: the blanks start filled with an invented provider.

## Data & Rules

* The provider is picked from Dobavljači with 🔍 (still editable): its name, address and ID fill the blanks, and the four "provider" blanks fill from one value.
* TODO: the signature labels look swapped in the old document (the company is `primalac usluga` in the text but signs as `Pružalac usluga`); kept as in the old app until confirmed.
* The place and the court come from settings `Mesto ugovora` (default `Subotici`) and `Nadležni sud` (default `Loznici`), shared by the three contracts.
* Contracts are not stored; they are only printed.

## Overrides of COMMON

* **No form panel, grid or action buttons** (COMMON: Form Panel, Action Buttons, Grid): the document itself is the form.
* **Printing** (COMMON: printed lists end with `*** Kraj izveštaja ***`): a contract is a document, not a list.

## Differences from the Old App

* The old app opened the contract in a separate report-preview window (zoom, export, annotate); the new screen shows the pages in the app window, with only `Štampaj` and `Nazad`.
