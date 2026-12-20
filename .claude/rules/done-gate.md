<!-- last-verified: 2026-12-20 -->
# Done gate

- Before every DONE reply, run `.claude/skills/done-gate/SKILL.md` and list its checklist results in the DONE note.
- `pnpm check` green: lint, typecheck, tests, design tokens (also enforced by the Stop hook).
- Fresh review for non-trivial changes; High findings fixed before DONE.
- Vault checklists to name in the DONE note: Engineering Principles KB, Tech Stack KB per library touched, `docs/design/`, `00 Product Build Process` stage.
- End-of-task routine after every DONE: one dated line in `~/Documents/Obsidian Vault/Claude Work.md`, then `/learn` for reusable lessons.
- Disclose prior or outside work in `docs/` in the same change.
