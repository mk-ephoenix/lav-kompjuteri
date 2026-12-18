---
name: update-description
description: Fix or update one screen's docs/screens/<name>/DESCRIPTION.md so it matches the code and COMMON.md, moves features it shares with other screens into COMMON.md, applies corrections the user gives, and records overrides of COMMON ("on Ambalaža, Štampaj prints only the filtered rows", "overrule common for …"). Use when the user asks to fix, update, correct or sync a screen description, or to overrule/override a COMMON rule for one screen. Also used as the last step of /implement-screen.
---

# Update a screen description

Specs: `docs/screens/COMMON.md` (rules shared by all module screens) and `docs/screens/<name>/DESCRIPTION.md` (one screen). Read COMMON.md's section "How COMMON and a screen's description work together" first: it defines the precedence rules this skill applies.

A description must let someone rebuild the screen exactly from COMMON.md + DESCRIPTION.md + the screenshots. It describes the screen **as built**, not as planned.

## 1. Find the screen

- Match the name to a folder in `docs/screens/` like `/implement-screen` does (case-insensitive; spaces, `-`, `_` equal; Serbian names via the home screen ids in `frontend/src/screens/HomeScreen.tsx`, e.g. `Ambalaža` → `packaging`). Ask if it's unclear.
- Read COMMON.md, the screen's DESCRIPTION.md and screenshots, and its code: `frontend/src/screens/<Name>Screen.tsx` (+ `.css`), the `src/api/` and `src/types/` files it uses, the Go methods behind them (`backend/<feature>.go`, `backend/internal/database/<table>.go`) and its sample data in `backend/devseed_dev.go`.

## 2. Classify what the user asked for

Each request is one of these; if unsure which, ask (one short question):

- **Correction of the description** ("the description says X, it's actually Y"): fix the text. If the code does Y already, only the text changes. If the code does X, ask whether the code should change too.
- **Override of COMMON for this screen** ("on this screen, … instead"): add it under `## Overrides of COMMON`, naming the COMMON rule it replaces: `* **<topic>** (COMMON: <what COMMON says>): <what this screen does>.` If the code doesn't do it yet, change the code too (follow the project CLAUDE.md files and run the checks).
- **Change for all screens** ("from now on every screen …"): that is a COMMON.md change, not an override. Change COMMON.md, then check every other DESCRIPTION.md: a screen that should keep the old behavior gets an override. Change the code (usually `components/ScreenChrome` or `components/DataGrid`) to match.
- **No specific request** ("fix up the description"): do step 3 only.

Never turn a contradiction into an override on your own: an override is only recorded when the user asked for one, or already exists.

If you'd recommend something other than what the user asked for or what the description says, say so and ask before writing it, as COMMON.md ("How to ask") describes: their version and yours side by side, yours with a one-line reason. Don't change the text to your preference silently.

## 3. Bring the description in line with the code

Go through the code and compare with COMMON.md + DESCRIPTION.md. For each difference:

- **Code does something the docs don't mention** → describe it in the matching section.
- **DESCRIPTION.md repeats what COMMON.md already says** → remove it from DESCRIPTION.md (keep screen-specific values: field lists, lengths, messages, column widths, export names, record name, default order).
- **DESCRIPTION.md contradicts COMMON.md and it is not under Overrides** → ask the user which is right. Then fix the description, record an override (if the user says so), or fix COMMON.md.
- **Docs describe something the code doesn't do** → ask: is the description wrong, or is the code missing it?
- **Override no longer needed** (the code now follows COMMON) → remove it.

Keep the standard structure (see `.claude/skills/new-screen/TEMPLATE.md`): the COMMON line, Identity, screen-specific sections, Data & Rules, `## Overrides of COMMON` (write `None.` if empty), `## Differences from the Old App`. Keep UI text exactly as the code shows it (Serbian, same spelling), in backticks. Keep open questions as `TODO`, and remove a TODO once it is answered.

## 4. Update COMMON.md with shared features

Compare the description with every other `docs/screens/*/DESCRIPTION.md` (find step 1 of `/sync-common`). A feature or rule this screen shares with at least one other screen (in substance, not word for word) goes into COMMON.md **without asking first**:

- Write the rule in the matching COMMON section with placeholders (`<Thing>`, `<thing>`); screen-specific values (labels, widths, messages with the record name, options) stay in the descriptions.
- In every description that had it, replace the repeated text with a short reference (`(COMMON, "<section>")`) plus that screen's values.
- An override that is now the COMMON rule is removed; a screen that does it differently from the new rule gets an override, so no behavior changes silently.
- If the code behind the shared feature is duplicated, name the shared component COMMON should point to; build it only if the user agrees (code changes still need their OK).

Still ask first (COMMON.md, "How to ask") when screens describe the "same" feature differently, or when moving it would change what a screen does: those are decisions, not syncing. List everything that moved in the report.

## 5. Report

List what changed in the description, what moved into COMMON.md (and which descriptions now refer to it), changes to the code if any, every override added or removed, and the questions you still need answered.
