# Audit Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Built as `frontend/src/screens/AuditScreen.tsx`; the gauge is `screens/audit/Gauge.tsx` (also used by Reindeks baza). Screenshots: the window before (`…184455`) and after the audit (`…184628`, message `REVIZIJA ZAVRŠENA`).

## Identity

* Id / route: `audit` / `#/audit`. Opened by the menu item `Ostalo` → `Revizija`.
* Header icon: 🔎. Title: `Revizija`.
* Toolbar: `Nazad`.

## Content

Centered column:

* A round gauge, scale `0` – `100` (blue dial, red needle), showing the audit's progress in percent. Preview: at 0 until `Uradi reviziju` is clicked.
* `Uradi reviziju` – a plain raised button; runs the audit. When it is done the old app shows the message `REVIZIJA ZAVRŠENA` (OK). Preview: the needle sweeps smoothly from 0 to 100 (about 2.5 s; jumps straight to 100 when Windows has animations turned off), the button is disabled meanwhile, then `Još nije urađeno.` in the status line under the button. Clicking again starts from 0.

## Data & Rules

* TODO: what the audit checks or recalculates (in the old app probably a recount of balances / totals from the documents). Needs a binding with progress reports.
* TODO: whether the button is disabled while it runs and whether `Nazad` is allowed then.
* TODO: whether `REVIZIJA ZAVRŠENA` stays a message box or becomes a green status message.

## Overrides of COMMON

* **No form, grid or action buttons** (COMMON: Form Panel, Action Buttons, Grid): one button and the gauge.

## Differences from the Old App

* The old header shows another company (`Miler`, `Lozničko polje`); the new one shows the shared company label like every screen.
