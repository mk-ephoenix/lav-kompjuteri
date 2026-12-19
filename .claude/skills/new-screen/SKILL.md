---
name: new-screen
description: Start the spec for a new screen - creates docs/screens/<name>/DESCRIPTION.md from the template so the user can fill it in and add screenshots. Use when the user asks to create, start or add a new screen spec / screen folder / DESCRIPTION.md (e.g. "/new-screen Voće", "new screen for Porezi"). Does not implement the screen; that is /implement-screen.
---

# Start a new screen spec

Screen specs live in `docs/screens/<name>/DESCRIPTION.md` (see `suppliers/` and `packaging/` for filled-in examples). What all module screens share is in `docs/screens/COMMON.md`, so a description only covers what is specific to its screen. This skill creates the folder and an unfilled `DESCRIPTION.md`; the user fills it in and adds screenshots, then `/implement-screen` builds it.

## 1. Name the folder

- Take the screen name from the request. It may be Serbian (the menu/tile label, e.g. `Voće`, `Prijemni list`).
- Folder name: **English**, lowercase, words joined with `-` (e.g. `Voće` → `fruit`, `Porezi` → `taxes`, `Prijemni list` → `receipt-note`, `Ambalaža` → `packaging`).
- Reuse the English id the home screen already uses for that tile/menu item when there is one: look it up in `MENUS`, `LEFT_ACTIONS` and `RIGHT_ACTIONS` in `frontend/src/screens/HomeScreen.tsx`. That keeps folder, route and menu id the same.
- If `docs/screens/<name>/` already exists, stop and tell the user. Never overwrite a spec.

## 2. Create DESCRIPTION.md

- Copy `TEMPLATE.md` (next to this file) to `docs/screens/<name>/DESCRIPTION.md`.
- Replace `{{Title}}` with the English title in Title Case (`Fruit`, `Receipt Note`), `{{id}}` with the folder name (`fruit`), and `{{SerbianTitle}}` with the Serbian label exactly as the home screen shows it (`Voće`, `Prijemni list`).
- Change nothing else. Don't invent fields, buttons or columns: the `TODO`s are for the user, who knows the old app.

## 3. Open it in the editor

- Open the new file in a VS Code tab so the user can start filling it in: `code -r "docs/screens/<name>/DESCRIPTION.md"` from the repo root (`-r` reuses the current window).
- If `code` is not on `PATH`, skip this step and say so; the clickable link from step 4 still works.

## 4. Tell the user

- The path of the new file, as a clickable link.
- What to do next: fill in the `TODO`s with the exact labels from the old app, delete sections the screen doesn't have, and drop screenshots into the same folder (blur real people's data). Anything already in `COMMON.md` needs no repeating; anything that should work differently goes under `## Overrides of COMMON`.
- When it's ready: ask to implement the screen (the `/implement-screen` skill).
