---
name: build-windows
description: Build and verify the Lav Kompjuteri Windows executable (Wails v2, CGo-free, offline). Use when the user asks to build, package or release the .exe, or to confirm the app still compiles for Windows.
---

# Build the Windows executable

Run from the repo root.

1. Toolchain: `go version` (needs 1.26+), `wails version` (v2.17.x), `node --version` (22+). If `go` or `wails` is missing, stop and tell the user how to install them (`go install github.com/wailsapp/wails/v2/cmd/wails@v2.17.3`). Don't install toolchains system-wide without asking.
2. Checks first:
   ```bash
   cd frontend && npm run lint && npm run build && cd ..   # includes the offline check
   gofmt -l main.go backend && go vet ./... && go test ./...
   ```
3. Build without CGo (proves no C dependency slipped in, works from macOS/Linux too):
   ```bash
   CGO_ENABLED=0 wails build -platform windows/amd64 -clean
   ```
   Optional flags: `-ldflags "-s -w"` (smaller), `-nsis` (installer; needs `makensis`, Windows or brew `nsis`), `-webview2 error` (don't try to download WebView2 if missing).
4. Verify:
   - `file build/bin/LavKompjuteri.exe` → `PE32+ executable (GUI) x86-64, for MS Windows`.
   - Product name/version shown in the exe's properties come from `wails.json` → `info`; bump `productVersion` for a release.
5. Report the exe path and size, and remind the user:
   - the target PC needs the WebView2 runtime (built into Windows 11 / updated Windows 10);
   - data lives in `%AppData%\LavKompjuteri\app.db`; uninstalling the exe doesn't delete it;
   - the exe is unsigned, so SmartScreen will warn until code signing is set up.

Don't commit anything under `build/bin/`.
