# Openapp - API design checklist

Dec 19, 2026 · @Dinesh

## How to use

Run this checklist on every OpenAPI contract change for Openapp: 166 checks in 19 groups, built from the 16 guidelines on API Stylebook plus Zalando, Microsoft Azure, Google AIPs, Heroku and RFC 9457, plus 51 agentic checks from AWS Agentic AI Lens, AI Design Blueprint, Arcade MCP patterns and Anthropic engineering guides. It sits third in the chain: OOUX audit (structure) then this (contract) then Laws of UX (screens).

**Order of work**

1. OOUX audit passes on the domain model (no High).
2. Write or change the OpenAPI 3.1 file (`openapi.yaml` in the repo, the one source of truth).
3. Run the lint (Spectral ruleset) for the machine checks marked **Lint** below.
4. Run the human checks group by group; log every Partial or Fail in the audit template.
5. Independent re-check by a fresh reviewer, then Dinesh approves fixes (Approve, Change, Cut, Later).
6. Apply fixes to the contract first, then code, then wireframes if a field or action changed.

**Modes**

| Mode | When | Groups to run |
| --- | --- | --- |
| New resource | A new object from the domain model gets endpoints | G, N, M, D, L, E, S, AG |
| New operation | A new CTA becomes an endpoint | M, E, I, S, AG |
| Field change | Add, rename or retype a property | D, V |
| Release | Before any version others depend on | All, plus V, W and the agentic layer in full |

**Rule strength** follows RFC 2119: **MUST** = fail if missing, **SHOULD** = fail unless a written reason, **MAY** = note only.

**Severity**

- **High:** breaks clients, loses or double-spends money, leaks data, or lets an agent act without the owner’s yes.
- **Medium:** inconsistent, hard to use, or will force a breaking change later.
- **Low:** polish and docs.

**Ready rule:** no High and at most 3 Medium in the contract.

## House decisions

The guidelines disagree on several choices, so Openapp picks one answer per choice and the checks test against these. Accepted by Dinesh on 19 Dec 2026.

| Topic | Guidelines split | Openapp pick | Why |
| --- | --- | --- | --- |
| Spec format | All agree | OpenAPI 3.1, one file, API first | Zalando #100-101; contract before code |
| JSON property case | Zalando, PayPal: snake\_case. Google, Microsoft: camelCase | camelCase | TypeScript and Next.js stack, no mapping layer |
| Path case | Zalando, Microsoft: kebab-case. Heroku: lowercase | kebab-case, plural nouns | `/context-recipes`, `/spaces` |
| Query parameter case | Zalando: snake\_case | camelCase, same as properties | One case for the client to learn |
| Enum values | Zalando: UPPER\_SNAKE. Others: varied | lower snake\_case strings, extensible | `waiting_for_you`, `ask_first` |
| IDs | Heroku: UUID. Zalando: only if needed | Opaque string with type prefix, e.g. `goal_8f3k2` | Readable in logs, safe to show |
| Dates | All: RFC 3339 / ISO 8601 UTC | RFC 3339 UTC, names end in `At` (`createdAt`) | Zalando #235, Heroku |
| Money | Zalando: money object | `{ amount, currency }`, amount in minor units (pence) | No float rounding |
| Errors | Zalando, adidas: Problem JSON. Microsoft: `error` object | RFC 9457 `application/problem+json` with `code` and `errors[]` extensions | The current standard (replaces RFC 7807) |
| Pagination | Zalando, Google: cursor. Deliveroo: page number | Cursor: `pageSize` + `cursor`, response `nextCursor` | Stable under inserts; no total count |
| Versioning | Zalando: media type. Microsoft: `api-version` query. Deliveroo: domain | Avoid breaking changes; major in path `/v1` only for the public API | Simple for Next.js routes and partners |
| Actions | Zalando: avoid. Google, Microsoft: custom method | State changes as `POST /{resources}/{id}/{verb}` when no field change fits | Matches the CTA matrix |
| Idempotency | Google: request\_id. Microsoft: Repeatability headers | `Idempotency-Key` header on every POST that spends, books or posts | IETF draft, used by Stripe and PayPal |
| Partial update | Microsoft: JSON Merge Patch | PATCH with `application/merge-patch+json` (RFC 7396) | null removes a field, simple to read |

## G - General and contract

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| G1 | The contract is written before code (API first) | OpenAPI change merged before or with the route code | MUST | Zalando #100 |
| G2 | One OpenAPI 3.1 file is the source of truth; types are generated from it | No hand-written request or response types in the app | MUST | Zalando #101, Heroku |
| G3 | Every object, CTA and attribute traces to the domain model (OOUX X1-X6) | Each schema and operation names its OOUX object and CTA | MUST | OOUX checklist |
| G4 | `info` holds title, version, audience and contact | Lint | MUST | Zalando #218, #219 |
| G5 | Every operation has `operationId`, summary, description and at least one example | Lint | MUST | Heroku artifacts, Google AIP-192 |
| G6 | Written in plain US English, glossary words only (Space, Goal, Playbook, Task, Output, Result) | Grep names against the glossary | MUST | Zalando #103 |
| G7 | Each endpoint has a stability label (alpha, beta, stable) | `x-stability` on every path | SHOULD | Heroku, Google AIP-181 |
| G8 | Spectral lint runs in CI and blocks merge on errors | CI log | SHOULD | adidas Spectral ruleset |

