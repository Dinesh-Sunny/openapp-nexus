# Structure: where things go in openapp-nexus

One Next.js 16 app. Each folder states what goes there and what never does. Sources: vault KB
`Knowledge/Tech Stack/` — Next.js 02 (project structure, colocation), 03 (routing), 04 (server/client), 05 (data), 10 (route handlers); Drizzle 02 (project layout, drivers); Zod 02 (placement); Tailwind 03 (CSS-first config); UI Component Registries 01/06 (shadcn CLI, assistant-ui); Engineering Principles 03/16/20/21 (modularity, DDD, naming, functional core).

## Tree (S0–S7)

- `src/app/` — routing and route handlers ONLY. Two route groups: `(app)/` — product screens, its `layout.tsx` is the Agentbase shell (sidebar, thread/workspace area, command palette); `(public)/` — later sign-up/pricing. Each `page.tsx` is thin and renders the feature's component; `api/**/route.ts` maps request↔response and delegates. No business logic, no DB calls, no agent calls. [Next.js 02/10: only page/route files are public; handlers stay thin; route groups per section]
- `src/app/api/spaces/read-link/route.ts` — one route handler per contract operation, mirroring the contract path EXACTLY (readLink → `api/spaces/read-link`), so every operation is findable from openapi.yaml. Problem responses via `src/lib/api/problem.ts`. [Next.js 10; contract]
- `src/features/<feature>/` — one module per product capability (profile, playbooks, goal-plan, providers, checks, results, billing). Server logic, the feature's AGENTS (one file per agent, e.g. `src/features/profile/agent.ts`), validation and the feature's own client components live here; its tests sit beside the code (`*.test.ts`, fixtures in `__fixtures__/`). A feature exposes one `index.ts` (narrow interface); no one reaches into another feature's files past that index. `src/lib/agents/` holds ONLY the shared harness (gating, HITL, tools base, runs/trace) — per-agent code moves to its feature when its slice starts; no stubs live in lib. [EP 03: information hiding, narrow interfaces; Zod 02: schemas colocated with the feature that owns them]
- `src/features/<feature>/server/` — pure logic first (functions taking data, not singletons), side-effectful IO at the edge; agent definitions implement goal-loop's `Planner`/`Executor` interfaces. [EP 21: functional core]
- `src/components/` — cross-feature UI only (shared once, then promoted). Feature-owned components never go here. `ui/` is vendored shadcn (CLI-generated, never hand-edited; restyle via tokens, `--overwrite` for updates). `assistant-ui/` is CLI-owned elements (`*.aui.tsx`); both restyled only via `globals.css` tokens. [shadcn KB 01; assistant-ui KB 06; Next.js 02]
- `src/lib/` — cross-feature shared code, one file per concern, no feature names: `api/` (generated contract types `schema.gen.ts` + helpers + `problem.ts` — never hand-edited), `ai/` (`models.ts` is the ONLY place model ids appear; `client.ts` Fireworks ChatOpenAI), `agents/` (tools, gating, HITL wiring shared by all agents), `goal-loop/` (deterministic rails: stop rules, approvals — plain code, no I/O), shared fetch/SSRF helper when a second feature needs it. A "utils" grab-bag is banned. [EP 03: functional cohesion; contract README]
- `src/db/` — Drizzle only: `schema/` one file per domain (`spaces.ts` spaces+knowledge, `goals.ts` goals+playbooks+tasks, `runs.ts` approvals+agent_runs, `outputs.ts` outputs+results, `providers.ts`, `events.ts`) re-exported from `schema/index.ts`; `drizzle.config.ts` points at the folder glob. `index.ts` (postgres.js client, `casing: 'snake_case'`, `prepare: false` behind poolers), `seed.ts`. Queries live in the owning feature, not here. Migrations in `drizzle/` (generated only). [Drizzle KB 02/03/09: multi-file schema folder is documented]
- `docs/api/openapi.yaml` — the contract, source of truth; types regenerated (`pnpm api:generate`), never hand-edited. `docs/architecture/` this file; `docs/knowledge/` deep dives; `docs/adr/` one file per durable decision. [contract README; Next.js 02]
- Root — config only: `next.config.ts`, `tsconfig.json`, `biome.json`, `drizzle.config.ts`, `docker-compose.yaml`, `package.json`, `postcss.config.mjs`, `components.json`, `DESIGN.md` (generated mirror of `src/app/globals.css`). No app code at root. [Next.js 02]
- `.claude/` — agent workflow (rules, skills, agents, hooks). Never app code.

## Naming

- Files kebab-case (`read-link`, `profile-reader`); React component files PascalCase (`ProfileReader.tsx`); route special files lowercase exactly as Next requires (`page.tsx`, `route.ts`). [Next.js 02; EP 20]
- Tables/columns snake_case (DB), TS keys camelCase via `casing: 'snake_case'`; enums stored as snake_case text per contract; ids are contract-prefixed strings (`spc_`, `gol_`, `run_`). [Drizzle KB 02; contract]
- One concept, one name: a feature, its route prefix, and its schema tables share the singular contract name (`profile` → `read-link`, `KnowledgeItem`). No synonyms. [EP 16]

## Composition rules (the 10 key rules)

1. Route handlers are thin: parse, delegate, map response. Logic never lives in `src/app/`. [Next.js 10]
2. Features depend on `src/lib/` and each other's `index.ts` only — no cross-feature deep imports, no cycles (break with an interface the lower side owns). [EP 03]
3. New dependency or shared module goes in `src/lib/` only after the second feature needs it; first use stays inside its feature. [EP 03: spend flexibility where change is likely]
4. `goal-loop` never imports I/O or library code beyond Node stdlib — the rails stay plain and testable; agents implement its interfaces. [EP 21]
5. `models.ts` is the only file with model ids; nothing else names a model. [contract/agent rules]
6. DB schema in `src/db/schema.ts` only; a feature may not declare tables; queries sit in the owning feature. [Drizzle 02]
7. Vendored/generated code (`components/ui`, `components/assistant-ui`, `schema.gen.ts`, `drizzle/`, `DESIGN.md`) is never hand-edited; regenerate or `--overwrite` instead. [shadcn 01; assistant-ui 06; contract README]
8. Design values only from tokens in `globals.css` (`@theme` + shadcn vars); restyling third-party elements happens there, never per component. [Tailwind 03; DESIGN.md rule]
9. Zod schemas live with the feature that owns the input; shared wire schemas come from `src/lib/api` (generated) — never a second definition of a contract shape. [Zod 02; contract README]
10. UI → API calls go through ONE typed client generated from the contract (`openapi-fetch` in `src/lib/api/client.ts`); no hand-written fetch wrappers. The NDJSON streaming read is a small feature hook (openapi-fetch does not stream). [contract README; approved dep]
11. Tests sit beside the code they test; only money/approvals/security + one golden per agent get tests; DB integration tests skip without `DATABASE_URL`. [testing rules]
