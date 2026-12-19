# About Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Built as `frontend/src/screens/AboutScreen.tsx` (texts in `screens/about/sampleData.ts`). The screenshot next to this file shows the old dialog `O programu...`; `about.txt` is a note on the copyright holders.

## Identity

* Id / route: `about` / `#/about`. Opened by the menu item `Ostalo` → `O programu`.
* Header icon: ℹ️. Title: `O programu`.
* Toolbar: `Nazad`.

## Content

One centered panel (480 px), as the old dialog:

* A framed box with the lines `Ime programa: OTKUP`, `Verzija:<version>` (the shared app version, `2.3.94.1`), `Copyright © R-Soft & Lav kompjuter 2011, ephoenix soft 2026`, `Opis: Progam za elektronsko vodjenje podataka o otkupu voća i povrća` (spelled as in the old app), then `office@rsoft.rs` and `www.rsoft.rs` in orange.
* Under it: `Napomena:neovlašćeno korišćenje i kopiranje programa nije dozvoljeno` and `Za instalaciju i upotrebu programa morate se složiti sa uslovima licence`.
* `OK` – returns to the home screen, like `Nazad`.

## Data & Rules

* ephoenix soft, who is modernizing the app for the two holders named in the copyright, is named in the copyright line (the user's decision). TODO: the copyright line, e-mail and web address are still placeholders (`about.txt`); decide the final texts.
* TODO: the version should come from the running app (COMMON, Footer).
* The e-mail and web address are plain text. TODO: open them with `BrowserOpenURL` / a mail link, or leave them as text (the app is offline).

## Overrides of COMMON

* **No form, grid or action buttons** (COMMON: Form Panel, Action Buttons, Grid): an information panel only.

## Differences from the Old App

* A screen with the common header and footer instead of a small dialog window over the home screen.