## N - Naming and URLs

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| N1 | Collections are plural nouns (`/goals`, `/tasks`) | Lint | MUST | Zalando #134, Google AIP-122 |
| N2 | Path segments are kebab-case, lowercase | Lint | MUST | Zalando #129, Heroku |
| N3 | URLs hold no verbs except the action segment rule in House decisions | Review each path | MUST | Zalando #141, #138 |
| N4 | Nesting is at most 2 levels (`/goals/{goalId}/tasks`); deeper items get a top-level path | Count segments | SHOULD | Zalando #147, Heroku |
| N5 | No trailing slash, no empty segments | Lint | MUST | Zalando #136 |
| N6 | Properties and query parameters are camelCase; acronyms not upper-cased (`apiKey`) | Lint | MUST | Microsoft, Google AIP-140 |
| N7 | One name per concept across UI, API, database and agents | Compare to OOUX object guide | MUST | Zalando #142, OOUX |
| N8 | Booleans read as yes/no (`isPrivate`, `hasOverride`); no negatives (`notVisible`) | Review | SHOULD | Google AIP-140 |
| N9 | Arrays are plural (`citations`), single items singular | Lint | SHOULD | Zalando #120 |
| N10 | Header names are Hyphenated-Pascal (`Idempotency-Key`); no new `X-` headers | Review | SHOULD | Zalando #132, Microsoft |

## M - Methods and status codes

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| M1 | GET, HEAD are safe; GET, PUT, DELETE are idempotent; POST creates or runs an action | Review each operation | MUST | Zalando #148-149, RFC 9110 |
| M2 | Partial update uses PATCH with merge patch; PUT only for full replace | Content-Type on PATCH | MUST | Microsoft, Zalando |
| M3 | Create returns 201 with `Location` and the new resource | Response spec | MUST | Microsoft, Zalando #180 |
| M4 | Async start returns 202 with a link to a status resource (Agent run) | Response spec | MUST | Microsoft LRO, Google AIP-151 |
| M5 | DELETE returns 204; deleting twice is not an error to the client | Test | SHOULD | Microsoft |
| M6 | Only common codes: 200, 201, 202, 204, 400, 401, 403, 404, 409, 412, 415, 422, 428, 429, 500, 503 | Lint | SHOULD | Zalando #150 |
| M7 | Most specific code wins (422 bad field value, 409 wrong state, 412 stale ETag) | Review each error | MUST | Zalando #220 |
| M8 | Every operation lists its success and error responses | Lint | MUST | Zalando #151 |
| M9 | Return the resource state after POST, PUT, PATCH | Response spec | SHOULD | Microsoft |
| M10 | No redirects (3xx) in the JSON API | Review | SHOULD | Zalando #251 |

## D - Data and fields

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| D1 | JSON only; the top level of every response is an object, never a bare array | Lint | MUST | Zalando #167, #110 |
| D2 | Every resource has `id`, `createdAt`, `updatedAt` | Lint | MUST | Heroku |
| D3 | IDs are opaque prefixed strings; clients never parse them | Review | MUST | Heroku, Google AIP-122 |
| D4 | Dates and times are RFC 3339 UTC strings ending `At`; dates only end `On` | Lint | MUST | Zalando #169, #235 |
| D5 | Durations name the unit (`durationMinutes`) | Review | SHOULD | Microsoft, Google AIP-142 |
| D6 | Money is `{ amount, currency }` in minor units with ISO 4217 currency; never a float | Lint | MUST | Zalando #173, #170 |
| D7 | Every number has a `format` (int32, int64, decimal) and bounds | Lint | MUST | Zalando #171 |
| D8 | Enums are lower snake\_case strings and extensible; clients must accept unknown values | `x-extensible-enum` or docs note | MUST | Microsoft, Zalando #112 |
| D9 | Absent and null mean the same; empty arrays are `[]`, never null; booleans never null | Lint | MUST | Zalando #122-124 |
| D10 | Read-only and write-only fields are marked; one schema for read and write | `readOnly` flags | SHOULD | Zalando #252, Google AIP-203 |
| D11 | Required fields are set only when the object is first published | Compare to last release | MUST | Microsoft |
| D12 | Relationships are references (`goalId`), with optional `expand` to embed | Review vs OOUX NOM | SHOULD | Heroku, Zalando #158 |
| D13 | Sensitive fields are marked and never logged (tokens, person notes) | `x-sensitive` flag | MUST | Google AIP-147 |
| D14 | Strings have `maxLength`; free text fields state their limit | Lint | SHOULD | Zalando, OWASP API4 |

Object rules (encapsulation, polymorphism, composition):

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| D15 | State changes only through actions: `status` and system fields are `readOnly`; PATCH that sends one returns 400 `read_only_field` | Test PATCH with `status` | MUST | Microsoft, OOUX CTAs |
| D16 | A field that takes several types uses `oneOf` with a `type` discriminator, never a loose object or many optional fields | Lint for discriminators on polymorphic refs | MUST | OpenAPI 3.1, Google AIP-124 |
| D17 | Composition over inheritance: references plus `expand`, no `allOf` chains between resources; templates state whether a copy is a snapshot or follows by reference | Lint for `allOf` between resource schemas | SHOULD | Zalando #158, OOUX R checks |

