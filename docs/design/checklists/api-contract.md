# Openapp - API contract

Dec 19, 2026 · @Dinesh

The REST contract for Openapp’s first build slice, written from domain model v0.6 and the accepted house decisions in the API design checklist. It is the source for `openapi.yaml`; edit here, export when stable.

Every operation maps to a CTA in the domain model’s CTA matrix, and every field to its attribute list (domain model v0.9). Only reads (list, get) and `updateTask` have no CTA of their own. Two exceptions are listed under Open questions: `approveTask` is covered by `decideApproval`, and `getProvider` waits for the next slice.

## Conventions

Every endpoint follows these rules; the resource sections only list what differs.

| Topic | Rule |
| --- | --- |
| Spec | OpenAPI 3.1, one file, written before code |
| Base URL | `https://openapp.ai/api` for the app (no version in the path). A public partner API later gets `/v1` |
| Auth | `session`: Better Auth cookie for people. `agentToken`: short-lived bearer token per Agent run, never shown to the model |
| Roles | `owner`, `admin` (owner minus money, delete, roles), `member` (view, comment, approve free tasks), `agent`, `provider`, `ops` (Openapp staff). Each operation lists who may call it |
| Tenancy | Every object belongs to one Space. Lists need `spaceId` (or a parent ID). Another Space’s ID returns 404 |
| Paths | Plural kebab-case nouns, nesting at most 2 levels. Actions are `POST /{resources}/{id}/{verb}` |
| Fields | camelCase; booleans start with `is` or `has`; arrays are plural |
| IDs | Opaque strings with a type prefix: `spc_`, `gol_`, `pbk_`, `pbt_`, `tsk_`, `dep_`, `apv_`, `out_`, `res_`, `req_`, `agt_`, `agv_` (Agent template), `run_`, `kno_`, skl\_, tol\_, exp\_, `evt_` |
| Dates | RFC 3339 UTC strings; names end in `At` (time) or `On` (date only) |
| Money | `{ amount, currency }`, amount in minor units (pence), currency ISO 4217. Prices to owners are all in, incl. VAT |
| Credits | Whole numbers, field names end in `Credits` |
| Enums | lower snake\_case strings. Clients must accept values they don’t know yet |
| Null | Never sent; an absent field means no value. Empty lists are `[]` |
| Every resource | `id`, `createdAt`, `updatedAt`, and `etag` |
| Actor | Every write records `actor: { type: user, agent or system, id }`; agent writes add `agentRunId` |
| Partial update | `PATCH` with `application/merge-patch+json` |
| Expand | `?expand=` embeds related objects, e.g. `expand=playbook,agentRun` |

**Common headers**

| Header | Direction | Used for |
| --- | --- | --- |
| `Request-Id` | Response, always | Support and traces; repeated in errors as `requestId` |
| `ETag` | Response on single resources | Concurrency |
| `If-Match` | Request on PATCH and every action, except stopRun and stopAllAgents | 412 if stale, 428 if missing on money and approval writes |
| `Idempotency-Key` | Required on every POST that spends credits or money, books, posts, starts or retries an Agent run, or creates a record (including runTask, retryTask, retryRun, rebookTask, generate, steerGoal, addDependency, overrideKnowledge, pinKnowledge, publishAgentTemplate, export) | Safe retries, kept 24 hours |
| `Location` | Response on 201 | URL of the new resource |
| `Retry-After` | Response on 429, 503 | Seconds to wait |
| `RateLimit`, `RateLimit-Policy` | Response | Remaining quota |

**Object rules**

- **State changes only through actions.** `status`, `etag`, money totals and system fields are `readOnly`. A PATCH that sends one returns 400 `read_only_field`; to change state, call the action (`skipTask`, `pauseGoal`).
- **One lifecycle, many objects.** Goal, Playbook, Task and Agent share the same `pause` and `resume` actions (Space uses `stop-all-agents` and `resume`), and Goal and Playbook share `archive` and `unarchive`. All of them use `POST /{resources}/{id}/{verb}`, need `If-Match`, return the updated object, and return 409 `wrong_state` with `currentStatus` when the move isn’t allowed.
- **Templates and copies.** A Playbook is a snapshot of its Playbook template: later template versions never change it (`templateVersion` records which one). An Agent follows its Agent template by reference and moves only through `updateAgent`, and only to a Live version.
- **Fields that take several types** use `oneOf` with a `type` discriminator: Task `assignee`, Agent run `subject`, Output `deliveredBy`, Run step `receipt`, Approval `subject`, Event `subject`. Clients switch on `type`.
- **Deterministic rails, generated content.** Code owns stage order, permissions, budgets, Approvals and `workflow` Tasks. Models write content and may generate Skills, Tools and Agent templates, but only inside those rails: never above the Space’s `agentMode` or the template’s `maxAutonomy`, only with registered Tools, and only Live after evals and an `activate` Approval.
- **Composition over hierarchy.** Objects hold references to the objects they contain (`goalId`, `playbookId`); `expand=` embeds them. Schemas never use `allOf` chains to inherit from each other.
- **Children follow their parent.** Pausing or archiving a Goal pauses its Playbooks and stops their Agent runs; deleting a Space runs the delete rules for everything it holds.
- **Unique operation names.** Shared lifecycle actions get the resource in their name: `deactivateSkill`, `rollbackTool`, `promoteAgentTemplate`.

## Errors, lists and retries

**Errors** use RFC 9457 `application/problem+json`. `code` is stable and documented; `detail` tells the person what to do next; `retryable` tells an agent whether to try again.

```yaml
Problem:
  type: object
  required: [type, title, status, code, requestId]
  properties:
    type: { type: string, format: uri, example: https://openapp.ai/problems/budget-exceeded }
    title: { type: string, example: Monthly budget reached }
    status: { type: integer, example: 409 }
    detail: { type: string, example: This booking is £132 and £40 of your budget is left. Raise the budget or pick a cheaper option. }
    instance: { type: string }
    code: { type: string, example: budget_exceeded }
    retryable: { type: boolean }
    requestId: { type: string }
    currentStatus: { type: string, description: On 409 wrong_state; the object's status now }
    approvalId: { type: string, description: On 409 approval_required; the Approval that was created }
    errors:
      type: array
      items:
        type: object
        required: [pointer, code, detail]
        properties:
          pointer: { type: string, example: /target/amount }
          code: { type: string, example: too_small }
          detail: { type: string }
```

