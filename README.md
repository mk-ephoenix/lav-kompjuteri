# Lav Kompjuteri

> TODO: one or two sentences on what the product is and who uses it.

Monorepo with two apps:

| Folder | What | Stack |
|---|---|---|
| [`frontend/`](frontend/) | Web app | React 19, TypeScript, Vite |
| [`backend/`](backend/) | HTTP API | Go (standard library `net/http`) |

## Quick start

Prerequisites: **Node 22+**, **Go 1.24+**, git.

```bash
git clone https://github.com/mk-ephoenix/lav-kompjuteri.git
cd lav-kompjuteri

# terminal 1 – API on http://localhost:8080
cd backend && go run ./cmd/server

# terminal 2 – web app on http://localhost:5173
cd frontend && npm install && npm run dev
```

In dev, Vite forwards every `/api/*` request to the backend, so frontend code calls relative URLs like `fetch('/api/health')`.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) – how the pieces fit together and where code goes
- [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) – branching, commits, PRs, definition of done
- [CLAUDE.md](CLAUDE.md) – instructions Claude Code reads automatically when working in this repo

## Working with Claude Code

Open Claude Code in the repo root. It loads `CLAUDE.md` (plus `frontend/CLAUDE.md` / `backend/CLAUDE.md` when it works in those folders) and can use the project agents in `.claude/agents/`:

| Agent | Use it for |
|---|---|
| `frontend-engineer` | React/TypeScript work in `frontend/` |
| `backend-engineer` | Go API work in `backend/` |
| `code-reviewer` | Reviewing a diff or branch before a PR |

Ask for one by name, e.g. *"use the backend-engineer agent to add a GET /api/products endpoint"*, or let Claude pick.