## L - Collections

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| L1 | Every list is paginated from day one (adding it later is breaking) | Lint: list ops have `pageSize`, `cursor` | MUST | Zalando #159, Google AIP-158 |
| L2 | Cursor pagination; cursor is opaque, URL-safe and grants no access | Review | MUST | Zalando #160, Google AIP-158 |
| L3 | Response is `{ items, nextCursor }`; `nextCursor` is absent on the last page | Response spec | MUST | Microsoft, Google AIP-158 |
| L4 | `pageSize` has a documented default and maximum; over max is cut down, negative is 400 | Docs + test | MUST | Google AIP-158 |
| L5 | No total count by default | Review | SHOULD | Zalando #254, Microsoft |
| L6 | Filters are plain query params named after fields (`?status=waiting_for_you&goalId=`) | Review | SHOULD | Zalando #236, Google AIP-160 |
| L7 | Sort with one `orderBy` param (`orderBy=-dueAt`); default order is documented | Docs | SHOULD | Microsoft, Google AIP-132 |
| L8 | Unknown filter, sort field or param returns 400, not silent ignore | Test | MUST | Microsoft |

## E - Errors

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| E1 | All errors are `application/problem+json` (RFC 9457) with `type`, `title`, `status`, `detail` | Lint | MUST | RFC 9457, Zalando #176, adidas |
| E2 | Each error has a stable machine `code` (`budget_exceeded`); codes are documented and never change | Error catalogue page | MUST | Microsoft, Google AIP-193 |
| E3 | Field problems list in `errors[]` with `pointer` (JSON Pointer), `code`, `detail` | Response spec | MUST | RFC 9457 extensions, PayPal |
| E4 | `detail` tells the user what to do next in plain words | Review copy | SHOULD | Heroku, Laws of UX |
| E5 | Every response carries `Request-Id`; errors repeat it as `requestId` | Test | MUST | Heroku, Microsoft |
| E6 | No stack traces, SQL or internal names in errors | Test with forced 500 | MUST | Zalando #177 |
| E7 | 400 for malformed, 422 for valid JSON with wrong values, 409 for wrong state | Review vs M7 | MUST | Zalando #220 |
| E8 | 503 and 429 send `Retry-After` | Test | MUST | Zalando #153, RFC 9110 |

## I - Idempotency and concurrency

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| I1 | Every POST that spends credits, pays, books or posts takes an `Idempotency-Key` | Lint list of money ops | MUST | Zalando #229-231, Google AIP-155 |
| I2 | Same key + same body returns the first result; same key + different body returns 422 | Test | MUST | IETF Idempotency-Key draft |
| I3 | Keys are kept at least 24 hours | Docs | SHOULD | Microsoft, Stripe practice |
| I4 | Resources return `ETag`; PATCH and approve accept `If-Match`; stale gives 412 | Test | MUST | Microsoft, Heroku, Google AIP-154 |
| I5 | Money and approval writes require `If-Match` (428 if missing) | Test | SHOULD | RFC 6585 |
| I6 | State changes check the current state; wrong state returns 409 with the current state | Test against the States board | MUST | Domain model states |
| I7 | Long jobs (Agent run, Job) are resources with `status`, `percent`, `error`, `result`; kept 24 hours after done | Response spec | MUST | Microsoft LRO, Google AIP-151 |

## S - Security

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| S1 | HTTPS only; no secrets, tokens or personal data in URLs | Review | MUST | Heroku, White House |
| S2 | Every operation declares its security scheme and scopes | Lint | MUST | Zalando #104-105 |
| S3 | Scopes follow roles: Owner, Admin (no money, delete, roles), Member (view, comment, approve free tasks), Provider | Matrix vs domain model roles | MUST | Domain model v0.5 |
| S4 | Every request checks the caller can reach that Space (no ID guessing across tenants) | Test with a second Space | MUST | OWASP API1, Google AIP-211 |
| S5 | Hidden resources return 404, not 403, when 403 would reveal they exist | Test | SHOULD | Microsoft, Zalando #257 |
| S6 | Rate limits return 429 with `RateLimit` and `Retry-After` headers | Test | MUST | Zalando #153, Heroku |
| S7 | Responses never include fields the caller’s role cannot see (person notes, provider payouts) | Test per role | MUST | OWASP API3 |
| S8 | Inputs are bounded: max body size, max array length, max page size | Lint + test | MUST | OWASP API4 |
| S9 | Webhooks are signed and timestamped; receivers reject old or unsigned calls | Test | MUST | Common webhook practice |

