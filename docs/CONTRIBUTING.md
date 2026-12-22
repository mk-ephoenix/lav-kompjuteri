# Contributing

## First day checklist

1. Install Node 22+, Go 1.26+, and the Wails CLI: `go install github.com/wailsapp/wails/v2/cmd/wails@v2.17.3`.
   - Windows: WebView2 runtime (already there on Windows 11).
   - macOS: Xcode Command Line Tools (`xcode-select --install`).
2. Run `wails doctor` and fix anything it reports.
3. Clone the repo and run `wails dev` in the root. A window titled *Lav Kompjuteri* opens on the home screen with the sample company (`Z.A. FRUIT d.o.o.`); the database is `%AppData%\LavKompjuteriDev\app.db` (ARCHITECTURE, Database).
4. Read [ARCHITECTURE.md](ARCHITECTURE.md).

## Branches

- `main` is always releasable. Don't push to it directly.
- Branch from `main`: `feature/<short-name>`, `fix/<short-name>`, `chore/<short-name>`.

## Commits

Use Conventional Commits, with the area as scope when it applies:

```
feat(frontend): add product list page
feat(backend): add products table and ListProducts binding
fix(backend): return ErrNotFound for unknown product id
build: bump Wails to v2.x.y
docs: describe installer
```

## Before opening a PR (definition of done)

Frontend (`cd frontend`):
```bash
npm run lint
npm run build      # type-check + bundle + offline check
```

Go (repo root, after the frontend build so `frontend/dist` exists):
```bash
gofmt -l main.go backend   # must print nothing
go vet ./...
go test ./...
go test -tags dev ./backend/...   # also runs the tests for wails-dev-only code (sample data)
```

Desktop:
```bash
wails generate module                          # if a bound Go method changed – commit frontend/wailsjs/
CGO_ENABLED=0 wails build -platform windows/amd64 -clean   # must succeed without CGo
```

Also:
- New or changed binding → update the bindings table in `docs/ARCHITECTURE.md`.
- New migration → update the schema table in `docs/ARCHITECTURE.md`.
- New architectural choice or dependency → add a row to the decisions log.
- Nothing that needs the internet at runtime (see "Offline rules" in ARCHITECTURE.md).

## Pull requests

- One topic per PR, with a short description of what and why, and how you tested it (including a run of the app for UI changes).
- Squash-merge into `main`.
