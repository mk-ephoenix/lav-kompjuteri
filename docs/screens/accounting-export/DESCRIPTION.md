# Accounting Export Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Built as `frontend/src/screens/AccountingExportScreen.tsx` (sample rows and columns in `screens/accounting-export/sampleData.ts`). The screenshot next to this file shows the old window `Prenos`.

## Identity

* Id / route: `accounting-export` / `#/accounting-export`. Opened by the `Prenos u knjigovodstvo` home tile (the old tile said `Prenos u knjigov.`).
* Header icon: 📚 (the same as the home tile). Title: `Prenos u knjigovodstvo`.
* Toolbar: `Nazad`.
* Record name in messages: none (nothing is edited).

## Selection Bar

One row under the header (wraps in a narrow window):

* `Od datuma`, `Do datuma` – `DateField`s; the period to show and transfer. Preview: `1.12.2026` – `15.12.2026`.
* Filter bar (COMMON, Filter Bar): `Prikazi sve` (spelled as in the old app, selected at start), `Prikaži samo polj. proizvođače`, `Prikaži samo firme`. Preview: filters the sample rows at once.
* `Prikaži` – loads the documents of the period into the grid. Preview: `Još nije urađeno.`
* `Prenesi` – transfers the shown documents to the accounting program. Preview: `Još nije urađeno.`
* The status line is centered under the bar.

## Grid

* Results grid (COMMON), filled by `Prikaži`.
* Default order: by `Redni broj`. TODO: confirm.
* Columns (header labels as in the old app):

  | Label | Field | Width | Align / format |
  |---|---|---|---|
  | `Redni broj` | `no` | 95 px | right; number |
  | `Od datuma` | `from` | 95 px | date |
  | `Do datuma` | `to` | 95 px | date |
  | `Opis dokumenta` | `description` | fills | left |
  | `Broj otk.lista` | `receiptNumber` | 110 px | left |
  | `JMBG` | `personalId` | 110 px | left |
  | `Datum dokumenta` | `documentDate` | 120 px | date |
  | `Valuta` | `dueDate` | 90 px | date (payment due date) |
  | `Vrsta dokumenta` | `documentType` | 120 px | left |
  | `Nabavna vrednost` | `purchaseValue` | 130 px | right, money |
  | `Ulazni PDV posebna stopa` | `inputVat` | 140 px | right, money |
  | `Lokacija` | `location` | 95 px | left (purchase point) |

* Export file name: `prenos-u-knjigovodstvo` (XML: root `accountingExport`, rows `document`).
* Grid label (for screen readers): `Dokumenti za prenos`.
* Load error: TODO (e.g. `Dokumenti nisu učitani.`).
* Preview: 10 sample rows (receipt notes of farmers and invoices of companies, three purchase points); clicking selects a row; the grid's `Print...` shows `Još nije urađeno.`

## Generated Documents & Printouts

* TODO: the file format the accounting program imports (`Prenesi`), and where the file goes.

## Data & Rules

* TODO: which documents are transferred (receipt notes, payouts, invoices?), how a row's `Redni broj` is counted, and what `Od datuma` / `Do datuma` per row mean (the period of the transfer?).
* TODO: `JMBG` for companies (PIB or matični broj?); which field decides farmer vs. company for the filter.
* TODO: whether `Ulazni PDV posebna stopa` is the 10 % VAT of the receipt note items.
* TODO: whether a transferred document is marked so it isn't transferred twice.

## Overrides of COMMON

* **No form panel and no `Novi` / `Snimi` / `Briši`** (COMMON: Form Panel + Action Buttons): a selection bar with `Prikaži` / `Prenesi` instead.
* **No `Štampaj`** in the toolbar (the old window has none); the grid's `Print...` still prints.

## Differences from the Old App

* The old window starts with an empty grid until `Prikaži`; the preview shows sample rows at once.
* The old window's title is `Prenos`; the screen title is `Prenos u knjigovodstvo`, as in the old window's heading.
