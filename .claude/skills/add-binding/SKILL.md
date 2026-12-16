---
name: add-binding
description: Add a feature end to end in the Lav Kompjuteri Wails app – SQLite migration, Go query, exported backend.App method, regenerated wailsjs bindings, typed src/api wrapper and React UI. Use when the user asks for new data, a new screen backed by the database, or a new Go method callable from the frontend.
---

# Add a Wails binding end to end

Order matters: contract → database → Go method → bindings → frontend → docs → checks.

## 1. Write the contract first

Write it down in your reply before coding:

```
Go:  func (a *App) ListProducts() ([]database.Product, error)
TS:  ListProducts(): Promise<Array<database.Product>>
JSON: [{ "id": 1, "name": "…", "priceCents": 1999 }]
Errors: rejects with "database unavailable: …" or a readable message
```

Use `camelCase` JSON tags, integers for money (cents), ISO-8601 UTC strings for timestamps.

## 2. Database (only if the schema changes)

- Append one SQL string to `migrations` in `backend/internal/database/migrations.go`. Never edit or reorder an existing entry.
- `STRICT` tables, `INTEGER PRIMARY KEY` ids, `REFERENCES … ON DELETE …` for relations (foreign keys are ON).
- Queries in `backend/internal/database/<table>.go` as methods on `*DB`, taking `ctx`, using `?` placeholders, returning `ErrNotFound` (wrapped) for missing rows. Return an empty slice, not nil, from list queries so JS gets `[]`, not `null`.
- Tests in `<table>_test.go` using `OpenPath(ctx, filepath.Join(t.TempDir(), FileName))`.

## 3. Go method on App

In `backend/app.go` (or `backend/<feature>.go`):

```go
func (a *App) ListProducts() ([]database.Product, error) {
	db, ctx, err := a.database()
	if err != nil {
		return nil, err
	}
	return db.ListProducts(ctx)
}
```

Every exported method on `*App` is exposed to JS; keep helpers unexported. Add a test in `backend/app_test.go` using `newTestApp`.

## 4. Regenerate bindings

```bash
wails generate module      # repo root; updates frontend/wailsjs/go/backend/App.{js,d.ts} and models.ts
```

Never hand-edit `frontend/wailsjs/`. If `wails` isn't on PATH, tell the user.

## 5. Frontend

- `frontend/src/types/app.ts`: `export type Product = database.Product`
- `frontend/src/api/<area>.ts`: `export function listProducts(): Promise<Product[]> { return call(App.ListProducts()) }`
- Component/page with loading + error states; no `fetch`, no remote assets.

## 6. Docs

`docs/ARCHITECTURE.md`: add a row to the bindings table, and a row to the schema table if you added a migration.

## 7. Checks (all must pass)

```bash
cd frontend && npm run lint && npm run build && cd ..
gofmt -l main.go backend && go vet ./... && go test ./...
CGO_ENABLED=0 wails build -platform windows/amd64 -clean
```

Then ask the `code-reviewer` agent to review.
