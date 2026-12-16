# frontend

React 19 + TypeScript UI for the Lav Kompjuteri desktop app, built with Vite and embedded into the executable by Wails.

Normally you run it through Wails from the repo root (`wails dev`). On its own:

```bash
npm install
npm run lint
npm run build    # type-check + production build into dist/ + offline check
```

`npm run dev` alone starts Vite in a browser, but the Go bindings only work inside the Wails window.

- `wailsjs/` – generated Go bindings (don't edit; regenerate with `wails generate module` in the repo root)
- `src/api/` – typed wrappers the UI calls
- `scripts/check-offline.mjs` – fails the build if HTML/CSS loads anything from the internet

See [../docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md) for layout and conventions.