## V - Versioning and compatibility

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| V1 | No breaking change in a released version: no removed or renamed field, operation, enum value or error code | Diff against last release (oasdiff) | MUST | Zalando #106, Microsoft |
| V2 | Changes are additive: new optional fields, new operations, new enum values | Diff | SHOULD | Zalando #107, Google AIP-180 |
| V3 | Clients ignore unknown fields and unknown enum values (tolerant reader) | Client code review | MUST | Zalando #108 |
| V4 | Version scheme follows House decisions; `info.version` uses semantic versioning | Lint | MUST | Zalando #116 |
| V5 | Deprecated items are marked `deprecated: true` with the replacement named | Lint | MUST | Zalando #187 |
| V6 | Deprecated endpoints send `Deprecation` and `Sunset` headers (RFC 9745, RFC 8594) | Test | SHOULD | Zalando #189 |
| V7 | Usage of deprecated endpoints is monitored before shutdown | Dashboard | SHOULD | Zalando #188 |
| V8 | A changelog entry for every contract change | CHANGELOG | MUST | Heroku, Google AIP-185 |

## W - Webhooks and events

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| W1 | Events are part of the contract (OpenAPI webhooks or AsyncAPI) | Spec | MUST | Zalando #194, adidas async guide |
| W2 | Event names are `object.past_verb` (`task.completed`, `approval.requested`) | Lint | MUST | Zalando #213 |
| W3 | Every event has `id`, `type`, `occurredAt`, `spaceId` and the resource reference | Schema | MUST | Zalando #247, #211 |
| W4 | Consumers handle duplicates and out-of-order events | Test with replay | MUST | Zalando #214, #212 |
| W5 | Events carry no sensitive data; consumers fetch details by ID | Review | SHOULD | Zalando #200 |
| W6 | Event schemas follow the same compatibility rules as V1-V3 | Diff | MUST | Zalando #209 |

## P - Performance

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| P1 | Reads respond under 400 ms (p95); anything over 1 s becomes an async job | Load test | SHOULD | Microsoft LRO, Laws of UX R9 |
| P2 | Responses are gzip or br compressed | Header check | SHOULD | Zalando #156 |
| P3 | `fields` param for partial responses on large objects | Spec | MAY | Zalando #157, Google AIP-157 |
| P4 | `expand` to embed related objects and save round trips | Spec | SHOULD | Zalando #158 |
| P5 | Cacheable GETs send `ETag` and `Cache-Control`; others send `no-store` | Header check | MUST | Zalando #227, Heroku |
| P6 | Screens need at most 3 calls to render; a view endpoint is added when more | Count calls per wireframe board | SHOULD | Openapp vertical slice |

## AG - Agent and approval APIs

These checks are Openapp’s own: the guidelines do not cover agents, so they come from the domain model v0.5 rules on approvals, context and credits.

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| AG1 | No endpoint lets an Agent spend, book, post or re-ask without an Approval in state `approved` | Call each money op with an agent token and no approval: expect 409 | MUST | Domain model, Approval kinds |
| AG2 | Approvals are resources (`/approvals/{approvalId}`) with `kind`, `costCredits`, `costMoney`, `why`, `expiresAt` | Schema | MUST | Domain model, Laws of UX R5, R25 |
| AG3 | Approve and decline need an `If-Match` and an `Idempotency-Key` | Test | MUST | I1, I4 |
| AG4 | Every write records `actor` = `{ type: user or agent, id }`; agent writes also name the Agent run | Schema | MUST | Domain model, R24 |
| AG5 | Agent runs return `citations[]` of the Knowledge items in the context pack | Schema | MUST | Scoped knowledge decision |
| AG6 | Context resolves User > Space > Goal > Playbook > Task, nearest wins; the API returns where each item came from (`inheritedFrom`) | Test with an override | MUST | Scoped knowledge |
| AG7 | Private Knowledge and person notes never appear in Provider-facing responses or events | Test with a Provider token | MUST | Domain model privacy |
| AG8 | Paid operations return the credit or money cost before the call (`/quote` or a `preview` field) | Spec | SHOULD | Laws of UX R27 |
| AG9 | Agent mode (`ask_first`, `run_free_tasks`) is a Space field and every agent op checks it | Test both modes | MUST | Domain model v0.5 |
| AG10 | Agent tools call the same public operations as the app; no private back doors | Tool list vs operationIds | SHOULD | API first |

# Agentic layer

Openapp’s real users of the API are agents: a swarm of bounded agents runs each Goal in a loop, built by a factory from versioned definitions, fed by engineered context. The 6 groups below check that layer; REST checks above still apply to every endpoint the tools call.

**Principle cards (248 detailed checks):** each source principle has its own card with rule, failure signs, checks, pass test and evidence. The groups below are the short form; run the full card when that area changes.

| Tab | Cards | Checks |
| --- | --- | --- |
| AWS lens cards | AW1-AW6: 5 AWS principles + pillar add-ons | 52 |
| Blueprint cards | BP1-BP10 principles, BG1-BG5 runtime guides, SQ1-SQ8 spec laws | 100 |
| MCP tool cards | MT1-MT11: Arcade’s 10 categories + evaluate and iterate | 61 |
| Context cards | CE1-CE8: context engineering | 35 |

**Extra modes:** new or changed agent tool → T, CX, AG. New agent or swarm role → SW, OB, DL. Goal loop change → GL, OB, DL.

