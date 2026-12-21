<!-- last-verified: 2026-12-20 -->
# Plan: Win / Get hired - S0 foundations and S1 Studio home (Win)

- **Date:** 2026-12-20 · **Author:** Claude (foreman) + Dinesh · **Status:** approved (pre-approved by note 131)

## Goal
Extend the contract, stub layer, registries and mode shell for the Win / Get hired concept (S0), then rebuild Studio home for Win mode with intent chips, composer, Continue goals and the Trending wins feed (S1).

## Acceptance criteria
- [ ] `docs/api/openapi.yaml` adds Win post, Trend, Opportunity, Audit, Finding, Connection, Payment, full Job, and the Goal, Playbook, Provider, Result changes; spectral + redocly lint clean; `pnpm api:generate` updates `schema.gen.ts`.
- [ ] Typed stub layer behind the API client: one stub file per new resource, registry + `STUBS.md`; `?stub=empty|error|slow` toggles real empty, error and loading states.
- [ ] Mode state (Win / Get hired) in the shell with a sidebar per mode and a stage bar keyed by mode; mode survives reload and deep links.
- [ ] Studio home (Win): intent chips, headline, existing composer, Continue goals (real Goals API), Trending wins feed (stub Trends) with family filter and family look registry; real loading, empty and error states.
- [ ] `pnpm check` green, `pnpm build` green, browser tested at 1280 and 375, console and network clean.
- [ ] Fresh reviewer, Highs fixed; slice ticked in note 131; vault `Claude Work.md` line per slice.

## Context & existing code
- `docs/api/openapi.yaml` (0.6.2, 117 operations): edit directly, regenerate with `pnpm api:generate`; lint with spectral (`docs/api/.spectral.yaml`) and redocly. Contract rules: kebab-case paths, camelCase fields, snake_case enums, problem+json errors, `...At` date-times, standard error sets per generator rules.
- `src/lib/api/client.ts` - single openapi-fetch client (`baseUrl: "/api"`); `src/lib/api/index.ts` - `Schema`, `RequestBody`, `SuccessBody` types.
- Route handlers mirror contract paths (`src/app/api/**/route.ts`) and stay thin; feature logic in `src/features/<feature>/server/`; features expose `client.ts` (client-safe) and `index.ts` (server-safe).
- `src/components/shell/AppShell.tsx` - sidebar (shadcn sidebar + resizable), workspace context; `src/components/shell/HomeThread.tsx` + `studio-home/` - current Studio home (Desktop-authored, adopted in `b757880`).
- `src/features/goal-plan/client.ts` - `GoalBoard`, `NewGoalForm`, `GoalSidePanel`; `src/features/spaces/server/current-space.ts` - `getCurrentSpace` resolves the Space server-side.
- `src/app/globals.css` - single source of tokens; `motion-*` utilities; `.brand` / `.dark` scopes; `DESIGN.md` mirrors it (never hand-edited).
- Design reference (flow and content only, not look): canvas `Openapp - Discover, Pick, Plan, Do` artboards `Sidebar`, `Main`, `EarnSidebar`.

## Design artifacts (exact names)
| Artifact | Applied to S0-S1 |
|---|---|
| Objects (note 130, v1.0 proposal) | New: `Win post`, `Trend`, `Opportunity`, `Audit`; changed: `Finding` (gap seen in an Audit), `Goal` (gains opportunity reference and inputs), `Playbook` (research sources), `Provider` (profile score, Top Rated, type), `Connection` (ai_account, posting tools), `Payment` (task fee kind), `Result` (optional Win post link), `Job` (open > applied > accepted > submitted > approved > paid). Views: Studio feed, Trend page. Modes Win / Get hired are UI state on one User. |
| Attributes (v0.9 + note 130) | Win post: platform, url, author handle, claimed result, claim_source, posted_at. Trend: outcome family, win count, typical result, growth %, patterns. Opportunity: kind, host, value, deadline, eligibility, fit %, source url. Audit: growth score, peer average, sources, run_at. Finding: what, evidence, value for goal, source, status. |
| CTAs (v0.9 + note 130) | Goal `Add` (createGoal), `Put in focus`, `Pause`, `Resume`, `Archive`; Trend `Explore`; Opportunity `Choose` (S3); Studio intent chips: `Grow my business`, `Win prizes and credits`, `Get hired`. |
| States (v0.9 + note 130) | Goal: Idea > Planned > Running <> Paused > Done; any <> Archived. Finding: New > Used / Dismissed. Connection: Not connected > Connected > Needs attention. Job: open > applied > accepted > submitted > approved > paid. Screen states: loading, empty, error (every feed). |
| Boards | `Main.dc.html` (Studio home), `Sidebar.dc.html`, `EarnSidebar.dc.html` (Get hired sidebar). |
| UX laws | Core laws + packs A Nielsen (visibility of status, error recovery), B WCAG 2.2 AA (contrast, focus, 44px targets, reduced motion), D trust and money (no spend without OK; placeholder data labelled), E states/devices/copy (loading/empty/error at 375, no em dashes). |
| Agentic cards | None for S0-S1 (no agent work in these slices); API checklist applies to all new routes. |
| API checklist | `api-design-checklist.md` + `api-contract.md`: pagination, problem+json, idempotency on writes, x-roles, session security, enum naming. |

