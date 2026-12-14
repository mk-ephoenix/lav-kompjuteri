# backend

Go HTTP API for Lav Kompjuteri. Standard library only.

```bash
go run ./cmd/server               # starts on :8080 (override with PORT)
curl localhost:8080/api/health    # {"status":"ok"}
```

Checks: `gofmt -l . && go vet ./... && go test ./...`

See [../docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) for layout and API conventions.
