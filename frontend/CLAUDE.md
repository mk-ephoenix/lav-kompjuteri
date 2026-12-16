# frontend – React 19 + TypeScript + Vite

- Entry: `src/main.tsx` → `src/App.tsx`.
- Structure: `src/pages/`, `src/components/`, `src/api/` (typed fetch wrappers), `src/types/`, `src/hooks/`, `src/utils/`. Create folders when first needed.
- Function components and hooks only. Strict TypeScript: no `any`, no `@ts-ignore` without a comment explaining why.
- Call the backend with relative URLs (`/api/...`); never hard-code `localhost:8080`. The Vite dev proxy handles it.
- Every API call goes through a function in `src/api/` that returns typed data and throws on non-2xx.
- Handle loading and error states in the UI for every request.
- Lint is oxlint (`.oxlintrc.json`). Done = `npm run lint` and `npm run build` both pass.