## Approach

### Stub layer (behind the API client)
- `src/lib/api/stubs/` with one file per resource: `trends.ts`, `win-posts.ts`, `opportunities.ts`, `audits.ts`, `findings.ts`, `connections.ts`, `jobs.ts`, `payments.ts`. Each exports a `StubResource`: resource name plus typed route handlers (`method` + path pattern -> `(request) => Response`) built from generated `Schema<...>` types and `Response.json`.
- `src/lib/api/stubs/index.ts` registers the active stub resources; `src/lib/api/stubs/fetch.ts` exports `stubFetch` passed to `createClient<paths>({ baseUrl: "/api", fetch: stubFetch })`. It intercepts only registered stub operations and passes everything else to the real network. Swapping a resource to real data = delete its line in the registry (one file).
- Every stub response carries header `x-openapp-stub: <resource>`; placeholder records are schema-valid and carry a visible "Placeholder" chip in the UI. `src/lib/api/stubs/state.ts` reads `?stub=empty|error|slow` (and `NEXT_PUBLIC_STUB_STATE`) so screens render real empty, error and loading states in the browser.
- `STUBS.md` at repo root: table of stub file, resource, contract operations, placeholder vs empty, swap note.

### Contract (S0)
- Version 0.7.0. New schemas: `WinPost`, `Trend`, `Opportunity`, `Audit`, `Finding`, `Connection`, `Payment`, `Job` (full object; `JobRef` stays), plus `...List` page wrappers where the house style needs them.
- Enum values: Opportunity `kind`: `listing`, `comparison`, `self_start`, `recommendation`; outcome family: `money`, `savings`, `customers`, `credibility`, `press`, `career`, `skills`, `impact`; proof strength: `screenshot`, `official_list`, `public_dashboard`, `press_article`, `self_claim`; Connection `kind`: `ai_account`, `posting` (plus existing service names); Payment `kind` adds `task_fee`.
- Changed schemas: `Goal` adds `opportunityId` (optional until the S3 Commit flow and DB migration; flagged) and `inputs` (`skills`, `hoursPerWeek`, `budget`); `Playbook` adds `researchSources`; `Provider` adds `type` (`creator`, `freelancer`, `local_business`), `profileScore`, `topRated`; `Result` adds `winPostId`.
- New operations: `listTrends`, `getTrend`, `listWinPosts`, `listOpportunities`, `getOpportunity`, `createAudit`, `listAudits`, `getAudit`, `listFindings`, `listConnections`, `connectConnection`, `disconnectConnection`, `listJobs`, `getJob`, `applyJob`, `listPayments`.
- Flagged naming: `comparison` kind appears in note 131 registry table but not in note 130's kind list; using it per 131 and flagging in the NOTE.

### Registries and mode shell (S0)
- Registry pattern: typed `satisfies Record<EnumKey, ...>` maps in the owning feature, never switch chains. S0 ships: `src/features/trends/lib/looks.ts` (outcome family -> token accent class + lucide icon), stage bar stages per mode, and the shell nav per mode.
- Mode state: `src/components/shell/mode-context.tsx` (`"win" | "get_hired"`), persisted in `localStorage` + cookie, exposed through workspace context; sidebar switch sets mode and navigates to the mode home. `Mode` is UI state on one User (no contract object).
- Sidebar per mode: Win = Studio, For my business, Trends, My goals, Agents and people, Connections, Spaces; Get hired = Home, Find work, My work, Earnings, Connections. Nav entries render only when their route exists, so no dead links; later slices add entries as routes land.
- Stage bar: `src/components/shell/StageBar.tsx`, stages from a mode-keyed registry (Win: Discover, Pick, Plan, Do; Get hired: Find, Accept, Do, Get paid), `aria-current="step"`, rendered in the shell for routes mapped to a stage (map filled from S2).
- `src/app/(app)/get-hired/page.tsx` minimal home so the mode switch never 404s; S8 replaces its body.

