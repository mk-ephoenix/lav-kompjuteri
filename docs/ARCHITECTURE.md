# Architecture

## Overview

```
Browser ──► frontend (Vite dev server :5173 / static build) ──/api/*──► backend (Go :8080) ──► SQLite (backend/data/app.db)
```

- **frontend** is a single-page React app. In development Vite proxies `/api` to `http://localhost:8080` (see `frontend/vite.config.ts`). In production the built `frontend/dist/` is served as static files and `/api` must be routed to the backend by whatever sits in front (reverse proxy, hosting rewrite rule).
- **backend** is a JSON HTTP API built on Go's standard library. It stores data in a single SQLite database file.

## Database

- **Engine:** SQLite, one file: `backend/data/app.db` (path relative to the `backend/` folder, i.e. where `go run ./cmd/server` is started).
- **Mode:** WAL journal mode (`PRAGMA journal_mode=WAL`), so reads don't block the writer. Expect `app.db-wal` / `app.db-shm` next to the file while the server runs.
- **Schema:** empty for now; `PRAGMA user_version` is `0`. Schema changes will be versioned through `user_version` once the first table is added.
- **Git:** `*.db`, `*.db-wal`, `*.db-shm` in `backend/data/` are git-ignored (see `backend/.gitignore`); only `data/.gitkeep` is committed. Each developer/environment has its own local database file.
- **Go driver:** not chosen yet. Go's standard library has `database/sql` but no SQLite driver, so the first feature that reads/writes the database must add one module (and log the choice below).

## Repository layout

```
lav/
├── CLAUDE.md               # Claude Code instructions (root)
├── .claude/
│   ├── agents/             # project subagents for Claude Code
│   └── settings.json       # shared Claude Code permissions
├── docs/                   # project documentation (this file)
├── frontend/
│   ├── CLAUDE.md
│   ├── src/                # React source – entry point main.tsx, root component App.tsx
│   ├── public/             # static assets copied as-is
│   └── vite.config.ts
└── backend/
    ├── CLAUDE.md
    ├── go.mod              # module github.com/mk-ephoenix/lav-kompjuteri/backend
    ├── cmd/server/main.go  # entry point: config, routes, server start
    └── data/app.db         # SQLite database (local, git-ignored)
```

## Where new code goes

### Frontend
- Pages/screens: `src/pages/<PageName>.tsx`
- Reusable UI: `src/components/<Component>.tsx`
- API calls: `src/api/<resource>.ts` – one small typed function per endpoint, always using relative `/api/...` URLs
- Shared types: `src/types/`
- Custom hooks: `src/hooks/use<Name>.ts`
- Pure helpers (formatting etc.): `src/utils/<name>.ts`

### Backend
- `cmd/server/main.go` stays thin: read config, wire routes, start the server.
- Handlers: `internal/http/` (or `internal/<feature>/handler.go` once features grow)
- Business logic: `internal/<feature>/` – plain Go, no `net/http` imports, so it is easy to test
- Everything under `internal/` is private to this module.

These folders are created as the first feature needs them; they don't exist yet.

## API conventions

- All routes are under `/api`, registered with method patterns: `mux.HandleFunc("GET /api/things/{id}", ...)`.
- Request and response bodies are JSON (`Content-Type: application/json`).
- Errors: proper HTTP status plus `{"error": "human readable message"}`.
- Configuration comes from environment variables (`PORT`, default `8080`). Never commit secrets; use a local `.env` (git-ignored).

### Current endpoints

| Method | Path | Response |
|---|---|---|
| GET | `/api/health` | `{"status":"ok"}` |

Keep this table up to date when you add endpoints.

## Decisions log

| Date | Decision |
|---|---|
| 2026-12-14 | Monorepo with `frontend/` (React + TS + Vite) and `backend/` (Go, stdlib only). |
| 2026-12-15 | Database: SQLite in a single file `backend/data/app.db` (WAL mode), git-ignored. Go driver to be picked with the first feature that uses it. |
| 2026-12-15 | Frontend navigation: hash routes (`#/suppliers`) via `src/hooks/useHashRoute.ts`, no router package. Flat screens only; Back button and reload work without server rewrites. Revisit if nested routes or route params are needed. |
| 2026-12-15 | Suppliers screen (Dobavljači) runs on an in-memory mock (`src/api/suppliers.ts`, invented sample data) until the backend has `/api/suppliers`. The mock functions have the same async/throwing shape as real fetch wrappers, so only that file changes when the endpoints exist. |
| 2026-12-15 | Printed documents (supplier list, ID cards, purchase contract) are React components printed with `window.print()` and `@media print` CSS, no PDF library. Barcodes use a small in-house Code 128 encoder (`src/utils/code128.ts`) instead of a dependency. |

Add a row whenever you make a choice a newcomer would otherwise ask about (adding a database, router library, auth approach, hosting…).