```mermaid
flowchart LR
  Owner -->|sets Goal, budget, agent mode| Goal
  Goal --> Orchestrator
  Orchestrator -->|plans Tasks| Specialists[Specialist agents]
  Specialists -->|call| Tools[MCP tools]
  Tools -->|same operations| API[Openapp REST API]
  Context[Context pack from Knowledge] --> Specialists
  Specialists -->|spend, book, post| Approval[Approval: owner's yes]
  Approval --> API
  API --> Result
  Result -->|measure vs target| Goal
```

The loop: the Goal sets the target, the orchestrator plans Tasks, specialists act through tools that call the same API, anything that spends, books or posts stops at an Approval, and each Result is measured against the target to plan the next turn.

## T - Agent tools (MCP)

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| T1 | Tools are few and purpose-built for jobs, not one tool per endpoint (`book_provider` not list + create + pay) | Tool count vs CTA matrix | MUST | Anthropic tools guide, Arcade Task Bundle |
| T2 | Each tool is typed Query (read-only), Command (changes state) or Discovery; Query tools have no side effects | `annotations.readOnlyHint` set | MUST | Arcade Tool Types, MCP spec |
| T3 | Names are namespaced verb\_object (`openapp_tasks_search`); no two tools overlap | Review | MUST | Anthropic tools guide |
| T4 | Descriptions are written for the model: when to use, when not, what to call first | Review each description | MUST | Arcade Tool Description, Dependency Hint |
| T5 | Inputs are constrained (enums, ranges) with smart defaults; few required params | Schema | MUST | Arcade Constrained Input, Smart Defaults |
| T6 | Tools accept natural identifiers (“brunch photo shoot”) and resolve them; ambiguous matches ask back | Test | SHOULD | Arcade Natural Identifier, Fuzzy Match |
| T7 | Responses are token-efficient: names over raw IDs, `responseFormat` concise or detailed, paginated | Measure tokens per call | MUST | Anthropic tools guide, Arcade Token-Efficient Response |
| T8 | Errors say how to recover (“top up 40 credits or lower the budget”) and say if retry helps | Test forced errors | MUST | Arcade Recovery Guide, Error Classification |
| T9 | Identity, Space and secrets are injected server-side, never passed through the model | Review tool schemas: no token params | MUST | Arcade Context Injection, Secret Injection |
| T10 | Permissions are checked in code, not in the prompt; each tool declares its scopes | Test with a Member token | MUST | Arcade Permission Gate, Scope Declaration |
| T11 | Long work returns a job ID to poll; multi-step tools succeed or roll back as a whole | Test | MUST | Arcade Async Job, Transactional Boundary |
| T12 | Results include a link to the screen where the owner sees the item | Response has `url` | SHOULD | Arcade GUI URL |

## CX - Context engineering

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| CX1 | Each agent gets the smallest high-signal context: its Context recipe, not the whole Space | Token count per run vs budget | MUST | Anthropic context guide |
| CX2 | Context packs hold references (Knowledge IDs, links) and load detail just in time through tools | Pack schema | SHOULD | Anthropic just-in-time retrieval |
| CX3 | Knowledge resolves by scope User > Space > Goal > Playbook > Task, nearest wins, with `inheritedFrom` on each item | Test with an override (see AG6) | MUST | Scoped knowledge decision |
| CX4 | Each item carries metadata for relevance: kind, scope, `updatedAt`, source | Schema | MUST | Anthropic context guide |
| CX5 | Long runs compact: old tool results cleared, a summary kept, with recall tested | Eval on a long Goal | SHOULD | Anthropic compaction |
| CX6 | Agents write structured notes (run notes, lessons) to a store and read them back next turn | `Knowledge items of kind note, scope Task or Goal` | SHOULD | Anthropic note-taking, Blueprint context hubs |
| CX7 | Sub-agents start with clean context and return a short summary, not their whole transcript | Review handoff schema | MUST | Anthropic sub-agent architectures |
| CX8 | Private notes and person notes are filtered out before any pack leaves the Space or reaches a Provider | Test (see AG7) | MUST | Domain model privacy |
| CX9 | Prompts, recipes and examples are versioned files with a few canonical examples, not edge-case lists | Repo review | SHOULD | Anthropic context guide, AWS behavior as code |

## SW - Swarms and orchestration

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| SW1 | Each agent is single-purpose with a declared scope, tool list, limits and authority (an agent card) | `/agents/{agentId}` returns the card | MUST | AWS principle 1 |
| SW2 | One orchestrator per Goal plans and assigns Tasks; specialists never assign work to each other directly | Trace review | MUST | AWS principle 1, Blueprint orchestration |
| SW3 | Handoffs are structured on the child Agent run (parentRunId, handoffSummary, context pack as inputs), not chat text | Handoff schema | MUST | Blueprint principle 8, orchestration |
| SW4 | Shared state lives in the API (Tasks, Outputs, Dependencies), never only in an agent’s memory | Kill an agent mid-run, resume from the API | MUST | Blueprint principle 9, P6 failure mode |
| SW5 | Parallel agents on one resource use ETags; a conflict returns 412 and the orchestrator decides | Run two agents on one Task | MUST | Blueprint parallel sessions guide, I4 |
| SW6 | Agents talk to each other only through the API or a typed message, so every exchange is logged | Trace review | SHOULD | AWS principle 2 |
| SW7 | A failed specialist is retried or replaced without restarting the Goal; completed steps are kept or compensated | Fault test | MUST | Blueprint recovery guide, Arcade Compensation Handler |
| SW8 | The factory builds agents from versioned definitions (prompt, tools, model, policy); a definition can roll back | Repo + deploy history | MUST | AWS principle 3 |

