# frontend – React 19 + TypeScript + Vite (Wails UI)

- Entry: `src/main.tsx` → `src/App.tsx` → `src/pages/`.
- Structure: `src/pages/` (screens, `<Name>Screen.tsx`), `src/components/`, `src/api/` (typed wrappers around Wails bindings), `src/types/`, `src/hooks/`, `src/utils/`.
- Navigation: hash routes (`#/suppliers`) via `src/hooks/useHashRoute.ts`; `App.tsx` maps a route to a screen. `''` is the home screen, which is where the app starts.
- UI text is Serbian (Latin script), exactly as in `docs/screens/<screen>/DESCRIPTION.md`; code is English.
- `wailsjs/` is **generated** by Wails from the Go `backend.App` methods (`wails dev`, `wails build` or `wails generate module`). Never edit it by hand; commit the regenerated files with the Go change.
- Only `src/api/*.ts` imports from `wailsjs/go/...`; wrap every call in `call()` from `src/api/errors.ts` so rejections are real `Error`s. Types come from `src/types/` (re-exports of `wailsjs/go/models.ts`).
- There is no HTTP backend: never use `fetch('/api/...')`, never hard-code `localhost`.
- **Offline only:** no `<link>`/`<script>` to CDNs, no Google Fonts, no remote images, no `@import url(https://…)`. Install fonts/icons from npm (e.g. `@fontsource/<font>`, an icon package) and import them so Vite bundles them, or put files in `src/assets/`. `npm run build` runs `scripts/check-offline.mjs` and fails on remote resources in HTML/CSS.
- Desktop webview caveats: external links must open with `BrowserOpenURL` from `wailsjs/runtime`; `window.print()`, `<a download>` blob downloads and `navigator.clipboard` work in the browser but must be checked in the Wails window on Windows (WebView2). Prefer a Go binding (e.g. a save-file dialog via `runtime.SaveFileDialog`) when a browser API doesn't behave.
- Function components and hooks only. Strict TypeScript: no `any`, no `@ts-ignore` without a comment explaining why.
- Handle loading and error states in the UI for every binding call.
- Lint is oxlint (`.oxlintrc.json`, ignores `wailsjs/`). Done = `npm run lint` and `npm run build` both pass.
