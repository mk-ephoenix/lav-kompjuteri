# Taxes Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Tax rates (*poreske stope*): each rate has a tariff number, a description, the VAT rate, the rate for farmers and a tax letter. The screenshot next to this file shows the old window `Otkup_Sifra_Porezi`.

## Identity

* Id / route: `taxes` / `#/taxes`. Opened by the `Šifarnik` → `Porezi` menu item (no home tile).
* Header icon: 🍒 (the old screen showed the cherries logo). Title: `Poreske stope`.
* Toolbar: `Nazad` only.
* Record name in messages: `Poreska stopa` / `poresku stopu` (feminine: `je sačuvana`, `je obrisana`).
* Layout: centered column, 700 px (COMMON, Form Panel).
* Code: `frontend/src/screens/TaxesScreen.tsx` (+ `.css`), sample rows in `frontend/src/screens/taxes/sampleData.ts`.

## Form Panel

Fields left, the tax letter right, as in the old app:

* `Tarifa` – whole number, right-aligned, short (70 px), max 5; `0` in a new record. Required and unique, 1–99999.
* `Opis` – text, max 60, the full width of the fields; required.
* `Poreska stopa` – percent, money field (two decimals, `0.00` in a new record), max 6.
* `Stopa za poljoprivrednika` – percent, money field, on the same row as `Poreska stopa`, max 6.
* Tax letter, radio buttons in a thin framed box right of the fields, one per line:
  * `A - ako nije obveznik PDV-a`
  * `G - oslobodjeno poreza`
  * `D - ne koristi se`
  * `Đ - opšta stopa`
  * `E - posebna stopa`
  * The old screen opened with `G` selected; the preview does the same; kept.

## Action Buttons

* `Novi` / `Snimi` / `Briši` as in COMMON (the old app shows them on a rounded bar, labels under the icons).
* `Novi`: Tarifa `0`, Opis empty, both rates `0.00`, letter `G`; the cursor goes to `Tarifa`.
* `Snimi` checks, in this order: `Unesite opis.` / `Tarifa mora biti ceo broj veći od nule.` / `Tarifa <tarifa> već postoji.` / `Poreska stopa mora biti broj veći ili jednak nuli.`
* Not found: `Poreska stopa sa ID … ne postoji.`
* Preview: `Novi` clears the form; `Snimi` (also Enter in a field) and `Briši` show `Još nije urađeno.`

## Grid

* Default order: by `ID`.
* Columns:

  | Label | Field | Width | Align / format |
  |---|---|---|---|
  | `ID` | internal id | 60 px | right |
  | `Naziv artikla` | the description (`Opis`) | fills | left |
  | `Tarifa` | tariff | 80 px | right |
  | `Stopa` | VAT rate | 80 px | right, `20.00` |
  | `Poljopriv.` | farmers' rate | 95 px | right, `8.00` |
  | `Slovo` | tax letter | 65 px | center |

* The old header said `Poljopriv` cut off by its search icon; the full label is `Poljoprivrednik`.
* Export file name: `poreske-stope` (XML root `taxRates`, rows `taxRate`).
* Load error: `Poreske stope nisu učitane.`

## Generated Documents & Printouts

* None besides the grid's `Print...` (list printout from COMMON). Preview: it shows `Još nije urađeno.`

## Data & Rules

* Table `tax_rates`: `id`, `tariff` (unique), `description`, the rates, `created_at`, `updated_at`; `tariff` and `description` required.
* The `fruits.vat_rate` column (fixed at 10 until this screen exists, see ARCHITECTURE decisions 2026-12-18) will take its rate from here. TODO: how a fruit is linked to a tax rate (by tariff?), and where `Stopa za poljoprivrednika` is used (receipt notes, `Polj.por. %` on Računi-Otpremnice).
* Sample data (preview): 7 invented rates covering every letter, rates 0 / 10 / 18 / 20 and farmers' rates 0 / 5 / 8.

## Overrides of COMMON

None.

## Differences from the Old App

* Title: the home menu item is `Porezi`; the screen keeps the old window's heading `Poreske stope`.
* The grid's `Naziv artikla` column shows the form's `Opis` (old label); renamed `Opis` when implemented.
