# Contributing

## First day checklist

1. Install Node 22+ and Go 1.24+.
2. Clone the repo and run both apps (see the root [README](../README.md)).
3. Open http://localhost:5173 and check http://localhost:8080/api/health returns `{"status":"ok"}`.
4. Read [ARCHITECTURE.md](ARCHITECTURE.md).

## Branches

- `main` is always deployable. Don't push to it directly.
- Branch from `main`: `feature/<short-name>`, `fix/<short-name>`, `chore/<short-name>`.

## Commits

Use Conventional Commits, with the app as scope when it applies:

```
feat(frontend): add product list page
fix(backend): return 404 for unknown product id
docs: describe deployment
```

## Before opening a PR (definition of done)

Frontend (`cd frontend`):
```bash
npm run lint
npm run build      # also type-checks
```

Backend (`cd backend`):
```bash
gofmt -l .         # must print nothing
go vet ./...
go test ./...
```

Also:
- New endpoint → add it to the endpoint table in `docs/ARCHITECTURE.md`.
- New architectural choice → add a row to the decisions log.
- New env variable → document it in `backend/CLAUDE.md` and `docs/ARCHITECTURE.md`.

## Pull requests

- One topic per PR, with a short description of what and why, and how you tested it.
- Squash-merge into `main`.
