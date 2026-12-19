<!--
  AGENTS.md: CANONICAL, tool-neutral project instructions. Single source of truth.
  Generated from this file (never edit those): GEMINI.md, .github/copilot-instructions.md, context-pack.md.
  Rules: ≤120 lines · one fact per bullet · ≤30 words per bullet · no derivable facts. Run `python3 .claude/scripts/ctx.py check`.
  last-verified: 2026-12-19
-->

# openapp-nexus

Single-app Next.js 16 project in the openapp ecosystem. Workflow built this week from the openapp kit; app code starts here.

## Stack

- Single app (no monorepo): Next.js 16 App Router, TypeScript strict, React Compiler; pnpm, Node ≥24
- Lint + format: Biome. No ESLint or Prettier
- Tests: Node's built-in runner (`node --test`, TS types stripped) — E2E, integration, golden only (testing.md)
- Database: local Docker Postgres 17 + pgvector; hosted Neon Postgres 17 (London); SQL portable to Neon
- DB access: drizzle-orm over postgres.js; versioned migrations in `drizzle/`
- AI: deepagents + LangChain ChatOpenAI pointed at Fireworks; model ids only in `src/lib/ai/models.ts`
- Agents: shared harness (gating, HITL, tools) in `src/lib/agents/`; per-agent code lives in its feature; gated tools need a consumed Approval
- Contract first: `docs/api/openapi.yaml` is the source of truth; regenerate types with `pnpm api:generate`
- Design system: Agentbase look (shadcn zinc defaults, dark default, radius 0.625rem, Geist); tokens in `src/app/globals.css` mirror `DESIGN.md`
- Context budgets and style limits: `.claude/context.config.json`; lint with `python3 .claude/scripts/ctx.py check`

## Commands

<!-- Root package.json scripts are the source of truth; wire them as app code lands. -->
| Task                              | Command                                                                |
| --------------------------------- | ---------------------------------------------------------------------- |
| Dev server                        | `pnpm dev`                                                             |
| Lint / format                     | `pnpm lint` · `pnpm format`                                            |
| Type-check                        | `pnpm typecheck`                                                       |
| Test                              | `pnpm test` (one file: `node --test <file>`)                           |
| Everything                        | `pnpm check` (lint → typecheck → test → design:tokens)                 |
| Build                             | `pnpm build`                                                           |
| Contract types                    | `pnpm api:generate`                                                    |
| DB up / generate / migrate / seed | `pnpm db:up` · `pnpm db:generate` · `pnpm db:migrate` · `pnpm db:seed` |
| Add a dependency                  | `pnpm add <dep>` (ask first)                                           |

Before calling a task done: `pnpm check` must pass.

## Layout

- `src/app/`: routes (App Router). `src/lib/`: shared logic. `src/components/`: UI components (PascalCase)
- `src/features/<feature>/`: feature logic. Tests beside code: `src/**/*.test.ts`
- `docs/knowledge/`: deep dives (indexed in its README). `docs/adr/`: decisions. `.claude/plans/`: plans
- `.claude/bridge/`: Desktop–Code bridge. Written by the Desktop chat and its hooks only; never edit by hand

## Conventions

- Read existing code before writing; follow nearby patterns, naming, and structure.
- Reuse first: search for existing utilities, components, and types before writing new ones.
- Prefer libraries already in the project; ask before adding a dependency.
- Verify library APIs against current docs, not memory.
- Single source of truth for constants, types, and config. No magic strings.
- Small, focused modules placed where project conventions say.
- Comment _why_, not _what_; match the surrounding comment density.

### Libraries and services (strict)

- Install with each tool's official CLI at the latest version and its recommended defaults; keep generated settings. Never hand-write what a CLI or template generates.
- Never build from scratch when a template, example, or registry block exists. Start from it, then adapt.
- Before using a library, read its KB in the vault `Knowledge/Tech Stack/<Library>/`; load official agent skills/MCP where they exist. Never rely on training memory for an API.
- No KB for a library? Say so in the outbox (ASK kb-<lib>) and use current official docs meanwhile; never guess.
- Use the library's own APIs for everything they cover (streaming, structured output, retries/fallbacks, HITL interrupts, validation, DB, UI primitives); custom code only for Openapp rules.
- The Engineering Principles KB applies to every line; the fresh reviewer flags hand-rolled code a library covers as High.

- Structure: `docs/architecture/structure.md` is the target tree; rule `.claude/rules/structure.md` enforces placement; reviewer flags misplaced files High.

- Design source of truth: `docs/design/` (domain model, UX laws, agentic cards, API checklist); rule `.claude/rules/design-artifacts.md`; reviewer flags misses High.

## Workflow

- Non-trivial work: plan first, then implement in small verifiable steps.
- Contract first: never hand-edit `schema.gen.ts`; change `openapi.yaml`, regenerate, lint.
- The owner approves anything that spends, books or posts; goal-loop rails enforce it in code.
- One branch and one commit per ticket: `feat/<slug>`, `fix/<slug>`. Conventional Commits.
- No secrets in git: `.env.example` holds names only. Never force-push shared branches.
- Get an independent review before merging.

## Do not

- Edit generated files: lockfiles, `next-env.d.ts`, `.next/`, `GEMINI.md`, `context-pack*.md`, `.github/copilot-instructions.md`, `.cursor/rules/`.
- Touch applied migrations or `.github/workflows/` without asking.
- Disable lint rules, type checks, or tests to make something pass.
- Run destructive commands (DB drops, `rm -rf`, `git reset --hard`, force push) without explicit confirmation.

## Environment

- Required env var names go in `.env.example`. Never read or print secret values.
- Local services: Postgres in Docker. Env in `.env.local`, never committed.

## Knowledge upkeep

- Record new lessons in `.claude/inbox.md` (one line each); never append to this file directly.
- This file has a hard budget. When it's full, demote detail to `docs/knowledge/` and leave a one-line pointer.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
