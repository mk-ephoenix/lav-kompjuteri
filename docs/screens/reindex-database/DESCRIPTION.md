# Reindex Database Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Built as `frontend/src/screens/ReindexDatabaseScreen.tsx`, with the gauge from `screens/audit/Gauge.tsx`. Screenshots: the old window `Otkup_servis_Reindeks` (`…184745`) and the message after a run (`…184819`, `OPTIMIZACIJA ZAVRŠENA !`). The video next to them was not reviewed (TODO).

## Identity

* Id / route: `reindex-database` / `#/reindex-database`. Opened by the menu item `Ostalo` → `Reindeks baza`.
* Header icon: 🛠️. Title: `Reindeksiranje baze`.
* Toolbar: `Nazad`.

## Content

One centered column, 560 px:

* Left: a round gauge `0` – `100` (overall progress). Right: `Reindeksiraj bazu` (♻️) – reindexes the database. When done the old app shows `OPTIMIZACIJA ZAVRŠENA !` (OK).
* `Tabela` with a progress bar (green) for the table being processed.
* The status line, centered.
* Below a rule:
  * `TRS fajl` – text field with the grey italic hint `Putanja do baze podataka gde se nalazi oštećeni (*.TRS) fajl`, max 260, and a 🔍 button to choose the file.
  * `Prekini transakciju` and `Oslobodi slogove transakciju` (🔄), centered.
* Preview: `Reindeksiraj bazu` runs the gauge and the `Tabela` bar together from 0 to 100 (about 2.5 s; straight to 100 when Windows has animations turned off; the button is disabled meanwhile; clicking again starts from 0), then shows `Još nije urađeno.`; the path can be typed; the other buttons, 🔍 included, show `Još nije urađeno.` at once.

## Data & Rules

* The `TRS fajl` part stays (the user's decision): its 🔍 opens the Windows file dialog to choose the file (a Go binding with Wails' open-file dialog, like `OpenImportFile`). TODO: what `Prekini transakciju` and `Oslobodi slogove transakciju` do is unknown; the new app uses SQLite (WAL), where "reindex" would be `REINDEX` + `VACUUM` / `PRAGMA integrity_check`. Find out before implementing.
* TODO: whether the app must be otherwise idle while it runs (other screens closed).

## Overrides of COMMON

* **No form, grid or action buttons** (COMMON: Form Panel, Action Buttons, Grid): service buttons only.

## Differences from the Old App

* The old window has a blue title strip with only the title and a back arrow; the new screen uses the common header with the company label and `Nazad`.
