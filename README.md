# Lav Kompjuteri

> TODO: one or two sentences on what the product is and who uses it.

A **100 % offline Windows desktop app** built with [Wails v2](https://wails.io): a Go backend and a React frontend compiled into a single `.exe`, with data in a local SQLite database.

| Folder | What | Stack |
|---|---|---|
| [`backend/`](backend/) | App logic + database, exposed to the UI as Wails bindings | Go, `modernc.org/sqlite` (pure Go, no CGo) |
| [`frontend/`](frontend/) | User interface, embedded in the executable | React 19, TypeScript, Vite |
| `main.go`, `wails.json` | Desktop shell: window, embedded assets, bindings | Wails v2 |
| [`build/`](build/) | Icons, Windows manifest/version info (`build/bin/` is output, git-ignored) | |

## Quick start

Prerequisites: **Go 1.26+**, **Node 22+**, git, and the Wails CLI:

```bash
go install github.com/wailsapp/wails/v2/cmd/wails@v2.17.3
wails doctor          # checks the toolchain (on Windows: WebView2; on macOS: Xcode CLT)
```

```bash
git clone https://github.com/mk-ephoenix/lav-kompjuteri.git
cd lav-kompjuteri

wails dev                                   # desktop window with hot reload
wails build -platform windows/amd64 -clean  # → build/bin/LavKompjuteri.exe
```

There is no HTTP server and no port: the UI calls Go methods directly through generated bindings in `frontend/wailsjs/`.

### Where the data lives

`os.UserConfigDir()/LavKompjuteri/app.db`:

- Windows: `%AppData%\LavKompjuteri\app.db` (`C:\Users\<you>\AppData\Roaming\LavKompjuteri\app.db`)
- macOS (dev): `~/Library/Application Support/LavKompjuteri/app.db`

Delete the file to start with an empty database. Back it up by copying it while the app is closed (it uses WAL mode, so `app.db-wal` / `app.db-shm` may exist while it runs).

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) – how the pieces fit together, bindings, database, offline rules
- [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md) – branching, commits, PRs, definition of done
- [docs/screens/](docs/screens/) – screen specs (description + mockups) for every screen
- [CLAUDE.md](CLAUDE.md) – instructions Claude Code reads automatically when working in this repo

## Working with Claude Code

Open Claude Code in the repo root. It loads `CLAUDE.md` (plus `frontend/CLAUDE.md` / `backend/CLAUDE.md` when it works in those folders), the project agents in `.claude/agents/` and the project skills in `.claude/skills/`:

| Agent | Use it for |
|---|---|
| `frontend-engineer` | React/TypeScript work in `frontend/` |
| `backend-engineer` | Go bindings, SQLite schema and queries in `backend/` |
| `code-reviewer` | Reviewing a diff or branch before a PR |

| Skill | Use it for |
|---|---|
| `/implement-screen` | Building a screen from its spec in `docs/screens/<screen>/` |
| `/add-binding` | Adding a feature end to end: migration → query → `App` method → bindings → UI |
| `/build-windows` | Producing and checking the Windows `.exe` |

Ask for one by name, e.g. *"use the backend-engineer agent to add a products table and a ListProducts binding"*, or let Claude pick.
