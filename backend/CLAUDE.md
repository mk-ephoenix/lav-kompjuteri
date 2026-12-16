# backend – Go app logic for the Wails desktop app

- Package `backend` in the root module `github.com/mk-ephoenix/lav-kompjuteri` (Go 1.26+). `main.go` at the repo root imports it; keep `main.go` thin (window options, embed, lifecycle, `Bind`).
- `app.go`: the `App` struct bound to the frontend. **Every exported method on `*App` becomes a JS function** in `frontend/wailsjs/go/backend/App.js`. Lifecycle hooks and helpers main needs are package functions (`Startup`, `Shutdown`, `RuntimeContext`) so they are not exposed; helpers are unexported.
- Bound methods: plain parameters (string, int, bool, structs), return `T`, `(T, error)` or `error`. A returned error rejects the JS promise with `err.Error()` and may be shown in the UI, so errors meant for the user are Serbian (Latin script); wrap internal errors in English. Returned structs need `json:"camelCase"` tags; they become TS interfaces in `frontend/wailsjs/go/models.ts`.
- Keep bound methods thin: get the DB via `a.database()`, call into `internal/<feature>/`, return.
- `internal/database/`: opening the DB (`os.UserConfigDir()/LavKompjuteri/app.db`, dir created with 0700), pragmas in the DSN (`journal_mode(WAL)`, `foreign_keys(ON)`, `busy_timeout(5000)`, `synchronous(NORMAL)`) plus `_txlock=immediate`, migrations and queries. No `net/http`, no Wails imports there.
- Migrations: append a SQL string to `migrations` in `internal/database/migrations.go`; the version is `PRAGMA user_version`. Never edit or reorder a shipped migration. Use `STRICT` tables and explicit foreign keys.
- SQL with `?` placeholders only; never build SQL from user input. Always pass `ctx`.
- SQLite driver is `modernc.org/sqlite` (pure Go). Never add `mattn/go-sqlite3` or anything that needs CGo; never anything that calls the network at runtime.
- No env-var configuration is needed today. If you add some, document it here and in `docs/ARCHITECTURE.md`.
- Return errors, don't panic; wrap with `fmt.Errorf("doing x: %w", err)`. Use `database.ErrNotFound` for missing rows.
- Table-driven tests next to the code (`*_test.go`). DB tests use `database.OpenPath` with `t.TempDir()`, never the real user DB. App tests swap `App.openDB`.
- Done = `gofmt -l main.go backend` prints nothing, `go vet ./...` and `go test ./...` pass (run `npm run build` in `frontend/` first so `frontend/dist` exists for `go:embed`), and `wails generate module` was run if a bound signature changed.
