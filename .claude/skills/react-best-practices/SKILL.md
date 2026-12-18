---
name: react-best-practices
description: Implement, refactor, debug, or review React 19 and TypeScript frontend code in Lav Kompjuteri. Use for components, hooks, state, forms, data grids, and UI calls to Wails bindings.
---

# React best practices for Lav Kompjuteri

## Start with the existing frontend

- Read `CLAUDE.md` and `frontend/CLAUDE.md`, then inspect the relevant screen, its existing components, and the relevant spec in `docs/screens/`. If no spec exists in `docs/screens/` for the requested screen, stop before implementing, report the missing spec to the user, and do not invent screen behavior or user-visible copy. Use `/implement-screen` for implementing a named screen from its spec and `/add-binding` when the Go contract needs to change.
- Match `frontend/src/` conventions. Screen-level coordination belongs in `pages/<Name>Screen.tsx`, reusable UI in `components/`, reusable React lifecycle logic in `hooks/`, and pure transformations in `utils/`. Keep feature CSS next to the component or screen and scope selectors to it.
- Reuse `DataGrid`, `ContextMenu`, `MenuBar`, and existing helpers when they already provide every behavior the screen spec requires from them (for example, sorting, locale-aware filtering, keyboard navigation, or row selection). If a required behavior is missing, implement it in the screen without changing the shared component and note the gap in your summary. Keep feature-specific data and actions in the screen. Add screen navigation through `hooks/useHashRoute.ts` and `App.tsx`. Add a tile or menu ID to `SCREEN_ROUTES` when it opens that screen.
- Use typed props and callbacks, `import type` for type-only imports, and `unknown` with narrowing for untyped data. Keep code in English. For user-visible copy, including validation messages and accessible labels, use the exact Serbian Latin strings from the relevant screen spec in `docs/screens/`. If a required string is missing, add a TODO comment rather than inventing copy.

## Components and hooks

- Use function components with typed props and callbacks. Let the screen coordinate data, selection, and mutations. Extract a form, toolbar, or other UI section when it has a clear responsibility and a small props interface. Keep screen-specific pieces near their screen until they have another consumer.
- Keep component definitions at module scope so React can preserve their identity across renders. Use controlled props such as `value` and `onChange` when the screen owns a form draft. Use refs for imperative focus and scrolling.
- Extract a custom hook when it gives reusable React behavior a clear API, such as a timer, subscription, or request lifecycle. Keep pure formatting, validation, and filtering in ordinary functions. `useNow.ts` is the local example for timer setup and cleanup.

## State, rendering, and effects

- Start with `useState` for local edits, selection, and pending state. Use a pure `useReducer` if several related updates need to transition together, such as a form with interdependent draft, selection, and save states. Represent mutually exclusive states with a typed status or discriminated union. Use feature-scoped Context when distant descendants need the same state. Add a shared store or query cache only when multiple screens have a concrete need for shared ownership or coordinated cache invalidation.
- Go and SQLite own persisted records. React owns drafts, selections, and display state. Keep list results with the screen that consumes them until a shared owner is needed. Use `useSyncExternalStore` for a genuine external store with a subscription and synchronous snapshot, as `useHashRoute.ts` does for the URL hash.
- Keep one owner for each piece of state and lift it to the nearest shared parent when needed. Derive selected records, filtered rows, counts, and enabled actions from current state and props when possible. A controlled form draft can intentionally diverge from the saved record. Initialize or reset it when the user selects a record, starts a new one, or saves successfully.
- Keep rendering pure and update arrays, objects, and sets immutably. Use functional updates when the next value depends on the previous one. Call hooks at the top level of function components and custom hooks.
- Use event handlers for save, delete, print, and export. Reserve `useEffect` for synchronization with external systems such as a screen load, timer, DOM listener, or Wails subscription. For example, load suppliers when the screen opens, derive filtered rows during render, and call the save wrapper from the submit handler. Include all reactive dependencies and return the matching cleanup. `main.tsx` enables `StrictMode`, so setup and cleanup need to work through a development setup, cleanup, and setup cycle.
- Use stable record identifiers for React keys and grid selection. When the Go model returns a stable ID, use it for both. If the record has no stable ID and its supplier code is its only identifier, use that code for both. After a successful rename, replace the old supplier-code key with the new one in the selected and checked key sets. Never use an array index as a key. After a successful delete, remove the deleted key from the selected and checked key sets. Keep the active record, checked records, and displayed rows distinct. Follow the relevant screen spec in `docs/screens/` for print and export behavior. If the spec is silent, export all currently filtered rows in their displayed sort order, and print checked rows when any are checked.

## Rendering performance

- Use `useMemo` for costly pure calculations, as `DataGrid` does for locale-aware filtering and sorting. Use `useCallback` when a consumer needs a stable function reference, such as a memoized child where prop stability helps skip work. Consider `memo` when profiling shows repeated expensive renders with stable props. Keep correctness independent of memoization.
- Profile with realistic data in Windows WebView2. Measure filtering and sorting separately from row rendering and scrolling. If rendering the results slows typing and the UI can show the previous results briefly, consider `useDeferredValue` for the results view while updating the input immediately.
- Consider row virtualization when profiling identifies mounted rows as the bottleneck. Keep the complete filtered and sorted result available to select-all, printing, and exports. Preserve each action's row scope, including checked rows hidden by a filter where the spec calls for them. Use stable row keys and preserve keyboard navigation, scroll-to-selection, focus, and table accessibility when target rows are outside the rendered window. Verify these paths in WebView2.

