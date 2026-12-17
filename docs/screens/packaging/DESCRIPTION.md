# Packaging Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

This file describes the screen **as it is built now** (`frontend/src/pages/PackagingScreen.tsx`). The screenshots next to it show the old app; differences are listed at the end. Open questions are marked `TODO`.

## Identity

* Id / route: `packaging` / `#/packaging`. Opened by the `Ambalaža` home tile or `Šifarnik` → `Ambalaza`.
* Header icon: crate (the same as the home tile). Title: `Ambalaža`.
* Toolbar: `Štampaj`, `Nazad`.
* Record name in messages: `Ambalaža` / `ambalažu` (feminine: `je sačuvana`, `je obrisana`).

## Layout

* The form panel, the action buttons, the filter bar and the grid form one centered column, 740 px wide (narrower if the window is narrower).

## Form Panel

Row 1: `Naziv`. Row 2: `Tezina`, then the two checkboxes, each in a thin framed box.

* `Naziv` – text, max 60 characters. Required.
* `Tezina` – weight, right-aligned, max 12 characters. Shows `0.00` for a new record and the stored weight with two decimals and **no** thousands separator when a record is loaded (`1200.00`), so it can be edited as is. Accepted input, non-negative numbers only:
  * `1200`, `1200.5`, `1200,5`
  * `1,200.50` and `1.200,50` – when both `.` and `,` appear, the last one is the decimal separator
  * `1,200` – a comma followed by groups of three digits is a thousands separator (how the grid shows it)
  * `1.200.000` – two or more dot-separated groups of three digits are thousands
  * anything else (letters, negative numbers, `-0`) is rejected
* `Zamrznuta roba` – checkbox: packaging for frozen goods.
* `Stara ambalaza` – checkbox: old / used packaging.
* Below 900 px: label + input per row, each checkbox on its own row.

## Action Buttons

* `Novi`: `Naziv` empty, `Tezina` `0.00`, both checkboxes unticked; cursor in `Naziv`.
* `Snimi` checks, in this order: `Naziv` empty → `Unesite naziv ambalaže.`; `Tezina` not a number ≥ 0 → `Težina mora biti broj veći ili jednak nuli.` A new record is added at the end of the list with its new `ID`.
* Not found: `Ambalaža sa ID <ID> ne postoji.`

## Filter Bar

Radio buttons in a framed bar between the action buttons and the grid. They decide which rows the grid shows (and what `Štampaj` prints):

* `Sve` (default) – all packaging.
* `Gajbe` – packaging with `Zamrznuta roba` **not** ticked.
* `Ambalaža zamrznute robe` – packaging with `Zamrznuta roba` ticked.

## Grid

* **Default order:** by `ID`.
* **Columns:**

  | Column | Width | Content |
  |---|---|---|
  | `ID` | 60 px | record id; sorts as a number |
  | `Naziv` | fills | name |
  | `Tezina` | 110 px | right-aligned, two decimals with thousands separator (`500.00`, `1,200.00`); sorts as a number |
  | `Zamrznuta roba` | 100 px | checkbox, centered |
  | `Stara ambalaza` | 100 px | checkbox, centered |

* **Checkboxes in the grid save immediately:** ticking or unticking `Zamrznuta roba` / `Stara ambalaza` in a row saves that one field at once (`Ambalaža je sačuvana.`) without loading the row into the form, so many rows can be marked quickly (e.g. when a batch of packaging becomes old). If that row is the one in the form, its checkbox there follows; other unsaved edits in the form are kept. If saving fails, the box stays as it was and the error is shown. While a save runs, the grid checkboxes are disabled.
* **Export:** name `ambalaza`; XML root `packaging`, one `item` per row.
* **Load error:** `Ambalaža nije učitana.`

## Generated Documents & Printouts

* **List printout** (`Štampaj` and the grid's `Print...`): title `Ambalaža`; columns `ID`, `Naziv`, `Tezina` (right-aligned, `1,200.00` format). `Zamrznuta roba` and `Stara ambalaza` are not printed (as in the old app).

## Data & Rules

* Stored fields (table `packaging`): `id`, `name`, `weight`, `frozen_goods`, `old_packaging`.
* `ID` is assigned automatically and **never reused** after a delete, so a printed ID always means the same packaging.
* `Naziv` does not have to be unique. `Tezina` is the weight of one empty crate **in grams** (the old receipt note's numbers confirm it: 62 × `Gajba 6/1` at `500` = 31 kg), saved rounded to two decimals; default `0`.
* Both checkboxes default to unticked.
* Sample data: `Gajba 6/1` 500.00; `Gajba 12/1` 1,200.00; `Kartonska kutija` 500.00; `Drvena gajbica` 500.00; `GAJBA 4/1` 400.00 (old); `Gajbe 3/1-za organsku-` 400.00 (old); `Kartonska kutija 10 kg` 350.00 (frozen; invented so the frozen filter shows something).
* **Used by:** the Fruit screen (`Voće`) needs packaging, so this screen comes first. TODO: confirm the exact relationship (e.g. default packaging per fruit).
* **Used by `Prijemni list`:** each item picks a packaging; its `Tezina` is copied into the item and used for `Neto`. Packaging used by a receipt note can't be deleted: `Ambalaža se koristi na prijemnim listovima i ne može se obrisati.`

## Overrides of COMMON

* **Layout** (COMMON: form panel as wide as its fields, grid as wide as the window): one centered 740 px column for form, buttons, filter bar and grid, as in the old screen.
* **`Štampaj`** (COMMON: prints the whole list): prints the rows the filter bar selects, in `ID` order. Column searches and sorting don't affect it.

## Differences from the Old App

(In addition to the ones in COMMON.)

* **Site label:** the old screen shows `Subotica` under `Z.A. FRUIT`; the new app uses the shared value (`Caric`). TODO: decide where the site comes from.
* **`Proizvod`** checkbox / column is called `Zamrznuta roba`, which is what it was used for.
* **Grid checkboxes** can be ticked directly and save immediately.
* **Filter rule for `Gajbe`** ("everything that isn't frozen-goods packaging") is an assumption. TODO: confirm against the old app.
* **Column widths** differ slightly from the old screen; `Naziv` fills, so there is no empty space after the last column.