| Status | When | Example `code` |
| --- | --- | --- |
| 400 | Malformed request, unknown field or query parameter, or a read-only field sent (\`read\_only\_field\`) | `unknown_field` |
| 401 | Not signed in, or agent token expired | `unauthenticated` |
| 403 | Signed in but this role can’t do it | `role_not_allowed` |
| 404 | Not found, or in another Space | `not_found` |
| 409 | Wrong state for this action | `wrong_state`, `budget_exceeded`, `approval_required` |
| 412 | `If-Match` is stale | `stale_etag` |
| 415 | Wrong content type | `unsupported_media_type` |
| 422 | Valid JSON, wrong values; same `Idempotency-Key` with a different body | `invalid_value`, `idempotency_key_reused` |
| 428 | `If-Match` missing on a money or approval write | `if_match_required` |
| 429 | Rate limit | `rate_limited` |
| 500 / 503 | Server problem; never shows stack traces | `internal`, `unavailable` |

**Error catalogue** (every `code` used in this contract; codes never change meaning once published):

| Code | Status | Meaning |
| --- | --- | --- |
| `unknown_field`, `read_only_field`, `unknown_filter` | 400 | Field, filter or sort the contract doesn’t allow |
| `unauthenticated` | 401 | Not signed in or token expired |
| `role_not_allowed` | 403 | This role can’t call this operation |
| `not_found` | 404 | Missing, or in another Space |
| `wrong_state` | 409 | The action isn’t allowed from `currentStatus` |
| `approval_required` | 409 | A yes is needed; see `approvalId` |
| `approval_mismatch` | 409 | The Approval passed doesn’t match this exact action |
| `approval_consumed` | 409 | That Approval was already used |
| `approval_changed`, `approval_expired` | 409 | The action changed after the yes, or the yes expired |
| `already_decided` | 409 | The Approval was decided already |
| `budget_exceeded` | 409 | Over the Space’s monthly budget or the Goal’s credit cap |
| `paid_task_running` | 409 | Can’t archive while a paid Task is booked or running |
| `payment_required` | 409 | Paid Output: use approveAndPay |
| `version_not_live` | 409 | Target version isn’t Live |
| `export_required` | 409 | deleteSpace needs a finished export |
| `stale_etag` | 412 | `If-Match` is out of date |
| `unsupported_media_type` | 415 | Wrong content type |
| `invalid_value`, `cycle`, `tool_not_in_parent`, `idempotency_key_reused` | 422 | Wrong values, a dependency loop, a sub run asking for a tool its parent lacks, or a reused key with a new body |
| `if_match_required` | 428 | `If-Match` missing on a money or approval write |
| `rate_limited` | 429 | Slow down; see `Retry-After` |
| `internal`, `unavailable` | 500, 503 | Server problem; never shows internals |

**Lists** are cursor-paginated. Request: `pageSize` (default 25, max 100; above max is cut to 100) and `cursor`. Response: `{ items, nextCursor }`; `nextCursor` is absent on the last page. No total count. Filters are plain field names (`?status=running&goalId=`); sort is `orderBy` with `-` for descending. Unknown filters or sort fields return 400.

**Retries and concurrency**

- Same `Idempotency-Key` with the same body returns the first response; with a different body returns 422 `idempotency_key_reused`.
- Actions check the current state and return 409 `wrong_state` with `currentStatus` when it’s wrong.
- Work over 1 s (agent runs, bookings, exports) returns 202 with `Location` of the Agent run or export to watch.
- Anything that spends, books, posts or re-asks returns 409 `approval_required` with the new Approval in `approvalId`. To go ahead, the caller sends that `approvalId`; the server checks it is `approved`, belongs to this Space, and its `actionDigest` matches this exact action (else 409 `approval_mismatch`), then marks it `consumed` in the same transaction. A consumed Approval can’t be used again (409 `approval_consumed`); a retry needs a new one.

## Resource map

17 resources and 104 operations cover the first slice: an owner creates a Goal, the Planner plans Tasks, agents draft Outputs, the owner says yes, and a Result is recorded. Jobs, Providers, Payments, Assets and Connections come in the next slice.

| Resource | Path | Operations |
| --- | --- | --- |
| Space | `/spaces` | listSpaces, createSpace, getSpace, updateSpace, stopAllAgents, resumeSpace, exportSpace, getExport, deleteSpace |
| Goal | `/goals` | listGoals, createGoal, getGoal, updateGoal, steerGoal, pauseGoal, resumeGoal, completeGoal, archiveGoal, unarchiveGoal |
| Playbook template | `/playbook-templates` | listTemplates, getTemplate (owners); publishTemplate, retireTemplate (ops) |
| Playbook | `/playbooks` | listPlaybooks, startPlaybook, getPlaybook, pausePlaybook, resumePlaybook, archivePlaybook, unarchivePlaybook |
| Task | `/tasks` | listTasks, getTask, updateTask, runTask, rescheduleTask, skipTask, cancelTask, rebookTask, retryTask, pauseTask, resumeTask |
| Dependency | `/tasks/{taskId}/dependencies` | listDependencies, addDependency, removeDependency |
| Approval | `/approvals` | listApprovals, getApproval, decideApproval |
| Output | `/outputs` | listOutputs, getOutput, approveOutput, approveAndPay, requestChanges, rejectOutput |
| Result | `/results` | listResults, getResult |
| Request | `/requests` | listRequests, resolveRequest, snoozeRequest |
| Agent | `/agents` | listAgents, getAgent, updateAgent, pauseAgent, resumeAgent |
| Agent template | `/agent-templates` | listAgentTemplates, getAgentTemplate, generateAgentTemplate, activateAgentTemplate, deactivateAgentTemplate, rollbackAgentTemplate (owners); publishAgentTemplate, retireAgentTemplate, promoteAgentTemplate (ops) |
| Agent run | `/agent-runs` | listAgentRuns, getAgentRun, stopRun, retryRun |
| Skill | /skills | listSkills, getSkill, generateSkill, activateSkill, deactivateSkill, rollbackSkill (owners); retireSkill, promoteSkill (ops) |
| Tool | /tools | listTools, getTool, generateTool, activateTool, deactivateTool, rollbackTool (owners); retireTool, promoteTool (ops) |
| Knowledge item | `/knowledge-items` | listKnowledge, addKnowledge, getKnowledge, updateKnowledge, saveSuggestion, dismissSuggestion, confirmKnowledge, overrideKnowledge, pinKnowledge, unpinKnowledge, forgetKnowledge, undoForget |

Check-ins are Planner runs: `GET /agent-runs?goalId={goalId}&kind=plan`.

## Space

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listSpaces | `GET /spaces` | user | Spaces the caller is a Member of |
| createSpace | `POST /spaces` | user | 201; caller becomes the Owner Member; `Idempotency-Key` |
| getSpace | `GET /spaces/{spaceId}` | owner, admin, member | Space |
| updateSpace | `PATCH /spaces/{spaceId}` | owner; admin except `monthlyBudget` and `allowPromotion` | Space; `If-Match` |
| stopAllAgents | `POST /spaces/{spaceId}/stop-all-agents` | owner | 202; blocks new tool calls at once, stops running and queued Agent runs, status `paused`. `No If-Match: a stop always wins` |
| resumeSpace | `POST /spaces/{spaceId}/resume` | owner | Space `active`; runs stay stopped until retried. `If-Match` |
| exportSpace | `POST /spaces/{spaceId}/export` | owner | 202 with an Export (`exp_`) to watch; a download link when `ready`, kept 7 days. `Idempotency-Key` |
| getExport | `GET /spaces/{spaceId}/exports/{exportId}` | owner | Export status and link |
| deleteSpace | `DELETE /spaces/{spaceId}?exportId=` | owner | 202; 409 `export_required` unless that export is `ready`; stops agents, cancels booked jobs free where allowed; credits stay on the User. `If-Match` |

```yaml
Space:
  type: object
  required: [id, name, type, status, agentMode, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: spc_7Hq2 }
    name: { type: string, maxLength: 120, example: Brew & Bloom }
    type: { type: string, enum: [business, app, creator, other] }
    location: { type: string, maxLength: 200, example: "Wembley Park, London" }
    website: { type: string, format: uri }
    openingHours: { type: array, items: { $ref: '#/components/schemas/OpeningHours' } }
    monthlyBudget: { $ref: '#/components/schemas/Money', description: Cap for paid tasks per calendar month }
    agentMode: { type: string, enum: [ask_first, run_free_tasks], description: Ceiling for every agent in the Space }
    allowPromotion: { type: boolean, description: "Owner opt-in to let Openapp offer this Space's generated items to others, after scrubbing" }
    status: { type: string, enum: [active, paused, deleted], readOnly: true }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
Export:
  type: object
  required: [id, spaceId, status, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: exp_5Tg1 }
    spaceId: { type: string }
    status: { type: string, readOnly: true, enum: [building, ready, expired, failed] }
    downloadUrl: { type: string, format: uri, readOnly: true }
    expiresAt: { type: string, format: date-time, readOnly: true }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
```

## Goal

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listGoals | `GET /goals?spaceId=&status=&isInFocus=` | owner, admin, member | Page of Goals; default `orderBy=-isInFocus,dueOn` |
| createGoal | `POST /goals` | owner, admin | 201; status `planned`; `Idempotency-Key`. Agents may only suggest (Knowledge item kind `fact` on the Space) |
| getGoal | `GET /goals/{goalId}` | owner, admin, member | Goal; `expand=playbooks,lastCheckIn` |
| updateGoal | `PATCH /goals/{goalId}` | owner, admin | Title, due date, focus, loop limits. Target changes go through steerGoal |
| steerGoal | `POST /goals/{goalId}/steer` | owner, admin | 200; no restart; `If-Match`, `Idempotency-Key`. Body: new `target` and/or `rule` text (saved as Knowledge item kind `rule`, scope Goal). The Planner reads it at its next Check-in |
| pauseGoal | `POST /goals/{goalId}/pause` | owner, admin | From `running`; pauses its Playbooks and stops its Agent runs |
| resumeGoal | `POST /goals/{goalId}/resume` | owner, admin | From `paused` |
| completeGoal | `POST /goals/{goalId}/complete` | owner, admin | From `running` or `paused` to `done`; stops the loop. The system also moves a Goal to `done` when `progress` reaches `target` |
| archiveGoal | `POST /goals/{goalId}/archive` | owner | 409 `paid_task_running` if a paid Task is Booked or Running |
| unarchiveGoal | `POST /goals/{goalId}/unarchive` | owner | Back to its last status |

**Loop stops.** The Planner’s loop on a Goal ends on the first of: target reached (auto `done`), `dueOn` passed, `maxCheckIns` reached, `noProgressCheckIns` Check-ins in a row with no gain, the Goal’s `maxCreditsPerCheckIn` or the Space’s `monthlyBudget` reached, or the owner pausing or completing it. Each stop is recorded on the last plan run.

```yaml
Goal:
  type: object
  required: [id, spaceId, title, target, dueOn, status, isInFocus, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: gol_K3p9 }
    spaceId: { type: string }
    title: { type: string, maxLength: 120, example: 40 extra brunch covers a week }
    target: { $ref: '#/components/schemas/Measure', example: { value: 40, unit: covers_per_week } }
    baseline: { $ref: '#/components/schemas/Measure' }
    progress: { $ref: '#/components/schemas/Measure', readOnly: true, description: Sum of Results in the period }
    dueOn: { type: string, format: date }
    isInFocus: { type: boolean, description: At most 5 Goals in focus per Space }
    status: { type: string, enum: [idea, planned, running, paused, done, archived], readOnly: true }
    lastCheckInAt: { type: string, format: date-time, readOnly: true }
    checkInEvery: { type: string, enum: [daily, twice_weekly, weekly], default: weekly }
    maxCheckIns: { type: integer, format: int32, minimum: 1, default: 12 }
    noProgressCheckIns: { type: integer, format: int32, minimum: 1, default: 3, description: Stop after this many Check-ins in a row with no gain }
    maxCreditsPerCheckIn: { type: integer, format: int32, minimum: 0, default: 60 }
    stopReason: { type: string, readOnly: true, enum: [target_reached, due_passed, max_check_ins, no_progress, credit_cap, budget_reached, owner] }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
GoalSteer:
  type: object
  minProperties: 1
  properties:
    target: { $ref: '#/components/schemas/Measure' }
    rule: { type: string, maxLength: 500, example: No discount offers before January }
Measure:
  type: object
  required: [value, unit]
  properties:
    value: { type: number, format: decimal }
    unit: { type: string, maxLength: 40, example: covers_per_week }
```

## Playbook template and Playbook

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listTemplates | `GET /playbook-templates?industry=&goalId=` | owner, admin, member | Live templates; with `goalId`, best match first |
| getTemplate | `GET /playbook-templates/{templateId}` | owner, admin, member | Template with source story and lessons |
| publishTemplate | `POST /playbook-templates/{templateId}/publish` | ops | Draft to Live |
| retireTemplate | `POST /playbook-templates/{templateId}/retire` | ops | Running Playbooks keep their copy |
| listPlaybooks | `GET /playbooks?goalId=&status=` | owner, admin, member | Default `orderBy=priority` |
| startPlaybook | `POST /playbooks` | owner, admin | 201; body `goalId`, `templateId`; copies the template’s Tasks as `planned`; `Idempotency-Key`. Agents may draft (status `idea`) but not start |
| getPlaybook | `GET /playbooks/{playbookId}` | owner, admin, member | `expand=tasks` |
| pausePlaybook / resumePlaybook | `POST /playbooks/{playbookId}/pause` · `/resume` | owner, admin | Pause stops its running Agent runs |
| archivePlaybook / unarchivePlaybook | `POST /playbooks/{playbookId}/archive` · `/unarchive` | owner | 409 if a paid Task is Booked or Running |

```yaml
Playbook:
  type: object
  required: [id, spaceId, goalId, title, status, priority, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: pbk_2Lw8 }
    spaceId: { type: string }
    goalId: { type: string }
    templateId: { type: string, readOnly: true }
    templateVersion: { type: integer, format: int32, readOnly: true, description: Snapshot copied at start; later template versions never change this Playbook }
    title: { type: string, maxLength: 120, example: Weekend brunch push }
    whyItFits: { type: string, maxLength: 500 }
    priority: { type: integer, format: int32, minimum: 1 }
    costEstimate: { $ref: '#/components/schemas/Money' }
    status: { type: string, enum: [idea, planned, running, paused, done, archived], readOnly: true }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
PlaybookTemplate:
  type: object
  required: [id, version, title, method, status, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: pbt_9Qa1 }
    version: { type: integer, format: int32 }
    title: { type: string }
    method: { type: string }
    sourceStory: { type: string }
    industry: { type: string, enum: [cafe, restaurant, retail, salon, fitness, app, creator, other] }
    costRange: { type: object, properties: { min: { $ref: '#/components/schemas/Money' }, max: { $ref: '#/components/schemas/Money' } } }
    daysToResult: { type: integer, format: int32 }
    status: { type: string, readOnly: true, enum: [draft, live, retired] }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
```

## Task

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listTasks | `GET /tasks?spaceId=&goalId=&playbookId=&status=&assignee.type=` | owner, admin, member, agent | Default `orderBy=dueAt` |
| getTask | `GET /tasks/{taskId}` | owner, admin, member, agent | `expand=approvals,outputs,agentRuns,dependencies` |
| updateTask | `PATCH /tasks/{taskId}` | owner, admin; agent (title, checklist) | Title, checklist, due date; `If-Match` |
| runTask | `POST /tasks/{taskId}/run` | agent; owner, admin | 202 with the Agent run; `Idempotency-Key`. Free task: runs alone only if `agentMode` is `run_free_tasks`. Paid or public: 409 `approval_required` and a `book` or `post` Approval; call again with body `approvalId` (checked and consumed, see Retries) |
| rescheduleTask | `POST /tasks/{taskId}/reschedule` | owner, admin | Body `dueAt`; for a Booked task this asks the provider (next slice) |
| skipTask | `POST /tasks/{taskId}/skip` | owner, admin | From `planned`, `waiting_for_you` |
| cancelTask | `POST /tasks/{taskId}/cancel` | owner | From `planned`, `waiting_for_you`, `booked`, `running`, `paused`, `blocked`; response shows any late-cancel fee before it applies |
| rebookTask | `POST /tasks/{taskId}/rebook` | owner | From `cancelled` or `released` (the provider gave the job back); back to `waiting_for_you`; `Idempotency-Key` |
| retryTask | `POST /tasks/{taskId}/retry` | owner, admin | From `failed`; needs a new Approval if the last try needed one (consumed ones never count); `Idempotency-Key` |
| pauseTask / resumeTask | `POST /tasks/{taskId}/pause` · `/resume` | owner, admin | `If-Match` |

```yaml
Task:
  type: object
  required: [id, spaceId, playbookId, title, type, assignee, status, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: tsk_5Rt0 }
    spaceId: { type: string }
    playbookId: { type: string }
    title: { type: string, maxLength: 120, example: Brunch photo shoot }
    type: { type: string, maxLength: 60, example: photo_shoot, description: Picks the Context recipe }
    checklist: { type: array, maxItems: 20, items: { type: object, required: [text, isDone], properties: { text: { type: string, maxLength: 200 }, isDone: { type: boolean } } } }
    assignee:
      description: agent is model-driven; workflow is deterministic code
      oneOf: [ { $ref: '#/components/schemas/AgentAssignee' }, { $ref: '#/components/schemas/WorkflowAssignee' }, { $ref: '#/components/schemas/ProviderAssignee' }, { $ref: '#/components/schemas/OwnerAssignee' } ]
      discriminator: { propertyName: type, mapping: { agent: '#/components/schemas/AgentAssignee', workflow: '#/components/schemas/WorkflowAssignee', provider: '#/components/schemas/ProviderAssignee', owner: '#/components/schemas/OwnerAssignee' } }
    dueAt: { type: string, format: date-time }
    priceAllIn: { $ref: '#/components/schemas/Money', description: Incl. VAT and fees; absent for free tasks }
    estimatedCredits: { type: integer, format: int32, minimum: 0 }
    isPaid: { type: boolean, readOnly: true }
    requiresApproval: { type: boolean, readOnly: true, description: "True if it books, pays or posts" }
    status: { type: string, readOnly: true, enum: [planned, waiting_for_you, booked, running, paused, blocked, released, done, skipped, cancelled, failed] }
    blockedReason:
      type: object
      readOnly: true
      properties:
        type: { type: string, enum: [owner_action, system_access, policy_limit, tool_failure, waits_for_task] }
        neededFrom: { type: string, enum: [owner, provider, system] }
        resumesWhen: { type: string, maxLength: 200, example: Resumes when you reconnect Instagram }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
AgentAssignee: { type: object, required: [type, agentId], properties: { type: { const: agent }, agentId: { type: string } } }
WorkflowAssignee: { type: object, required: [type, workflowId], properties: { type: { const: workflow }, workflowId: { type: string } } }
ProviderAssignee: { type: object, required: [type, providerId], properties: { type: { const: provider }, providerId: { type: string } } }
OwnerAssignee: { type: object, required: [type], properties: { type: { const: owner } } }
```

## Dependency

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listDependencies | `GET /tasks/{taskId}/dependencies` | owner, admin, member, agent | What this Task waits for |
| addDependency | `POST /tasks/{taskId}/dependencies` | owner, admin; agent proposes (`proposed`) | 201; body `waitsForTaskId`, `reason`; 422 `cycle` if it would loop; Idempotency-Key |
| removeDependency | `DELETE /tasks/{taskId}/dependencies/{dependencyId}` | owner, admin | 204 |

```yaml
Dependency:
  type: object
  required: [id, spaceId, waiterType, waiterId, waitsForTaskId, status, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: dep_3Mn6 }
    spaceId: { type: string }
    waiterType: { type: string, enum: [task, playbook] }
    waiterId: { type: string }
    waitsForTaskId: { type: string }
    reason: { type: string, maxLength: 200 }
    status: { type: string, enum: [proposed, active, cleared, removed], readOnly: true }
    createdBy: { $ref: '#/components/schemas/Actor', readOnly: true }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
```

## Approval

An Approval is the owner’s yes, bound to one exact action, amount and version. Gated actions create it; only a person decides it.

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listApprovals | `GET /approvals?spaceId=&status=waiting_for_you` | owner, admin, member | Default `orderBy=expiresAt` |
| getApproval | `GET /approvals/{approvalId}` | owner, admin, member | Approval with `what`, `why`, cost and alternatives |
| decideApproval | `POST /approvals/{approvalId}/decide` | owner; admin and member only for free `post`; never agent | Body `decision: approve or decline`. `If-Match` and `Idempotency-Key` required. 409 `already_decided`, `approval_changed` (action, amount or version changed since it was created) or `approval_expired`. Approving doesn’t run anything; the gated call then passes `approvalId`, which consumes it |

```yaml
Approval:
  type: object
  required: [id, spaceId, subject, kind, what, status, expiresAt, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: apv_8Kd2 }
    spaceId: { type: string }
    subject:
      oneOf: [ { $ref: '#/components/schemas/TaskRef' }, { $ref: '#/components/schemas/AgentTemplateVersionRef' }, { $ref: '#/components/schemas/SkillVersionRef' }, { $ref: '#/components/schemas/ToolVersionRef' } ]
      discriminator: { propertyName: type, mapping: { task: '#/components/schemas/TaskRef', agent_template: '#/components/schemas/AgentTemplateVersionRef', skill: '#/components/schemas/SkillVersionRef', tool: '#/components/schemas/ToolVersionRef' } }
    kind: { type: string, enum: [book, pay, post, re_ask, activate] }
    what: { type: string, maxLength: 200, example: "Book Maya for the brunch photo shoot, Sat 26 Dec, 9-11 am" }
    why: { type: string, maxLength: 300 }
    amount: { $ref: '#/components/schemas/Money', description: "All in, incl. VAT" }
    costCredits: { type: integer, format: int32, minimum: 0 }
    alternatives: { type: array, maxItems: 3, items: { type: string, maxLength: 200 } }
    ifDeclined: { type: string, maxLength: 200, example: The shoot is skipped and the posts use last month's photos }
    actionDigest: { type: string, readOnly: true, description: Hash of the exact action; any change voids the Approval }
    expiresAt: { type: string, format: date-time, description: Safe default after this is to not act }
    status: { type: string, readOnly: true, enum: [waiting_for_you, approved, declined, expired, voided, consumed] }
    decidedAt: { type: string, format: date-time, readOnly: true }
    decidedBy: { $ref: '#/components/schemas/Actor', readOnly: true }
    consumedAt: { type: string, format: date-time, readOnly: true, description: Set in the same transaction as the action it allowed; used once only }
    consumedByRunId: { type: string, readOnly: true }
    requestedByRunId: { type: string, readOnly: true }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
```

## Output

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listOutputs | `GET /outputs?spaceId=&taskId=&status=delivered` | owner, admin, member | Newest first |
| getOutput | `GET /outputs/{outputId}` | owner, admin, member, agent | `expand=agentRun,citations` |
| approveOutput | `POST /outputs/{outputId}/approve` | owner, admin, member | Free Outputs only; 409 `payment_required` for paid ones. `If-Match` |
| approveAndPay | `POST /outputs/{outputId}/approve-and-pay` | owner | Paid Outputs; body `approvalId` of the Output’s `pay` Approval. Decides, consumes and charges in one transaction; 409 `already_decided` if that Approval was decided through decideApproval or an earlier call. `If-Match`, `Idempotency-Key` |
| requestChanges | `POST /outputs/{outputId}/request-changes` | owner, admin, member | Body `note`; status `changes_asked`; the Task runs again. `If-Match` |
| rejectOutput | `POST /outputs/{outputId}/reject` | owner, admin | Body `reason`; nothing is paid; kept 30 days. `If-Match` |

```yaml
Output:
  type: object
  required: [id, spaceId, taskId, kind, status, deliveredBy, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: out_6Fz1 }
    spaceId: { type: string }
    taskId: { type: string }
    kind: { type: string, enum: [photos, post, reply, report] }
    text: { type: string, maxLength: 5000 }
    caption: { type: string, maxLength: 2200 }
    assetIds: { type: array, items: { type: string } }
    deliveredBy:
      oneOf: [ { $ref: '#/components/schemas/AgentRunRef' }, { $ref: '#/components/schemas/JobRef' } ]
      discriminator: { propertyName: type, mapping: { agent_run: '#/components/schemas/AgentRunRef', job: '#/components/schemas/JobRef' } }
    citations: { type: array, items: { $ref: '#/components/schemas/Citation' } }
    price: { $ref: '#/components/schemas/Money' }
    payApprovalId: { type: string, readOnly: true, description: Paid Outputs only }
    status: { type: string, readOnly: true, enum: [draft, delivered, approved, changes_asked, rejected] }
    url: { type: string, format: uri, readOnly: true, description: Screen where the owner sees it }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
```

## Result

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listResults | `GET /results?goalId=&periodStartFrom=&periodStartTo=` | owner, admin, member, agent | Newest first; written only by the system |
| getResult | `GET /results/{resultId}` | owner, admin, member, agent | `expand=causedBy` |

```yaml
Result:
  type: object
  required: [id, spaceId, goalId, measure, isEstimated, periodStart, periodEnd, source, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: res_1Bc4 }
    spaceId: { type: string }
    goalId: { type: string }
    whatChanged: { type: string, maxLength: 200, example: +9 brunch covers on Saturday }
    measure: { $ref: '#/components/schemas/Measure' }
    isEstimated: { type: boolean }
    source: { type: string, enum: [till, google, instagram, owner, agent_estimate] }
    periodStart: { type: string, format: date }
    periodEnd: { type: string, format: date }
    causedByOutputIds: { type: array, items: { type: string } }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
```

## Request

What an agent needs from the owner before a Task can go on (a price list, a reconnect).

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listRequests | `GET /requests?spaceId=&status=open` | owner, admin, member | Oldest open first |
| resolveRequest | `POST /requests/{requestId}/resolve` | owner, admin | Body `answer` or `link` (at least one); unblocks its Task |
| snoozeRequest | `POST /requests/{requestId}/snooze` | owner, admin | Body `untilOn`; reopens that day |

```yaml
Request:
  type: object
  required: [id, spaceId, taskId, agentId, what, status, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: req_4Yh7 }
    spaceId: { type: string }
    taskId: { type: string }
    agentId: { type: string }
    what: { type: string, maxLength: 200, example: Add your brunch prices }
    why: { type: string, maxLength: 300 }
    status: { type: string, readOnly: true, enum: [open, done, snoozed] }
    snoozedUntilOn: { type: string, format: date }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
```

## Agent template

Openapp’s versioned agent designs. A new version reaches a Space only when the Space’s Agent moves to it.

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listAgentTemplates | `GET /agent-templates?spaceId=&status=live` | owner, admin, member | Openapp templates plus this Space’s own (`spaceId` required); never another Space’s. Latest live version of each |
| getAgentTemplate | `GET /agent-templates/{templateId}?version=` | owner, admin, member | One version; default latest live; 404 if it belongs to another Space |
| publishAgentTemplate | `POST /agent-templates/{templateId}/versions` | ops | 201; new version after review, evals and staged rollout; `Idempotency-Key` |
| retireAgentTemplate | `POST /agent-templates/{templateId}/retire` | ops; owner for Space items | Spaces keep their pinned version; `If-Match` |

```yaml
AgentTemplate:
  type: object
  required: [id, version, name, purpose, model, promptVersion, toolIds, maxAutonomy, origin, scope, status, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: agv_LocalScout }
    version: { type: integer, format: int32, example: 3 }
    name: { type: string, example: Local scout }
    purpose: { type: string, maxLength: 300, example: Finds local events and nearby demand that fit a Goal }
    cannotDo: { type: array, items: { type: string }, example: [Book or pay for anything, Post on social accounts] }
    model: { type: string, description: "Fireworks model ID, chosen per template" }
    promptVersion: { type: string, example: local-scout@3.2.0 }
    contextRecipeId: { type: string }
    toolIds: { type: array, items: { type: string }, description: Registered Tools it may call, example: [openapp_findings_create, google_places_search] }
    connectionsNeeded: { type: array, items: { type: string, enum: [google, instagram, till] } }
    limits:
      type: object
      properties:
        maxStepsPerRun: { type: integer, format: int32, example: 25 }
        maxCreditsPerRun: { type: integer, format: int32, example: 40 }
        maxRunMinutes: { type: integer, format: int32, example: 10 }
    successCriteria: { type: array, items: { type: string } }
    maxAutonomy: { type: string, enum: [ask_first, run_free_tasks] }
    origin: { type: string, enum: [openapp, generated] }
    scope: { type: string, enum: [openapp, space] }
    spaceId: { type: string }
    skillIds: { type: array, items: { type: string } }
    generatedFrom: { $ref: '#/components/schemas/GeneratedFrom' }
    evalSnapshot: { $ref: '#/components/schemas/EvalSnapshot' }
    status: { type: string, readOnly: true, enum: [draft, testing, live, deactivated, retired] }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
```

## Agent

A Space’s copy of an Agent template: its pinned version, the owner’s instructions and its status.

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listAgents | `GET /agents?spaceId=&status=` | owner, admin, member | `expand=template,lastRun` |
| getAgent | `GET /agents/{agentId}` | owner, admin, member | Shows what it can and can’t do from its template |
| updateAgent | `PATCH /agents/{agentId}` | owner | `autonomy`: capped at the lower of the Space’s `agentMode` and the template’s `maxAutonomy`. `templateVersion`: only a Live version (409 `version_not_live`). Instructions are Knowledge items of kind `rule`, scoped to the Agent. `If-Match` |
| pauseAgent / resumeAgent | `POST /agents/{agentId}/pause` · `/resume` | owner, admin | Pause stops its running runs; `If-Match` |

```yaml
Agent:
  type: object
  required: [id, spaceId, templateId, templateVersion, name, role, autonomy, status, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: agt_Planner }
    spaceId: { type: string }
    templateId: { type: string }
    templateVersion: { type: integer, format: int32 }
    name: { type: string, example: Planner }
    role: { type: string, enum: [planner, copywriter, local_scout, booker, reviews, reporter, factory], description: "factory is Openapp-only and can't make factory agents, raise autonomy or move anything past testing" }
    autonomy: { type: string, enum: [ask_first, run_free_tasks], description: Never above the Space agentMode }
    status: { type: string, readOnly: true, enum: [working, idle, paused] }
    lastRunAt: { type: string, format: date-time, readOnly: true }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
```

## Agent run

One run of one Agent on a Task, or a Planner run on a Goal (a Check-in). Child runs point to their parent.

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listAgentRuns | `GET /agent-runs?spaceId=&taskId=&goalId=&parentRunId=&kind=&status=` | owner, admin, member | Newest first; `kind=plan&goalId=` gives the Goal’s Check-ins |
| getAgentRun | `GET /agent-runs/{agentRunId}` | owner, admin, member | “Why did it do this?” `expand=steps,citations,children` |
| stopRun | `POST /agent-runs/{agentRunId}/stop` | owner, admin | 202; body `scope: run or run_and_children`. New tool calls are refused at once; `stopState` tracks the rest. `No If-Match: a stop always wins` |
| retryRun | `POST /agent-runs/{agentRunId}/retry` | owner, admin | From `failed` or `stopped`; resumes from the last checkpoint; gated steps need new Approvals (consumed ones never count). `Idempotency-Key` |

**Sub runs.** A Planner starts a sub run (`kind: sub`) with a `spec`. The server checks every tool and skill in the spec against the parent run’s: any extra returns 422 `tool_not_in_parent`. A sub run can’t consume an Approval created for its parent; it asks for its own.

```yaml
AgentRun:
  type: object
  required: [id, spaceId, agentId, kind, subject, modelVersion, promptVersion, status, startedAt, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: run_0Pq3 }
    spaceId: { type: string }
    agentId: { type: string }
    kind: { type: string, enum: [task, plan, sub, generate] }
    spec: { type: object, description: "sub runs only - role, brief, toolIds and skillIds, a subset of the parent's", properties: { role: { type: string }, brief: { type: string }, toolIds: { type: array, items: { type: string } }, skillIds: { type: array, items: { type: string } } } }
    skillsUsed: { type: array, items: { type: object, properties: { skillId: { type: string }, version: { type: integer, format: int32 } } } }
    toolsUsed: { type: array, items: { type: object, properties: { toolId: { type: string }, version: { type: integer, format: int32 } } } }
    subject:
      oneOf: [ { $ref: '#/components/schemas/TaskRef' }, { $ref: '#/components/schemas/GoalRef' } ]
      discriminator: { propertyName: type, mapping: { task: '#/components/schemas/TaskRef', goal: '#/components/schemas/GoalRef' } }
    parentRunId: { type: string }
    handoffSummary: { type: string, maxLength: 1000, description: What the parent asked for and the limits it set }
    modelVersion: { type: string, description: Pinned at start }
    promptVersion: { type: string, description: Pinned at start }
    templateVersion: { type: integer, format: int32 }
    summary: { type: string, maxLength: 500, example: "Drafted 3 posts for the Saturday brunch, using your tone rules" }
    steps: { type: array, items: { $ref: '#/components/schemas/RunStep' } }
    citations: { type: array, items: { $ref: '#/components/schemas/Citation' } }
    usedCredits: { type: integer, format: int32, minimum: 0 }
    outputIds: { type: array, items: { type: string } }
    gapAtStart: { $ref: '#/components/schemas/Measure', description: Plan runs only; target minus progress }
    nextPlan: { type: string, maxLength: 1000, description: Plan runs only; what changes and why }
    status: { type: string, readOnly: true, enum: [running, waiting, done, failed, stopped, interrupted] }
    waitingFor: { type: object, properties: { type: { type: string, enum: [approval, request] }, id: { type: string } } }
    failureClass: { type: string, enum: [retryable, needs_steering, needs_approval, failed_closed] }
    stopState: { type: string, enum: [stop_requested, dispatch_blocked, effects_unresolved, contained] }
    checkpointRef: { type: string }
    resumedFromRunId: { type: string }
    startedAt: { type: string, format: date-time, readOnly: true }
    endedAt: { type: string, format: date-time, readOnly: true }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
RunStep:
  type: object
  required: [action, because, occurredAt]
  properties:
    action: { type: string, maxLength: 200, example: Checked Saturday weather }
    because: { type: string, maxLength: 200, example: Outdoor seating changes which photo leads }
    tool: { type: string }
    receipt:
      oneOf: [ { $ref: '#/components/schemas/ApprovalRef' }, { $ref: '#/components/schemas/PaymentRef' }, { $ref: '#/components/schemas/JobRef' }, { $ref: '#/components/schemas/OutputRef' }, { $ref: '#/components/schemas/PostRef' } ]
      discriminator: { propertyName: type, mapping: { approval: '#/components/schemas/ApprovalRef', payment: '#/components/schemas/PaymentRef', job: '#/components/schemas/JobRef', output: '#/components/schemas/OutputRef', post: '#/components/schemas/PostRef' } }
    occurredAt: { type: string, format: date-time }
Citation:
  type: object
  required: [type, id]
  properties:
    type: { type: string, enum: [knowledge_item, offer, asset, finding, review, web] }
    id: { type: string }
    title: { type: string }
    inheritedFrom: { type: string, enum: [user, space, goal, playbook, task, agent] }
```

## Skill and Tool

A **Skill** is a versioned, tested how-to for one task type (instructions, examples, files). A **Tool** is a registered action an agent may call: `operation` (one API call), `composite` (a chain of registered Tools, read and write steps only) or `code` (sandboxed). A Tool’s `effect` is worked out by code from what it calls; it is never declared by whoever wrote it.

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listSkills / getSkill | `GET /skills?spaceId=&taskType=&status=` · `/skills/{skillId}?version=` | owner, admin, member, agent | Openapp Skills plus this Space’s own (`spaceId` required); another Space’s returns 404 |
| listTools / getTool | `GET /tools?spaceId=&kind=&effect=&status=` · `/tools/{toolId}?version=` | owner, admin, member, agent | The tool registry for this Space, same tenancy rule |
| retireSkill / retireTool | `POST /skills/{skillId}/retire` · `/tools/{toolId}/retire` | ops; owner for Space items | Runs keep their pinned version; `If-Match` |

## Generated agents, skills and tools

Agent templates, Skills and Tools share one lifecycle: Draft → Testing (evals in a sandbox) → Live ⇄ Deactivated → Retired. A generated item reaches Live in a Space only through an `activate` Approval. The same actions exist on `/agent-templates`, `/skills` and `/tools`.

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| generateAgentTemplate / generateSkill / generateTool | `POST /{agent-templates, skills, tools}/generate` | owner, admin | 202 with the Factory Agent run; `Idempotency-Key`. Body: `spaceId`, `brief`, optional `goalId`, `fromRunIds`, `taskType`. Result lands in `testing`, scoped to that Space; passing evals creates an `activate` Approval. Generated code Tools are read and write only |
| deactivateAgentTemplate / deactivateSkill / deactivateTool | `POST /{agent-templates, skills, tools}/{id}/deactivate` | owner (Space items) | Live to Deactivated; Agents fall back to the last Live version; `If-Match` |
| rollbackAgentTemplate / rollbackSkill / rollbackTool | `POST /{agent-templates, skills, tools}/{id}/rollback` | owner (Space items) | Body `version`; must be an older Live version (409 `version_not_live`); `If-Match` |
| promoteAgentTemplate / promoteSkill / promoteTool | `POST /{agent-templates, skills, tools}/{id}/promote` | ops | Needs the Space’s `allowPromotion` opt-in; private data scrubbed; creates a new Openapp item with `promotedFrom`; `Idempotency-Key` |
| activateAgentTemplate / activateSkill / activateTool | POST /{agent-templates, skills, tools}/{id}/activate | owner (Space items) | Body approvalId of the item’s activate Approval; checked against this version’s digest and consumed in the same step; Testing (passed) to Live. If-Match, Idempotency-Key |

```yaml
Skill:
  type: object
  required: [id, version, name, purpose, taskType, origin, scope, status, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: skl_ReviewReply }
    version: { type: integer, format: int32 }
    name: { type: string, maxLength: 80, example: Reply to a Google review in the café's voice }
    purpose: { type: string, maxLength: 300 }
    taskType: { type: string, maxLength: 60, example: review_reply }
    instructions: { type: string, maxLength: 20000 }
    examples: { type: array, maxItems: 5, items: { type: string, maxLength: 2000 } }
    assetIds: { type: array, items: { type: string } }
    origin: { type: string, enum: [openapp, generated] }
    scope: { type: string, enum: [openapp, space] }
    spaceId: { type: string, description: Only when scope is space }
    generatedFrom: { $ref: '#/components/schemas/GeneratedFrom' }
    evalSnapshot: { $ref: '#/components/schemas/EvalSnapshot' }
    promotedFrom: { type: string }
    status: { type: string, readOnly: true, enum: [draft, testing, live, deactivated, retired] }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
Tool:
  type: object
  required: [id, version, name, description, kind, effect, inputSchema, origin, scope, status, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: tol_TasksSearch }
    version: { type: integer, format: int32 }
    name: { type: string, pattern: '^[a-z]+(_[a-z]+)+$', example: openapp_tasks_search }
    description: { type: string, maxLength: 1000, description: "Written for the model - when to use it, when not, what to call first" }
    kind: { type: string, enum: [operation, composite, code] }
    operationId: { type: string, description: kind operation only }
    steps: { type: array, items: { type: string }, description: kind composite only; Tool IDs with read or write effect }
    effect: { type: string, readOnly: true, enum: [read, write, spend, book, post], description: Worked out by code }
    inputSchema: { type: object }
    scopes: { type: array, items: { type: string } }
    connectionsNeeded: { type: array, items: { type: string, enum: [google, instagram, till] } }
    sandbox: { type: object, description: "kind code only. Effect comes from what the tool can do where it calls: a Connection scope that can publish makes it post, one that can pay makes it spend, any unregistered host makes it post; generated Tools may list registered hosts only", properties: { allowedHosts: { type: array, items: { type: string } }, timeoutSeconds: { type: integer, format: int32 } } }
    origin: { type: string, enum: [openapp, generated] }
    scope: { type: string, enum: [openapp, space] }
    spaceId: { type: string }
    generatedFrom: { $ref: '#/components/schemas/GeneratedFrom' }
    evalSnapshot: { $ref: '#/components/schemas/EvalSnapshot' }
    status: { type: string, readOnly: true, enum: [draft, testing, live, deactivated, retired] }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
GeneratedFrom:
  type: object
  properties:
    brief: { type: string, maxLength: 2000 }
    goalId: { type: string }
    agentRunIds: { type: array, items: { type: string } }
    factoryRunId: { type: string, readOnly: true }
EvalSnapshot:
  type: object
  readOnly: true
  required: [suite, casesPassed, casesTotal, score, ranAt]
  properties:
    suite: { type: string, example: review_reply@4 }
    casesPassed: { type: integer, format: int32 }
    casesTotal: { type: integer, format: int32 }
    score: { type: number, format: decimal, minimum: 0, maximum: 1 }
    passMark: { type: number, format: decimal }
    sandboxId: { type: string }
    ranAt: { type: string, format: date-time }
```

## Knowledge item

Everything agents know about the owner and the business, scoped so the nearest scope wins. Run notes and steering rules are Knowledge items too.

| Operation | Request | Who | Returns and rules |
| --- | --- | --- | --- |
| listKnowledge | `GET /knowledge-items?spaceId=&scope=&scopeId=&kind=&status=` | owner, admin, member; agent (own Space, no person notes for provider-facing agents) | Nearest scope first, then confirmed first; each item shows `inheritedFrom` |
| addKnowledge | `POST /knowledge-items` | owner, admin; agent (saved as `suggested`, or `saved` with `isEstimated: true`) | 201; `Idempotency-Key` |
| getKnowledge | `GET /knowledge-items/{knowledgeItemId}` | owner, admin, member | Knowledge item; inheritedFrom shows when it applies from a higher scope; person notes hidden from provider-facing agents |
| updateKnowledge | `PATCH /knowledge-items/{knowledgeItemId}` | owner, admin | Text, evidence, private flag |
| saveSuggestion | `POST /knowledge-items/{knowledgeItemId}/save` | owner, admin | `suggested` to `saved` |
| dismissSuggestion | `POST /knowledge-items/{knowledgeItemId}/dont-save` | owner, admin | `suggested` to `not_saved` |
| confirmKnowledge | `POST /knowledge-items/{knowledgeItemId}/confirm` | owner, admin | Sets `isEstimated: false`; people facts need the owner |
| overrideKnowledge | `POST /knowledge-items/{knowledgeItemId}/override` | owner, admin | 201; body `scope`, `scopeId`, `text`; a new item on a lower scope that wins over this one there |
| pinKnowledge | `POST /knowledge-items/{knowledgeItemId}/pins` | owner, admin | Body `scope`, `scopeId`; also applies to that scope |
| unpinKnowledge | `DELETE /knowledge-items/{knowledgeItemId}/pins/{scopeId}` | owner, admin | 204 |
| forgetKnowledge | `POST /knowledge-items/{knowledgeItemId}/forget` | owner, admin | Hidden from agents at once; undo for 30 days |
| undoForget | `POST /knowledge-items/{knowledgeItemId}/undo-forget` | owner, admin | Within 30 days |

```yaml
KnowledgeItem:
  type: object
  required: [id, kind, scope, text, isPrivate, status, createdAt, updatedAt, etag]
  properties:
    id: { type: string, example: kno_2Vx9 }
    spaceId: { type: string, description: Absent only for User-scope preferences and Playbook template lessons }
    kind: { type: string, enum: [fact, rule, tone, preference, learned, note, person_note, brief, lesson, provider_note] }
    scope: { type: string, enum: [user, space, goal, playbook, task, agent, provider, playbook_template, brand_kit, offer, audience] }
    scopeId: { type: string }
    text: { type: string, maxLength: 2000, example: Never mention discounts in review replies }
    source: { type: string, enum: [owner, agent, website, google, till, provider] }
    evidence: { type: string, maxLength: 500 }
    isPrivate: { type: boolean, description: Set by the system for person notes; never reaches providers }
    isEstimated: { type: boolean, description: Saved items are estimated or confirmed; confirmKnowledge sets false }
    status: { type: string, readOnly: true, enum: [suggested, saved, not_saved, forgotten] }
    pinnedTo: { type: array, items: { type: object, properties: { scope: { type: string }, scopeId: { type: string } } } }
    expiresAt: { type: string, format: date-time, description: Notes end when their Task or Goal is Done }
    inheritedFrom: { type: string, readOnly: true, enum: [user, space, goal, playbook, task, agent], description: Only in list results for a lower scope }
    createdBy: { $ref: '#/components/schemas/Actor', readOnly: true }
    createdAt: { type: string, format: date-time, readOnly: true }
    updatedAt: { type: string, format: date-time, readOnly: true }
    etag: { type: string, readOnly: true }
```

## Shared schemas

```yaml
Money:
  type: object
  required: [amount, currency]
  properties:
    amount: { type: integer, format: int64, description: Minor units (pence), example: 13200 }
    currency: { type: string, pattern: '^[A-Z]{3}$', example: GBP }
Actor:
  type: object
  required: [type, id]
  properties:
    type: { type: string, enum: [user, agent, system] }
    id: { type: string }
    agentRunId: { type: string }
OpeningHours:
  type: object
  required: [day, opensAt, closesAt]
  properties:
    day: { type: string, enum: [mon, tue, wed, thu, fri, sat, sun] }
    opensAt: { type: string, pattern: '^\d{2}:\d{2}$', example: '08:00' }
    closesAt: { type: string, pattern: '^\d{2}:\d{2}$', example: '16:00' }
TaskRef: { type: object, required: [type, id], properties: { type: { const: task }, id: { type: string } } }
GoalRef: { type: object, required: [type, id], properties: { type: { const: goal }, id: { type: string } } }
AgentRunRef: { type: object, required: [type, id], properties: { type: { const: agent_run }, id: { type: string } } }
JobRef: { type: object, required: [type, id], properties: { type: { const: job }, id: { type: string } } }
ApprovalRef: { type: object, required: [type, id], properties: { type: { const: approval }, id: { type: string } } }
PaymentRef: { type: object, required: [type, id], properties: { type: { const: payment }, id: { type: string } } }
OutputRef: { type: object, required: [type, id], properties: { type: { const: output }, id: { type: string } } }
AgentTemplateVersionRef: { type: object, required: [type, id, version], properties: { type: { const: agent_template }, id: { type: string }, version: { type: integer, format: int32 } } }
SkillVersionRef: { type: object, required: [type, id, version], properties: { type: { const: skill }, id: { type: string }, version: { type: integer, format: int32 } } }
ToolVersionRef: { type: object, required: [type, id, version], properties: { type: { const: tool }, id: { type: string }, version: { type: integer, format: int32 } } }
PostRef: { type: object, required: [type, id, url], properties: { type: { const: post }, id: { type: string }, url: { type: string, format: uri } } }
Page:
  type: object
  required: [items]
  properties:
    items: { type: array, items: {}, description: The page's objects; each list operation names their type }
    nextCursor: { type: string, description: Absent on the last page }
```

## Events

Screens and partners get changes as events instead of polling; polling is only for reconnects. Events fire on meaningful changes only and carry IDs, not private data: consumers fetch details with the normal GETs. Webhooks are signed (`Openapp-Signature`, HMAC-SHA256 over timestamp and body) and refused if older than 5 minutes. Consumers must handle duplicates and out-of-order delivery.

| Event | Fires when | Main use |
| --- | --- | --- |
| `approval.requested` | A gated action needs the owner’s yes | Push to the owner; Approvals badge |
| `approval.decided` | Approved, declined, expired or voided. approval.consumed (its own event) fires when the gated action uses the Approval, with the run or action that used it | Agent run resumes or stops |
| `task.progressed` | Task status changes | Today and Goal screens |
| `task.blocked` | Task becomes blocked, with `blockedReason` | Show the blocker first |
| `task.completed` | Task is done | Next Tasks unblock |
| `output.delivered` | An Output waits for the owner’s OK | Push and inbox |
| `output.decided` | An Output is approved, sent back or rejected | Task and Result follow-up |
| `agent_run.started` / `agent_run.waiting` / `agent_run.finished` | Run starts, waits for an Approval or Request, or ends (done, failed, stopped) | Live run strip |
| `goal.checked_in` | A Planner plan run finishes | Check-in card on the Goal |
| `goal.status_changed` / `playbook.status_changed` | Paused, resumed, completed (with `stopReason`) or archived | Goal and Playbook screens |
| `result.recorded` | A new Result is measured | Goal progress |
| `request.opened` | An agent needs something from the owner | Requests list |
| `space.agents_stopped` | stopAllAgents took effect | Banner on every screen |
| `version.tested` / `version.activated` / `version.deactivated` | A generated Agent template, Skill or Tool passed or failed evals, went Live, or was turned off | Review card; Agents’ tool lists |
| `export.ready` | A Space export can be downloaded | Settings |

```yaml
Event:
  type: object
  required: [id, type, occurredAt, spaceId, subject]
  properties:
    id: { type: string, example: evt_9Wn2 }
    type: { type: string, example: approval.requested }
    occurredAt: { type: string, format: date-time }
    spaceId: { type: string }
    subject:
      oneOf: [ { $ref: '#/components/schemas/TaskRef' }, { $ref: '#/components/schemas/GoalRef' }, { $ref: '#/components/schemas/ApprovalRef' }, { $ref: '#/components/schemas/OutputRef' }, { $ref: '#/components/schemas/AgentRunRef' }, { $ref: '#/components/schemas/AgentTemplateVersionRef' }, { $ref: '#/components/schemas/SkillVersionRef' }, { $ref: '#/components/schemas/ToolVersionRef' }, { $ref: '#/components/schemas/PlaybookRef' }, { $ref: '#/components/schemas/ResultRef' }, { $ref: '#/components/schemas/RequestRef' }, { $ref: '#/components/schemas/SpaceRef' }, { $ref: '#/components/schemas/ExportRef' } ]
      discriminator: { propertyName: type, mapping: { task: '#/components/schemas/TaskRef', goal: '#/components/schemas/GoalRef', approval: '#/components/schemas/ApprovalRef', output: '#/components/schemas/OutputRef', agent_run: '#/components/schemas/AgentRunRef', agent_template: '#/components/schemas/AgentTemplateVersionRef', skill: '#/components/schemas/SkillVersionRef', tool: '#/components/schemas/ToolVersionRef', playbook: '#/components/schemas/PlaybookRef', result: '#/components/schemas/ResultRef', request: '#/components/schemas/RequestRef', space: '#/components/schemas/SpaceRef', export: '#/components/schemas/ExportRef' } }
    status: { type: string, description: The subject's status after the change }
    agentRunId: { type: string }
PlaybookRef: { type: object, required: [type, id], properties: { type: { const: playbook }, id: { type: string } } }
ResultRef: { type: object, required: [type, id], properties: { type: { const: result }, id: { type: string } } }
RequestRef: { type: object, required: [type, id], properties: { type: { const: request }, id: { type: string } } }
SpaceRef: { type: object, required: [type, id], properties: { type: { const: space }, id: { type: string } } }
ExportRef: { type: object, required: [type, id], properties: { type: { const: export }, id: { type: string } } }
```

## Open questions

- [ ] **Who decides an Approval?** Draft: the owner decides all kinds; admins and members may approve only free `post` Approvals (model: members approve free tasks; admins never touch money). Confirm.
- [ ] **Agent roles for v1:** planner, copywriter, local\_scout, booker, reviews, reporter. Add or cut any?
- [ ] **“Review and book” naming:** the CTA matrix lists `approveTask`; here it is `decideApproval` on the Task’s `book` Approval, so one operation covers every yes. Update the CTA matrix to match?
- [ ] **Partner webhooks:** events are internal (screens) in the first slice; external webhook subscriptions wait for the public `/v1` API. OK?
- [ ] **Late-cancel fee:** `cancelTask` shows the fee in its response before applying it. Needs a two-step confirm (preview, then cancel with `If-Match`) once Jobs arrive.

## Changelog

| Version | Date | Change |
| --- | --- | --- |
| 0.6 | 19 Dec 2026 | Re-check N-01 to N-07: activate operations that consume the activate Approval; Tool effect from Connection scopes; const-typed version and resource refs for discriminators; base fields required; stops skip If-Match; approval.consumed event; usedCredits. Export fixes: YAML values with commas quoted, RunStep occurredAt, Page items typed, getKnowledge described. Exported to docs/api/openapi.yaml (branch feat/openapi-contract); Spectral and Redocly clean; TypeScript types compile. Code review: agent tokens only on operations whose Who names an agent, PATCH bodies use Patch schemas, resolveRequest body is answer or link. 17 resources, 104 operations |
| 0.5 | 19 Dec 2026 | API design audit A-01 to A-19 applied: Approvals passed by `approvalId`, checked against the action and consumed once; approveAndPay can’t double-charge; Idempotency-Key on every credit-spending or creating action; generated code Tools can’t reach unregistered hosts; updateAgent only to Live versions with autonomy capped; Space-scoped templates, Skills and Tools never cross Spaces; export before delete; Goal loop stops and completeGoal; base fields on every resource; `released` Task status; field-named filters; unique operation names; sub-run tool check; error catalogue; oneOf assignee and event subject; more events; `costCredits`. 17 resources, 101 operations |
| 0.4 | 19 Dec 2026 | Domain model v0.8: Skill and Tool resources; one lifecycle for generated agents, skills and tools (generate, deactivate, rollback, promote; Live only after evals and an `activate` Approval); Approval subject can be a version; Agent run kinds `sub` and `generate`; Task assignee `workflow`; `agent_instruction` kind retired; Space `allowPromotion`. 16 resources, 98 operations |
| 0.3 | 19 Dec 2026 | Object rules added: state changes only through actions (read-only status, 400 `read_only_field`), one shared lifecycle, templates as snapshot (Playbook) or reference (Agent), `oneOf` with a `type` discriminator for subject, deliveredBy and receipt, composition over `allOf`, children follow their parent. Playbook gets `templateVersion` |
| 0.2 | 19 Dec 2026 | Traced to domain model v0.7: added deleteSpace, Playbook template publish and retire, Knowledge save, don’t save, pin and unpin; autonomy uses ask\_first; Knowledge status is saved with an isEstimated flag. 80 operations |
| 0.1 | 19 Dec 2026 | First draft from domain model v0.6: 14 resources, 73 operations, shared schemas, 12 events |