## Wails calls and asynchronous UI

- For Go-backed data, confirm the existing signature in `frontend/wailsjs/go/backend/App.d.ts` and the binding contract in `docs/ARCHITECTURE.md`. If they disagree, use the generated declaration as the source of truth for the callable signature, leave it unchanged, and report the mismatch to the user. Expose the binding through a typed wrapper in `frontend/src/api/` using `call()` from `api/errors.ts`. Re-export generated model types through `src/types/`. Treat `frontend/wailsjs/` as generated output and route data through Wails IPC.
- `api/app.ts` is the reference for calling Go. For example, a save handler awaits `saveSetting()`, which wraps the generated `App.SetSetting()` Promise so the UI receives normalized errors. `api/suppliers.ts` currently uses an in-memory mock. Its HTTP comments are stale. Follow the typed API wrapper boundary and use `/add-binding` when implementing persistence.
- Screens or feature hooks own rendering and retry state and translate expected failures into the screen's Serbian UI copy. For event-driven updates, retain the unsubscribe function returned by Wails `EventsOn()` and call it during effect cleanup.
- Handle Wails reads and mutations with this checklist:
  1. Block overlapping mutations. Show a pending state while a mutation runs and clear it when the operation settles.
  2. On mutation failure, keep any unsaved draft unchanged and show an error.
  3. On mutation success, show a success state and reconcile rows and selection using the returned record when the Go call returns one. If it returns no record, refetch the list and keep the selection only if its key still exists in the refetched data.
  4. For every read, show loading while it runs, an empty state for a zero-row result, an error state with a retry action on failure, and the returned data on nonempty success.
  5. Ignore stale read results and errors after a retry, route change, or unmount. Use cleanup or a request generation to accept only the current Promise result. The Go call itself continues. If a read can overlap a mutation, make sure a pre-save response cannot overwrite confirmed data.
- Keep supplier codes, account numbers, and other digit-only identifiers as strings so leading zeroes survive. Use `inputMode="numeric"`, a `pattern` matching the length and format in the screen spec, and the spec's maximum length as `maxLength`. Validate the same pattern in the submit handler before calling the API. Put reusable display formatting in the existing utilities.

## React 19 form actions

- Keep the existing controlled form and `onSubmit` pattern for editing a selected record, keeping a failed draft, and coordinating actions with the grid. For a form whose lifecycle fits a single client-side Action, `useActionState` can manage its result and pending state. Call the same typed Wails wrapper from the Action. Keep fields controlled when values must survive a validation or save failure. A function-valued form Action resets uncontrolled fields on success. Use `useFormStatus` in a child of the submitting form when that child needs its submission status.
- Apply `useOptimistic` only when an immediate preview materially helps and it is safe to roll back. Reconcile with the authoritative result. For saves and deletes in this app, use confirmed results by default.

## Desktop interaction and verification

- Prefer native buttons, labeled inputs, and semantic tables. Verify keyboard access and visible focus for menus, forms, and grids. Check Escape and focus return for dismissible menus, make row actions accessible without a right click, and announce relevant asynchronous status changes.
- Bundle fonts, icons, and images locally. Explicit external links open through Wails `BrowserOpenURL`. Verify printing, file downloads, and clipboard behavior in the Windows Wails window because a Vite preview cannot establish WebView2 behavior.
- For frontend changes, run `npm run lint` and `npm run build` from `frontend/`. The build type-checks, bundles, and scans built HTML and CSS for remote resource references. Review changed JavaScript for network calls as well.
- In `wails dev` from the repo root, exercise the affected flow. For grid and form changes, check keyboard navigation, filtering and sorting, selection after edits or deletes, and the relevant failure or retry path. For print and export, check which rows and columns are included against the spec. Report any desktop checks you could not run.

## References

- [React on state structure](https://react.dev/learn/choosing-the-state-structure) and [list keys](https://react.dev/learn/rendering-lists#keeping-list-items-in-order-with-key).
- [React on when to use effects](https://react.dev/learn/you-might-not-need-an-effect) and [Strict Mode](https://react.dev/reference/react/StrictMode).
- [Thinking in React](https://react.dev/learn/thinking-in-react), [custom hooks](https://react.dev/learn/reusing-logic-with-custom-hooks), and [scaling state with reducers and context](https://react.dev/learn/scaling-up-with-reducer-and-context).
- [React Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks), [memoization](https://react.dev/reference/react/useMemo), and [Profiler](https://react.dev/reference/react/Profiler).
- [React form Actions](https://react.dev/reference/react-dom/components/form), [useActionState](https://react.dev/reference/react/useActionState), and [useOptimistic](https://react.dev/reference/react/useOptimistic).
- [WAI-ARIA keyboard interaction for interactive grids](https://www.w3.org/WAI/ARIA/apg/patterns/grid/).
