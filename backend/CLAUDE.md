# backend – Go HTTP API

- Module: `github.com/mk-ephoenix/lav-kompjuteri/backend`, Go 1.24+.
- Entry: `cmd/server/main.go` – keep it thin (config, routes, start).
- Handlers in `internal/http/` or `internal/<feature>/`; business logic in `internal/<feature>/` without `net/http` imports.
- Standard library first: routing with `http.ServeMux` method patterns (`"GET /api/things/{id}"`, `r.PathValue("id")`). Ask before adding a router, ORM or other module.
- All routes under `/api`, JSON in/out, errors as `{"error": "..."}` with the right status code.
- Database: SQLite file `data/app.db` (WAL mode, git-ignored). No driver yet – adding one is a new module, so ask first. See "Database" in `docs/ARCHITECTURE.md`.
- Config via env vars only. Current: `PORT` (default `8080`). Document new ones here and in `docs/ARCHITECTURE.md`.
- Return errors, don't panic; wrap with `fmt.Errorf("doing x: %w", err)`.
- Table-driven tests next to the code (`*_test.go`), handlers tested with `httptest`.
- Done = `gofmt -l .` prints nothing, `go vet ./...` and `go test ./...` pass.