## GL - Goal loop

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| GL1 | Every Goal has a measurable target, a deadline and success criteria the loop checks each turn | Goal schema | MUST | AWS principle 5 |
| GL2 | Each loop turn is a record: plan, actions, Result, gap to target, next plan | `/agent-runs?goalId=&kind=plan (Check-ins)` | MUST | Blueprint principle 9 |
| GL3 | Hard stop conditions: budget reached, deadline passed, target hit, N turns with no progress | Test each stop | MUST | Blueprint kill switches guide |
| GL4 | Credit and money budgets are checked before each action, not after | Test with a low budget | MUST | Domain model, Space budget |
| GL5 | The owner can pause, resume and stop a Goal’s loop, and the stop takes effect within one step | Test | MUST | Blueprint kill switches guide |
| GL6 | The owner can steer a running loop (change target, add a rule, drop a Task) without a restart | `PATCH /goals/{goalId}` while running | SHOULD | Blueprint principle 10 |
| GL7 | Agents report confidence; low confidence routes to the owner instead of acting | `confidence` field + routing rule | SHOULD | AWS principle 5 |

## OB - Observability and behavior as code

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| OB1 | One trace per Goal turn links reasoning steps, tool calls, Knowledge reads and handoffs | Trace viewer (Langfuse) | MUST | AWS principle 2 |
| OB2 | Each trace records cost (tokens, credits), latency and model used | Trace fields | MUST | AWS principle 2 |
| OB3 | Every tool call is in an audit trail with actor, inputs (redacted) and result | Audit log | MUST | Arcade Audit Trail, AG4 |
| OB4 | Prompts, tool catalogs, recipes, models and policies go through review, tests and staged rollout | PR history | MUST | AWS principle 3 |
| OB5 | Evals run on realistic multi-step tasks with checkable outcomes before a definition ships | Eval suite in CI | MUST | Anthropic tools guide, Blueprint observable evaluation |
| OB6 | Tool versions can run side by side during a change | Tool registry | SHOULD | Arcade Tool Versioning |
| OB7 | Agent run state survives a refresh or crash and can resume | Restart test | MUST | Blueprint P6, recovery guide |

## DL - Delegation surfaces

The API must expose what the screens need for delegated work; these checks trace to the Laws of UX checklist.

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| DL1 | The owner delegates with a Goal, limits and review points, not step-by-step commands | Goal create schema | MUST | Blueprint principle 1 |
| DL2 | Background work emits progress events (`task.progressed`) so screens never look stale | Event list | MUST | Blueprint principle 2, P2 failure mode |
| DL3 | Status uses user words (Planned, Running, Waiting for you, Done), not internal states | Enum review | MUST | Blueprint principle 6 |
| DL4 | Each paused item says why, what is needed and what resumes it (`blockedReason`, `neededFrom`, `resumesWhen`) | Schema | MUST | Blueprint principle 8 |
| DL5 | Results are inspectable: citations, inputs and the agent’s because line are one call away | `GET /agent-runs/{id}` | MUST | Blueprint principle 7, AG5 |
| DL6 | Detail comes in layers: summary by default, `expand` for the trace | Spec | SHOULD | Blueprint principle 4, Arcade Progressive Detail |
| DL7 | Notification level follows the owner’s attention (now, digest, silent) | Space setting | SHOULD | Blueprint principle 3 |
| DL8 | Autonomy levels are explicit per Space and per kind of action, with review depth set by consequence | `agentMode` + approval kinds | MUST | AWS principle 4, Blueprint approvals guide |

## GN - Generated agents, skills and tools

Code owns the rails (stage order, permissions, budgets, Approvals, workflow Tasks); models may generate content, Skills, Tools and Agent templates only inside them.

| ID | Check | How to test | Rule | Source |
| --- | --- | --- | --- | --- |
| GN1 | Every generated item is versioned and starts in Testing; nothing generated runs Live without passing evals and an `activate` Approval | Generate one; try to run it before approval: expect 409 | MUST | AWS AW3, domain model v0.8 |
| GN2 | A Tool’s effect is worked out by code from what it calls, never declared by its author | Generate a tool that calls a pay op but claims read: registry shows spend | MUST | R7-03 |
| GN3 | Generated code Tools are read and write only, sandboxed, with an allowed-hosts list and a timeout | Sandbox test: blocked host, timeout | MUST | Arcade MT9, BG4 |
| GN4 | Composite Tools contain only read and write steps; anything that spends, books or posts stays its own Task with its own Approval | Lint composite steps by effect | MUST | R7-02, AG1 |
| GN5 | Sub-agents spawned on the fly run as Agent run kind `sub` with a spec that is a subset of the parent’s tools and skills | Spawn with an extra tool: refused | MUST | R7-04, BG4.1 |
| GN6 | The Factory agent is Openapp-only and can’t make Factory agents, raise autonomy or move anything past Testing | Agent token tests on those operations: 403 | MUST | R7-06, AW6.10 |
| GN7 | Owners can review changes and evals, deactivate and roll back any generated item in their Space | All 3 operations work | MUST | R7-07, BP10 |
| GN8 | Openapp-wide promotion needs the Space’s `allowPromotion` opt-in, ops review, scrubbed data and `promotedFrom` | Promote without opt-in: refused | MUST | R7-10, CE7.4 |

