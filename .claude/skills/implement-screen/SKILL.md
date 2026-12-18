---
name: implement-screen
description: Implement a UI screen from its spec in docs/screens/<screen-name>/. Use whenever the user asks to implement, build, create or make a screen/page by name (e.g. "implement the home screen", "napravi home ekran"). Reads DESCRIPTION.md and any images in that screen's folder and builds the screen in the frontend (and the Go bindings + SQLite tables if the screen needs data).
---

# Implement a screen

Screen specs live in `docs/screens/<screen-name>/`. Each folder has a `DESCRIPTION.md` (the spec) and may have images (mockups such as `home.png`) and other files. Rules shared by all module screens are in `docs/screens/COMMON.md` (a file, not a screen folder).

## 1. Find the screen folder

- Take the screen name from the user's request (e.g. "home", "product list").
- List `docs/screens/` and pick the folder that matches, ignoring case and treating spaces, `-` and `_` as equivalent (e.g. "Product List" → `product-list/`).
- If nothing matches or several folders could match, show the user the available folder names and ask which one. Don't guess.

## 2. Read the whole spec

- Read `docs/screens/COMMON.md` first: it describes the header, footer, action buttons, selecting, grid, context menu, printing and message patterns every module screen has, and how COMMON and a description work together. A module screen follows COMMON for everything its description doesn't say, except what its `## Overrides of COMMON` section lists. Build those parts with the shared components and hooks it names (`components/ScreenChrome`, `components/DataGrid`, `components/FormFields`, `components/FilterBar`, `components/ScreenTabs`, `components/DateField`, `components/ImportDialog`, `components/LookupDialog`, `hooks/useRecordList`, `hooks/usePrintJob`), not new copies. Every table is a `DataGrid`, so it keeps the right-click menu.
- If the description contradicts COMMON without listing it as an override, ask the user which is right before building.
- If you would build something differently from what the description or COMMON says (you think another layout, behavior or rule is better), don't silently follow the spec or silently deviate: ask, with the spec's version and your recommendation side by side.
- Read `DESCRIPTION.md` in full (match the file name case-insensitively: `DESCRIPTION.md`, `description.md`).
- Open every image in the folder with the Read tool; mockups show layout, spacing and colors the text may leave out. When text and image disagree, the text wins. Mention the conflict to the user.
- Read any other files in the folder too (sample data, notes).
- The spec may be partly in Serbian (for example "Opis" means "description"). Keep the UI labels exactly as the spec writes them.

## 3. Plan

- List what the screen contains: sections, components, interactions, and data.
- If the screen needs data, write down the binding contract first: the Go method on `backend.App`, its parameters, and the JSON shape it returns (see "Frontend ↔ Go" in `docs/ARCHITECTURE.md`). There is no HTTP API. Data lives in the local SQLite database (`%AppData%\LavKompjuteri\app.db`); a new table is a new migration. The `/add-binding` skill has the step-by-step.
- Ask the user about contradictions, recommendations against the spec, and real gaps that change the result, all together before writing code, as COMMON.md ("How to ask") describes: one question per decision, recommended option first with its reason. For small details, pick a sensible default and say so at the end.
- Write every answer into the description (or COMMON.md) so the question isn't asked again.

## 4. Implement

Follow the root `CLAUDE.md`, `frontend/CLAUDE.md` and `backend/CLAUDE.md`:
- Work on a branch `feature/<screen-name>-screen`, not `main`.
- Try it in the desktop window with `wails dev` (repo root).
- Sample data for `wails dev` (`backend/devseed_dev.go`) must let the user try every selection, filter, sort and total of the screen without asking for more: see the sample data rule in `backend/CLAUDE.md` (mixed text/number order, same-prefix numbers, same day, earlier years, every type/option, empty fields). After changing it, reset the dev database (delete it with the app closed, or empty just the new table) so the seed runs.
- Backend first, if the screen needs data: use the `backend-engineer` subagent and give it the binding contract (migration, queries, `App` method, `wails generate module`).
- Then the frontend, with the `frontend-engineer` subagent:
  - the screen goes in `frontend/src/screens/<ScreenName>Screen.tsx` (component `<ScreenName>Screen`, e.g. `HomeScreen`)
  - reusable parts go in `src/components/`
  - calls to Go go in `src/api/` (wrappers around `wailsjs/go/backend/App`, using `call()`)
  - types go in `src/types/`
  - wire the screen into `App.tsx` (hash route) and, if a home tile/menu item opens it, `SCREEN_ROUTES`
- Every binding call needs loading and error states.
- Offline only: no CDN, Google Fonts or remote images. Check printing, downloads and clipboard in the Wails window (`wails dev`), not only in a browser.
- Don't add npm packages or Go modules without saying why (for example a router or an icon library). Prefer what's already installed.

## 5. Verify and document

- Frontend: `cd frontend && npm run lint && npm run build`.
- Go (if touched, repo root): `gofmt -l main.go backend && go vet ./... && go test ./...`.
- Run the `code-reviewer` subagent on the change and fix what it finds.
- New bindings go in the bindings table, new tables in the schema table of `docs/ARCHITECTURE.md`. New decisions go in its decisions log.
- Update the screen's `DESCRIPTION.md` to match what was built, following the `/update-description` skill (step 3 there): defaults you chose and answers the user gave go in; parts that COMMON already covers come out; the user's exceptions go under `## Overrides of COMMON`.
- Shared features go into COMMON.md as part of that `/update-description` run (its step 4): features this screen shares with other descriptions are moved without asking; turning duplicated code into a shared component still needs the user's OK.
- Report back with:
  - which spec folder was used
  - what was built (files)
  - any spec items you skipped, or defaults you chose
  - what changed in DESCRIPTION.md, and the shared-feature proposals waiting for an answer
  - check results
