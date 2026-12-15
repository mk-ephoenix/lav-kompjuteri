---
name: implement-screen
description: Implement a UI screen from its spec in docs/screens/<screen-name>/. Use whenever the user asks to implement, build, create or make a screen/page by name (e.g. "implement the home screen", "napravi home ekran"). Reads DESCRIPTION.md and any images in that screen's folder and builds the screen in the frontend (and backend endpoints if the screen needs data).
---

# Implement a screen

Screen specs live in `docs/screens/<screen-name>/`. Each folder has a `DESCRIPTION.md` (the spec) and may have images (mockups such as `home.png`) and other files.

## 1. Find the screen folder

- Take the screen name from the user's request (e.g. "home", "product list").
- List `docs/screens/` and pick the folder that matches, ignoring case and treating spaces, `-` and `_` as equivalent (e.g. "Product List" → `product-list/`).
- If nothing matches or several folders could match, show the user the available folder names and ask which one. Don't guess.

## 2. Read the whole spec

- Read `DESCRIPTION.md` in full (match the file name case-insensitively: `DESCRIPTION.md`, `description.md`).
- Open every image in the folder with the Read tool; mockups show layout, spacing and colors the text may leave out. When text and image disagree, the text wins. Mention the conflict to the user.
- Read any other files in the folder too (sample data, notes).
- The spec may be partly in Serbian (for example "Opis" means "description"). Keep the UI labels exactly as the spec writes them.

## 3. Plan

- List what the screen contains: sections, components, interactions, and data.
- If the screen needs data from the backend, write down the API contract first: method, path, and request/response JSON. Follow `docs/ARCHITECTURE.md` (routes under `/api`, JSON, `{"error": "..."}`). The database is SQLite at `backend/data/app.db`.
- Ask the user only about real gaps that change the result. For small details, pick a sensible default and say so at the end.

## 4. Implement

Follow the root `CLAUDE.md`, `frontend/CLAUDE.md` and `backend/CLAUDE.md`:
- Work on a branch `feature/<screen-name>-screen`, not `main`.
- Backend first, if the screen needs endpoints: use the `backend-engineer` subagent and give it the contract.
- Then the frontend, with the `frontend-engineer` subagent:
  - the screen goes in `frontend/src/pages/<ScreenName>Screen.tsx` (component `<ScreenName>Screen`, e.g. `HomeScreen`)
  - reusable parts go in `src/components/`
  - API calls go in `src/api/`
  - types go in `src/types/`
  - wire the page into `App.tsx` / routing
- Every request needs loading and error states.
- Don't add npm packages or Go modules without saying why (for example a router or an icon library). Prefer what's already installed.

## 5. Verify and document

- Frontend: `cd frontend && npm run lint && npm run build`.
- Backend (if touched): `cd backend && gofmt -l . && go vet ./... && go test ./...`.
- Run the `code-reviewer` subagent on the change and fix what it finds.
- New endpoints go in the endpoint table in `docs/ARCHITECTURE.md`. New decisions go in its decisions log.
- Report back with:
  - which spec folder was used
  - what was built (files)
  - any spec items you skipped, or defaults you chose
  - check results