## Openapp mapping

Domain model v0.5 maps to these first resources: one object = one schema, each CTA = one operation, states = enums. Draft for the contract; the CTA matrix board is the full list.

| Object | Path | Key operations | Note |
| --- | --- | --- | --- |
| Space | `/spaces` | list, get, create, update | Holds `agentMode`, `budget`; tenant for all below |
| Member | `/spaces/{spaceId}/members` | list, invite, update role, remove | Roles Owner, Admin, Member |
| Goal | `/goals?spaceId=` | list, get, create, update, `POST /goals/{goalId}/focus` | Top-level path keeps nesting at 2 |
| Playbook | `/playbooks` | list, get, create from template, update | Reviews playbook is always on |
| Task | `/tasks?goalId=&status=` | list, get, update, `POST /tasks/{taskId}/start`, `/cancel` | States Planned, Running, Waiting for you, Done |
| Dependency | `/tasks/{taskId}/dependencies` | list, add, remove | Proposed, Active, Cleared, Removed |
| Output | `/outputs` | get, `POST /outputs/{outputId}/accept` (OK or OK and pay), `/request-fix` | Paid accept needs Idempotency-Key |
| Result | `/results?goalId=` | list, get | Read-only, written by the system |
| Approval | `/approvals?status=waiting` | list, get, `POST /approvals/{approvalId}/approve`, `/decline` | Kinds book, pay, post, re-ask |
| Job | `/jobs` | list, get, `POST /jobs/{jobId}/offers` | Provider marketplace work |
| Provider profile | `/users/{userId}/provider-profile` | get, update | Provider = a User with a profile |
| Payment | `/payments` | list, get | Created only by approve or accept |
| Credit | `/spaces/{spaceId}/credit-balance`, `/credit-top-ups` | get, create top-up | Monthly reset, top-ups never expire |
| Connection | `/connections` | list, create, delete | Renamed from Account |
| Asset | `/assets` | list, upload, get, delete | Brand kit items |
| Knowledge | `/knowledge?scope=&scopeId=` | list, get, create, update, `POST /knowledge/{knowledgeId}/override` | `kind`, `scope`, `isPrivate` |
| Context recipe | `/context-recipes` | list, get | Per task type |
| Agent run | `/agent-runs` | list, get (status, citations) | 202 async, see I7 |
| Finding | `/findings?spaceId=` | list, get, dismiss | Agent signals |

Agentic layer after OOUX round 5 (domain model v0.6): one new resource, `/agent-templates` (read-only for owners; publish and retire for Openapp ops). The other proposals are folded into existing objects: handoffs and goal-loop turns are Agent runs (`parentRunId`, `subject`, `kind: plan`, listed as Check-ins at `/agent-runs?goalId=&kind=plan`), and run notes are Knowledge items of kind `note`. New operations: `steerGoal`, `stopRun`, `stopAllAgents`.

## Audit template

Copy this block for each run; one row per Partial or Fail.

**Scope:** contract version, mode, objects and operations touched, trigger.

| ID | Check | Path or schema | Evidence | Problem | Fix | Severity | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A1-01 | E1 | `POST /approvals/{approvalId}/approve` 409 | Returns `{ message }` | Not problem+json, no code | Use problem+json with `code: wrong_state` | High | Open |

**Score:** groups checked, High count, Medium count, Ready yes or no.

## Findings log

**Run 1 - 19 Dec 2026, contract v0.4, release mode, my pass plus an independent reviewer.** 19 findings: 8 High, 8 Medium, 3 Low; not ready. All approved and applied in contract v0.5 and domain model v0.9.

| ID | Check | Problem | Fix | Severity | Status |
| --- | --- | --- | --- | --- | --- |
| A-01 | AG1 | How an approved yes is passed to a gated call was undefined | `approvalId` required; checked against the action digest | High | Fixed |
| A-02 | AG1, I | One yes could be reused | Approval `consumed` state, set with the action | High | Fixed |
| A-03 | I | approveAndPay and decideApproval could both charge | approveAndPay takes `approvalId`; 409 if decided | High | Fixed |
| A-04 | I1 | Credit-spending and creating actions lacked Idempotency-Key | Required on all of them | High | Fixed |
| A-05 | GN3 | Generated code Tools could reach outside hosts | Unregistered host counts as post; generated Tools can’t | High | Fixed |
| A-06 | AG, GN1 | updateAgent to a non-Live version; autonomy uncapped | 409 `version_not_live`; cap at agent mode and template | High | Fixed |
| A-07 | S4 | Space-scoped templates, Skills, Tools readable across Spaces | `spaceId` required; 404 across Spaces | High | Fixed |
| A-08 | Flow | deleteSpace needed an export nothing made | exportSpace, getExport, Export object | High | Fixed |
| A-09 | D2, I4 | 9 schemas missing base fields | Added everywhere | Medium | Fixed |
| A-10 | GL3 | No loop stops | completeGoal, auto-done, loop limits, stopReason | Medium | Fixed |
| A-11 | Enums | released and cancel states unclear | `released` status; explicit starting states | Medium | Fixed |
| A-12 | L6 | Filters didn’t match fields | Field-named filters | Medium | Fixed |
| A-13 | G5 | Duplicate operation names | Resource in every lifecycle name | Medium | Fixed |
| A-14 | GN5 | Sub-run subset rule not enforced | 422 `tool_not_in_parent`; no parent Approvals | Medium | Fixed |
| A-15 | E2 | Error codes not catalogued | Error catalogue; `currentStatus`, `approvalId` | Medium | Fixed |
| A-16 | D16 | Loose polymorphic fields | oneOf assignee and event subject | Medium | Fixed |
| A-17 | W | Missing events | 7 more events | Low | Fixed |
| A-18 | Naming | `credits`, `system` actor | `costCredits`; `system` in conventions | Low | Fixed |
| A-19 | IDs | Missing prefixes | `skl_`, `tol_`, `exp_` | Low | Fixed |