### Studio home (S1)
- Rebuild `src/components/shell/HomeThread.tsx` empty state per `Main.dc.html`: intent chips (`Grow my business`, `Win prizes and credits`, `Get hired`), headline "What do you want to win next." (accent word and full stop via tokens), existing `SharedComposer` with workspace chips, then Continue goals, Trending wins and the 4-step explainer.
- Intent chips: `Win prizes and credits` (default) shows Trending wins; `Grow my business` sets the composer placeholder and keeps the existing link-read flow; `Get hired` switches mode and goes to `/get-hired`.
- Continue goals: real `GET /goals?spaceId=` via the typed client; one card per running or paused Goal with title, progress bar (tokens), due date, `Open` to `/goals/{id}`; loading skeleton, error alert with retry, empty state.
- Trending wins: stub `GET /trends`; family filter chips (All, Money, Customers, Savings, Career, Press) from the outcome family registry; cards show family tag, win count, title, typical result, growth %; cards are presentational in S1 (Trend page and its links arrive in S2).
- Remove the old Studio home sections (`StudioSpaces`, `StudioPromo`, `StudioDiscover`) and any card exports they alone used (dead-code sweep).
- Add `/goals` list page (`My goals` nav entry) listing Goals for the current Space, reusing the Continue goals card.

## Steps

### S0 (branch `feat/win-get-hired-s0`)
1. Contract: add schemas, changes and operations to `docs/api/openapi.yaml`; lint with spectral + redocly; `pnpm api:generate && pnpm typecheck`. Verify: linters clean, types build.
2. Stub layer: `src/lib/api/stubs/{state,fetch,index}.ts` + one file per resource; wire `stubFetch` into `src/lib/api/client.ts`; write `STUBS.md`. Verify: typecheck; a small node test for route matching + stub/empty/error states.
3. Feature skeletons for `trends` (types + look registry + client fetch helper), `modes` shell state, nav registry, `StageBar`, minimal `/get-hired` home. Verify: browser 1280 + 375, mode persists, sidebar swaps, console clean.
4. Fresh reviewer + fixes; `pnpm check`; commit; DONE; note 131 tick; vault line.

### S1 (branch `feat/win-get-hired-s1`)
1. `/goals` list page + shared Goal progress card (`src/features/goal-plan/components/`). Verify: empty state after reset, card renders from real data when a goal exists.
2. Rebuild Studio home empty state (`HomeThread` + `studio-home/`): intent chips, headline, Continue goals, Trending wins with family filter and look registry. Verify: loading/empty/error via `?stub=` toggles; 1280 + 375.
3. Dead-code sweep of old home components; fresh reviewer + fixes; `pnpm check`; commit; DONE; note 131 tick; vault line.

## Risks & mitigations
- Contract churn across later slices: keep S0 schemas minimal but complete for the named objects; later slices only add operations, not reshape objects.
- Stub layer leaking into production paths: `stubFetch` only intercepts registered resources; `x-openapp-stub` header makes placeholder data visible; swap is one registry line.
- Dead links between slices: nav entries and card links appear only when their route exists; S1 cards are presentational.
- `Goal.opportunityId` required in note 130 but existing goals have none: optional in schema now, required at S3 Commit; flagged in NOTE.
- Stage bar without a mapped route: wired through the shell route map; S2 adds the first mapping.

## Test plan
- Unit: stub route matching and `empty`/`error`/`slow` states (node --test).
- Integration/E2E: none this slice (UI-first); golden per agent unchanged.
- Manual: browser 1280 and 375, light and dark; mode switch + reload; Studio home states via `?stub=`; console and network clean.

## Open questions
- None blocking. Flagged for Desktop: `comparison` Opportunity kind (note 131) vs note 130 kind list; `Goal.opportunityId` optional until S3; Grow my business chip keeps the existing link-read composer flow until S6 adds the Audit entry.
