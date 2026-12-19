# Lav Kompjuteri – Claude Code instructions

Offline Windows desktop app: **Wails v2** shell (`main.go`, `wails.json` at the root), Go app logic in `backend/`, React 19 + TypeScript + Vite UI in `frontend/`, local SQLite via `modernc.org/sqlite`.
One Go module at the root: `github.com/mk-ephoenix/lav-kompjuteri`.
Remote: https://github.com/mk-ephoenix/lav-kompjuteri

Read before larger changes: @docs/ARCHITECTURE.md and @docs/CONTRIBUTING.md
Each app folder has its own `CLAUDE.md` with app-specific rules.

## Commands

| Task | Command |
|---|---|
| Run the desktop app (hot reload) | `wails dev` |
| Build Windows exe | `wails build -platform windows/amd64 -clean` → `build/bin/LavKompjuteri.exe` |
| Regenerate JS bindings only | `wails generate module` |
| Check frontend | `cd frontend && npm run lint && npm run build` (build includes the offline check) |
| Check Go | `gofmt -l main.go backend && go vet ./... && go test ./...` (needs `frontend/dist`, so build the frontend first) |

If `wails`/`go` are not on `PATH`, ask the user rather than installing toolchains system-wide.

## Hard rules

- **100 % offline.** No CDN links, Google Fonts, remote scripts/images, analytics or `fetch()` to the internet. Fonts/icons come from npm (e.g. `@fontsource/*`) or `frontend/src/assets/`. `npm run build` fails if built HTML/CSS references a remote URL.
- **No CGo.** SQLite only through `modernc.org/sqlite`; never `mattn/go-sqlite3` or any module needing a C compiler. Windows builds must succeed with `CGO_ENABLED=0`.
- **No HTTP API.** Frontend ↔ Go goes through Wails bindings: exported methods on `backend.App`, called via `frontend/src/api/` wrappers around `frontend/wailsjs/`.

## How to work in this repo

- Plan first for anything touching both sides: write down the binding contract (Go method signature, returned struct JSON) before writing code, then implement backend → regenerate bindings → frontend. The `/add-binding` skill walks through it.
- Use the subagents in `.claude/agents/`: `backend-engineer` for `backend/` and `main.go`, `frontend-engineer` for `frontend/`, `code-reviewer` before declaring work done.
- Language: everything in code is English (identifiers, ids, routes, JSON fields, DB tables/columns, comments, commit messages). Everything the user sees or hears is Serbian, Latin script (labels, headings, messages, errors shown in the UI, `aria-label`s), written exactly as the screen spec in `docs/screens/` has it.
- Screens are specified in `docs/screens/<screen>/` (`DESCRIPTION.md` + mockups); what all module screens share is in `docs/screens/COMMON.md`, and a description lists its exceptions under `## Overrides of COMMON`. Skills: `/new-screen` starts a spec, `/implement-screen` builds a screen, `/update-description` fixes a description, records an override and moves features shared with other screens into COMMON.md, `/sync-common` audits all specs against COMMON.md. When a description and COMMON.md disagree, or you'd recommend something different from the spec, ask the user before building (COMMON.md, "How to ask"); never decide silently.
- Keep changes small and focused; don't refactor unrelated code.
- Run the relevant checks above and make them pass before saying a task is finished.
- Track gaps in `docs/missing-features/missing-features.md` (screenshots and notes about gaps go in the same folder): whenever a feature is missing, skipped, left as a TODO, or the user decides something "for now" / "later", add it there in the same change, in the right part: A missing (not built), B built but not final ("for now", a guess), C open questions, D checks to do in the app (Serbian + English screen name); remove it when it's done.
- Update docs in the same change: new bindings go in the bindings table, schema changes in the database section, new decisions in the decisions log (all in `docs/ARCHITECTURE.md`).
- Don't add dependencies (npm packages or Go modules) without saying why; prefer the standard library / what's already installed. Any new dependency must work offline and without CGo.
- Never commit secrets, `.env` files, `build/bin/` or `*.db` files. Never push to `main` or force-push; work on a branch (`feature/…`, `fix/…`) with Conventional Commit messages.