## Sources

- [API Stylebook design topics](https://apistylebook.com/design/topics/) - 18 topic groups used as the check groups
- [API Stylebook guidelines index](https://apistylebook.com/design/guidelines/) - 16 guidelines (Atlassian, Cisco, Deliveroo, Google, Heroku, Microsoft, PayPal, Zalando, adidas and others)
- [Zalando RESTful API Guidelines](https://opensource.zalando.com/restful-api-guidelines/) - rule numbers cited as #
- [Microsoft Azure REST API Guidelines](https://github.com/microsoft/api-guidelines/blob/vNext/azure/Guidelines.md)
- [Google AIP index](https://google.aip.dev/general), [AIP-158 Pagination](https://google.aip.dev/158), [AIP-155 Request identification](https://google.aip.dev/155)
- [Heroku HTTP API design guide](https://github.com/interagent/http-api-design)
- [RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457.html)
- [adidas API guidelines](https://github.com/adidas/api-guidelines) - Spectral ruleset idea

Agentic layer sources:

- [AWS Well-Architected Agentic AI Lens - design principles](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/design-principles.html) - 5 principles
- [AI Design Blueprint principles](https://aidesignblueprint.com/en/principles) and [orchestration](https://aidesignblueprint.com/en/orchestration) - 10 principles, failure modes, guides
- [Arcade MCP tool patterns](https://www.arcade.dev/blog/mcp-tool-patterns/) and [pattern catalog](https://www.arcade.dev/patterns) - 10 categories
- [Anthropic: Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- [Anthropic: Writing effective tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)

Principle card sources:

- AWS Agentic AI Lens questions: [AGENTOPS01](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentops01.html), [AGENTOPS05](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentops05.html), [AGENTOPS06](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentops06.html), [AGENTREL02](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentrel02.html), [AGENTREL04](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentrel04.html), [AGENTSEC04](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentsec04.html), [AGENTSEC06](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentsec06.html), [AGENTCOST01](https://docs.aws.amazon.com/wellarchitected/latest/agentic-ai-lens/agentcost01.html)
- AI Design Blueprint: the 10 principle pages, [16 laws](https://aidesignblueprint.com/en/principles/laws), guides on [kill switches](https://aidesignblueprint.com/en/ai-agent-kill-switches-blast-radius-limits), [steering](https://aidesignblueprint.com/en/steering-without-restarting), [background visibility](https://aidesignblueprint.com/en/background-work-visibility), [recovery](https://aidesignblueprint.com/en/long-running-agent-recovery-design), [parallel sessions](https://aidesignblueprint.com/en/parallel-agent-sessions-shared-state-conflict-resolution), [bounded authority](https://aidesignblueprint.com/en/bounded-authority-secure-auditable-agents), [deterministic orchestration](https://aidesignblueprint.com/en/reliable-agent-workflows-deterministic-orchestration)

## Changelog

| Version | Date | Change |
| --- | --- | --- |
| 1.5 | 19 Dec 2026 | GN1-GN8 added: generated agents, skills and tools, deterministic rails (domain model v0.8). 166 checks in 19 groups |
| 1.4 | 19 Dec 2026 | D15-D17 object rules added: state only through actions, polymorphism with a discriminator, composition over inheritance. 158 checks |
| 1.3 | 19 Dec 2026 | Aligned with domain model v0.6 (OOUX round 5): Agent template added; handoffs, loop turns and run notes folded into Agent run and Knowledge item; steerGoal, stopRun, stopAllAgents added |
| 1.2 | 19 Dec 2026 | 4 principle card tabs added: AWS lens, AI Design Blueprint (principles, runtime guides, spec laws), MCP tool design, context engineering. 248 detailed checks |
| 1.1 | 19 Dec 2026 | House decisions accepted; agentic layer added: T, CX, SW, GL, OB, DL (51 checks), loop diagram, 4 new resources. Total 155 checks in 18 groups |
| 1.0 | 19 Dec 2026 | First version: 104 checks in 12 groups, house decisions, Openapp mapping, audit template |
