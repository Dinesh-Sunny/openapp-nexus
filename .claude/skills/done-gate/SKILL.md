---
name: done-gate
description: Run the done gate before any DONE reply - full checks, vault checklist pass, DONE note checklist list, and the end-of-task routine.
when_to_use: Before writing a DONE message to the bridge outbox, or whenever a task is about to be called complete.
---
<!-- last-verified: 2026-12-20 -->
# Done gate

Run every step; a failed step blocks DONE.

## 1. Checks
- Run `pnpm check` (lint, typecheck, tests, design tokens). Fix failures; never disable a rule or test.
- UI change: browser-test desktop and 375px, light and dark; console and network clean.

## 2. Vault checklists (name each applied one in the DONE note)
1. **Engineering Principles KB**: `Knowledge/Tech Stack/Engineering Principles/00 Engineering Principles Index.md`.
   Open only the files the task needs; confirm its done gate (acceptance met, failure path tested).
2. **Tech Stack KB per library touched**: read `Knowledge/Tech Stack/<Library>/` before using the API.
   No KB? Ask `ASK kb-<lib>` in the outbox and use official docs meanwhile.
3. **`docs/design/`**: domain model / OOUX names exact; UX laws core + packs A-E; agentic cards; API design checklist.
4. **`Knowledge/00 Product Build Process.md`**: name the stage (e.g. 2 Design - product, 3 Build) and confirm its gate passes.

Record each checklist result as passed, not applicable, or the ASK raised.

## 3. Review and disclosure
- Non-trivial change: fresh reviewer (code-reviewer) against rules and design artifacts; fix Highs.
- Prior or outside work (e.g. Desktop-chat drafts): state it in `docs/` in the same change.

## 4. End-of-task routine (after every DONE)
1. Append ONE dated line to `~/Documents/Obsidian Vault/Claude Work.md`:
   `- [x] YYYY-MM-DD: <project> <what changed> (<sha>); pending: <next or none>`
2. Capture reusable lessons via `/learn`: `python3 .claude/scripts/ctx.py learn "<fact>" --src "<evidence>" --scope project --target <file>`.
   Skip if nothing reusable was learned.

## 5. DONE note
Include: summary, how to try (for UI), commit hash, and a `Checklists:` line naming each result from step 2.
