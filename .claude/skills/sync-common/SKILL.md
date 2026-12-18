---
name: sync-common
description: Audit all screen specs against docs/screens/COMMON.md - find features described in two or more DESCRIPTION.md files (candidates to move into COMMON), descriptions that contradict COMMON without an override, and COMMON rules only one screen still follows. Use when the user asks to sync, check or clean up COMMON / the screen descriptions, asks what screens have in common, or after a new screen was added (/implement-screen runs it for the new screen).
---

# Sync COMMON.md with the screen descriptions

`docs/screens/COMMON.md` holds what module screens share; each `docs/screens/<name>/DESCRIPTION.md` holds only what is specific to that screen, plus its `## Overrides of COMMON`. The home screen is not a module screen (only COMMON's *Navigation* applies to it); skip it except for navigation.

This skill **proposes**; it changes files only after the user agrees to each item. (`/update-description` moves a shared feature into COMMON on its own; this skill is the full audit across all screens.)

## 1. Read

- COMMON.md in full, every DESCRIPTION.md in `docs/screens/*/`.
- When a finding depends on what the screen really does, check its code (`frontend/src/screens/<Name>Screen.tsx`, shared parts in `components/ScreenChrome.tsx` and `components/DataGrid.tsx`).
- If the user named one screen (e.g. right after `/implement-screen`), compare that screen with all others; otherwise compare all with all.

## 2. Find

1. **Shared features → move to COMMON.** A feature or rule described (in substance, not word for word) in two or more DESCRIPTION.md files, e.g. a filter radio bar above the grid, an `*** Kraj izveštaja ***` end row, a field rule. Screen-specific values stay in the descriptions (labels, field names, widths, messages with the record name); the rule moves to COMMON with placeholders like `<Thing>`.
2. **Contradictions.** A DESCRIPTION.md says something different from COMMON.md and doesn't list it under `## Overrides of COMMON`. Ask which is right; never decide alone.
3. **Overrides shared by most screens.** If most module screens override the same COMMON rule the same way, COMMON is probably wrong: propose changing COMMON and dropping those overrides.
4. **COMMON rules followed by one screen only.** Propose moving them back into that screen's description.
5. **Code duplication behind a shared feature.** If two screens implement the same behavior with separate code, say so and suggest a shared component (as `ScreenChrome` was made when Ambalaža got Dobavljači's header). Rule of thumb: move the text to COMMON at two screens; share the code at two only when the behavior is identical, otherwise wait for a third.

## 3. Propose

Show a numbered list, one line each, e.g.:

```
1. Move to COMMON: filter radio bar above the grid (Ambalaža, Voće).
2. Contradiction: Voće says Štampaj prints the selected rows, COMMON says the whole list, no override. Which is right?
3. Back to the screen: "Kraj izveštaja" row – only Ambalaža uses it.
```

Then wait for the user's answer per item.

## 4. Apply what the user agreed to

- Move text between COMMON.md and the descriptions; keep both in the standard structure (see `/update-description`).
- When a rule moves to COMMON, any screen that does it differently gets an override in its description, so behavior doesn't silently change.
- If the code should change too (shared component), say so and do it only if the user agrees; follow the project CLAUDE.md files and run the checks.
- Report what moved where.
