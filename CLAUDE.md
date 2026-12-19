<!--
  CLAUDE.md: thin Claude Code layer. Shared project instructions live in AGENTS.md (imported below).
  Put ONLY Claude Code-specific guidance here. Budget: ≤60 lines (enforced by .claude/scripts/ctx.py).
  last-verified: 2026-12-19
-->

@AGENTS.md

## Claude Code specifics

- Work in the main session; skills load procedures on demand: `/plan`, `/data-model`, `/test`. Review with `/review` before PRs.
- Big or risky change (new dep, auth/money/data, migration)? `/feature <request>`: sized S/M/L, per-stack experts, plan debate, approval gate.
- Subagents only for isolation: each re-reads context and spends tokens. `test-runner` runs automatically on haiku.
- Other subagents run only by command or name: `/review`, `/data-review`, `architect`, `security-auditor`, `debugger` (log-heavy hunts), `docs-writer`.
- Multi-file sweeps: use a fresh reviewer with a narrow brief, not ad hoc agents.
- Learned something reusable? Run `/learn "<one-line lesson>"`. Never edit AGENTS.md, CLAUDE.md, or rules directly for lessons.
- Context files are linted on save (size, style, references). Fix reported violations immediately.

## Map of Claude Code files

- `.claude/rules/`: always-loaded rules (no `paths:`) and path-scoped rules (`paths:`)
- `.claude/skills/`: feature, plan, test, review, learn, commit, data-model, data-review, design-system
- `.claude/agents/`: feature-architect, feature-reviewer, stack-expert, advocate, judge (/feature only), code-reviewer, debugger, test-runner, architect, data-architect, security-auditor, docs-writer, context-curator
- `.claude/hooks/`: guard rails, formatter, session context, context lint
- `.claude/scripts/ctx.py`: context lint, budgets, refs, registry, adapter sync, promote
- `.claude/context.config.json`: budgets and style limits (single source of truth)
- `.claude/inbox.md`: staging for new lessons · `.claude/registry.json`: generated index of every context item
- `.claude/bridge/`: Desktop–Code bridge (inbox/outbox for the foreman session)
