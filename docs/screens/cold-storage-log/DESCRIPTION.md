# Cold Storage Log Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Built as `frontend/src/screens/ColdStorageLogScreen.tsx` (sample values in `screens/cold-storage-log/sampleData.ts`). The screenshot next to this file shows the old window `Dnevna evidencija`.

## Identity

* Id / route: `cold-storage-log` / `#/cold-storage-log`. Opened by the `Dnevna evidencija rada hladnjače` home tile.
* Header icon: 📄 (the same as the home tile). Title: `Dnevna evidencija rada hladnjače`.
* Toolbar: `Štampaj`, `Nazad`.
* Record name in messages: TODO (nothing is saved yet; probably `Evidencija` / `evidenciju`, feminine).

## Form Panel

One centered panel; the first three fields have their label on the left, the last two their label above a wide box, as in the old app.

* `Smena` – text, max 10, short (160 px). TODO: free text or a choice (I / II / III)?
* `Broj radnog naloga` – text, max 20, short. TODO: should it be picked from the `Radni nalog` (work-order) screen with 🔍?
* `Datum` – `DateField`.
* `Vrsta zastoja` – text, max 100, 380 px wide.
* `Vreme, opis i razlozi zastoja` – multi-line text box, 8 rows, max 2000, 380 px wide.
* Preview: the form starts filled with sample values; typing works.

## Action Buttons

* None in the old window besides `Štampaj`. TODO: is an entry stored (then `Novi` / `Snimi` / `Briši` and a grid of past entries), or only printed?

## Generated Documents & Printouts

* `Štampaj` prints the day's log. TODO: layout of the printed document (no screenshot). Preview: shows `Još nije urađeno.`

## Data & Rules

* TODO: required fields, whether several downtimes per day are separate records.

## Overrides of COMMON

* **No grid and no `Novi` / `Snimi` / `Briši`** (COMMON: Form Panel + Action Buttons + Grid): the old window is a form to print only. The status line sits centered under the panel.

## Differences from the Old App

* The old title is `Dnevna evidencija`; the new screen uses the home tile's full name.
* `Štampaj` moved from under the panel to the toolbar (COMMON header).
