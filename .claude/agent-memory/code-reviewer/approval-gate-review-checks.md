---
name: approval-gate-review-checks
description: Approval-gated tool traps (replayable "consumed" check, denylist gating, executor runId mismatch) and adapter-reformat CI breakage; check before approving agent tools or context adapter diffs
metadata:
  type: project
---

First seen reviewing boot-1 (2026-12-19).

- A gate that asks "was an Approval consumed by this run?" can be replayed: the tool can fire N times on one yes. The gate must consume, or mark the Approval performed, atomically.
- Gating by a GATED_KINDS denylist fails open for new contract kinds. Gate on `kind !== UNGATED_KIND` (an allowlist).
- GoalLoop mints its own run id for each Check-in, so an Executor built with a fixed runId never matches consumedByRunId. The throw from executor.execute is uncaught and burns the owner's yes.
- A markdown formatter (prettier-style) mangles generated adapters: `---\napplyTo:` becomes `## applyTo:` and `*`/`__` in globs become `_`/`**`. Copilot loses path scoping, and `ctx.py check` fails in CI.
- Prove it on `git archive <branch> | tar -x -C scratch`, then run `ctx.py check` there, not in a dirty worktree.
- Untracked or modified files can come from a concurrent `vercel link`, which writes `.vercel/` and appends `.vercel`/`.env*` to .gitignore. Never revert working-tree changes you did not make.

**Why:** tests that use an in-memory store pass every time. The breakage only shows up on a real agent loop or in CI.
**How to apply:** for src/lib/agents or gated tools, script a replay and a GoalLoop+executor run in the scratchpad. For any .github/instructions or AGENTS.md diff, run ctx.py check on a clean export. See [[ai-agent-review-checks]], [[hook-and-linter-pitfalls]].

Seen again in S5 checks (2026-12-19):
- Dead-end state: if an Approval can only be minted on a state transition (e.g. flagged -> resubmitted), a decline or an expiry leaves the subject stuck with no route to a new Approval. Trace the decline and expiry paths for every gated kind.
- A "mismatch" branch that voids `locked` by id, with no filter on kind, lets a caller void any non-consumed Approval in the Space (pay, accept) through an unrelated endpoint. Void only on a same-kind digest mismatch.
- An integration test for "second consume refused" that also accepts `wrong_state` never reaches the consume SQL. Ask for a concurrent double-consume test against the real DB.
