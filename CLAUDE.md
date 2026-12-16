# Lav Kompjuteri – Claude Code instructions

Monorepo: `frontend/` (React 19 + TypeScript + Vite) and `backend/` (Go, stdlib `net/http`).
Remote: https://github.com/mk-ephoenix/lav-kompjuteri

Read before larger changes: @docs/ARCHITECTURE.md and @docs/CONTRIBUTING.md
Each app has its own `CLAUDE.md` with app-specific rules.

## Commands

| Task | Command |
|---|---|
| Run backend | `cd backend && go run ./cmd/server` (port 8080, `PORT` overrides) |
| Run frontend | `cd frontend && npm run dev` (port 5173, proxies `/api` → 8080) |
| Check frontend | `cd frontend && npm run lint && npm run build` |
| Check backend | `cd backend && gofmt -l . && go vet ./... && go test ./...` |

## How to work in this repo

- Plan first for anything touching both apps: write down the API contract (method, path, request/response JSON) before writing code, then implement backend → frontend.
- Use the subagents in `.claude/agents/`: `backend-engineer` for `backend/`, `frontend-engineer` for `frontend/`, `code-reviewer` before declaring work done.
- Language: everything in code is English (identifiers, ids, routes, JSON fields, DB tables/columns, comments, commit messages). Everything the user sees or hears is Serbian, Latin script (labels, headings, messages, errors shown in the UI, `aria-label`s), written exactly as the screen spec in `docs/screens/` has it.
- Keep changes small and focused; don't refactor unrelated code.
- Run the relevant checks above and make them pass before saying a task is finished.
- Update docs in the same change: new endpoints go in the endpoint table, new decisions in the decisions log (both in `docs/ARCHITECTURE.md`).
- Don't add dependencies (npm packages or Go modules) without saying why; prefer the standard library / what's already installed.
- Never commit secrets or `.env` files. Never push to `main` or force-push; work on a branch (`feature/…`, `fix/…`) with Conventional Commit messages.
