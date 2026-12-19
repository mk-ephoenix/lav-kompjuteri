# Fruit Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, lookups, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

This file describes the screen **as it is built now** (`frontend/src/screens/FruitScreen.tsx`). The screenshots next to it show the old app (where the screen was called `Artikli`); differences are listed at the end. Open questions are marked `TODO`.

## Identity

* Id / route: `fruit` / `#/fruit`. Opened by the `Voće` home tile or `Šifarnik` → `Voće`.
* Header icon: 🍎 (the same as the home tile; the old screen showed cherries). Title: `Voće`.
* Toolbar: `Štampaj`, `Nazad`.
* Record name in messages: `Voće` / `voće` (neuter: `je sačuvano`, `je obrisano`).

## Layout

* Centered column (COMMON, "Form Panel"), 740 px, like `Ambalaža`.

## Form Panel

Compact panel (COMMON): row 1 `Naziv`; rows 2–3 `Cena` and `Šifra ambalaže` (110 px each), the latter with 🔍 and the packaging's name after it (160 px, cut with … when longer); the `Zamrznuta roba` checkbox in a thin framed box on the right of these two rows, its right edge in line with the `Naziv` field's.

* `Naziv` – text, max 60. Required.
* `Cena` – price, right-aligned, max 12; `0.00` for a new fruit, two decimals without thousands separator when loaded. Same number input rules as `Tezina` on `Ambalaža`. Not negative.
* `Šifra ambalaže` – the `ID` of the fruit's default packaging, right-aligned, digits only, max 9; `0` (or empty) means none. 🔍 opens the lookup `Ambalaža` (`ID` 60 px, `Naziv` 220 px, `Tezina` 90 px; export `ambalaza`). After the field: the packaging's name (COMMON, "Lookup"; unknown: `Nema ambalaže sa tom šifrom.`); for letters: `Unesite ceo broj.` If packaging can't be loaded, its error and `Pokušaj ponovo` are shown there (COMMON, "Values from another list").
* `Zamrznuta roba` – checkbox: the fruit is frozen goods (old label `Proizvod`).
* Below 900 px: label + input per row, the checkbox on its own row.

## Action Buttons

* `Novi`: `Naziv` empty, `Cena` `0.00`, `Šifra ambalaže` `0`, `Zamrznuta roba` unticked; cursor in `Naziv`.
* `Snimi` checks, in this order: `Naziv` empty → `Unesite naziv voća.`; `Cena` not a number ≥ 0 → `Cena mora biti broj veći ili jednak nuli.`; `Šifra ambalaže` not a whole number → `Šifra ambalaže mora biti ceo broj veći ili jednak nuli.`; unknown packaging → `Ambalaža sa ID <ID> ne postoji.` A new fruit is added at the end of the list with its new `ID`. Saved: `Voće je sačuvano.`
* `Briši`: `Obrisati voće <ID> <Naziv>?` → `Voće je obrisano.`; nothing selected: `Izaberite voće u tabeli.`
* Not found: `Voće sa ID <ID> ne postoji.`

## Filter Bar

Options (COMMON, "Filter Bar"):

* `Sve` (default) – all fruits.
* `Sveže voće` – `Zamrznuta roba` not ticked.
* `Zamrznuta roba` – `Zamrznuta roba` ticked.

## Grid

* **Default order:** by `ID`.
* **Columns:**

  | Column | Width | Content |
  |---|---|---|
  | `ID` | 60 px | record id; sorts as a number |
  | `Naziv` | fills | name |
  | `Cena` | 90 px | right-aligned, `1,200.00`; sorts as a number |
  | `Šif.amb.` | 100 px | packaging `ID` (`0` = none), right-aligned; sorts as a number |
  | `Ambalaža` | 150 px | the packaging's name (empty when none) |
  | `Zamrznuta roba` | 115 px | checkbox, centered |

* `Zamrznuta roba` saves immediately when ticked in the grid (COMMON, "Grid").
* **Export:** name `voce`; XML root `fruits`, one `fruit` per row.
* **Load error:** `Voće nije učitano.`

## Generated Documents & Printouts

* **List printout** (`Štampaj` and the grid's `Print...`): title `Voće`; columns `ID`, `Naziv artikla`, `Cena` (right-aligned), `Ambalaža`, as in the old `Artikli` printout.

## Data & Rules

* Table `fruits`: `id`, `name`, `price`, `packaging_id` (NULL = none), `frozen_goods`, `vat_rate`.
* `ID` is assigned automatically and never reused. `Naziv` does not have to be unique.
* **PDV:** each fruit has a VAT rate, used by `Prijemni list` for `Pdv`. The old screen has no field for it, so this screen doesn't show it: a new fruit gets 10 %, and saving keeps the stored rate. TODO: where rates are set (a `Porezi` screen?).
* **Used by `Prijemni list`:** `Vrsta voća` lists the fruits by name. Picking one fills the item's `Cena` (when not `0`) and `Ambalaža` with its `Tezina` (when `Šifra ambalaže` is set); both can still be changed per item. A fruit used on a receipt note or a pallet (Zamrzavanje) can't be deleted: `Voće se koristi na prijemnim listovima ili paletama i ne može se obrisati.`
* Packaging that is a fruit's default can't be deleted on `Ambalaža`: `Ambalaža je zadata voću i ne može se obrisati.`
* Sample data (`wails dev`): the twelve fruit names from the old screenshot (`Sveza malina Vilamet` … `Brkati`), each with a made-up price (75.00–350.00) and a default packaging (e.g. raspberries `Gajba 6/1`, cherries `Drvena gajbica`, strawberries `Gajba 12/1`, `Malina organska` `Gajbe 3/1-za organsku-`); `Brkati` is frozen goods in `Kartonska kutija 10 kg`.

## Overrides of COMMON

None.

## Differences from the Old App

* Title `Voće` (old: `Artikli`, also the old printout's title).
* `Proizvod` is called `Zamrznuta roba`, which is what it was used for.
* The grid has a `Naziv` column (the old grid showed only numbers).
* `Šifra ambalaže` has a 🔍 lookup and shows the packaging's name.
* The grid checkbox can be ticked directly and saves immediately.
* `Cena` and `Šifra ambalaže` pre-fill `Prijemni list` items.
