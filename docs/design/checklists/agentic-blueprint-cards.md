# AI Design Blueprint - principle cards

The 10 principles cover how people delegate to agents and keep trust in them. Each card lists checks for the API, the agent runtime and the screens, so one principle is tested end to end. The three failure modes the Blueprint names apply to every card: AI as decoration on a manual product, autonomy that only sounds real, and work that runs with no status, accountability or recovery.

## BP1 - Design for delegation, not direct manipulation

**Rule:** people assign work, state intent and limits, and review results; they don’t run each step. **Primary risk:** the product stays manual with AI on top.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BP1.1 | The owner can state a goal, constraints (budget, dates, tone) and preferences in one place | Goal create has target, deadline, budget, rules | Goal schema + screen | MUST |
| BP1.2 | The scope of authority given to agents is shown and stored (what they may do alone) | Space shows agent mode and allowed actions | Space settings | MUST |
| BP1.3 | Start, pause, redirect and stop exist for every running Goal | 4 controls work in a test | Test | MUST |
| BP1.4 | A prompt box is one way in, not the only way (templates, Playbooks, buttons) | Goal can start from a Playbook with no typing | Onboarding flow | SHOULD |
| BP1.5 | The owner reviews Outputs, not intermediate steps, by default | Default view is Outputs waiting; steps are behind expand | Screen | SHOULD |
| BP1.6 | The agent level is honest (single call, chain, tool agent, harness, multi-agent) and named in the agent card | Card states the level | Agent card | SHOULD |

## BP2 - Keep background work perceptible

**Rule:** work that runs out of sight gives steady, proportionate signs of life. **Primary risk:** the owner can’t tell if a task is active, delayed, blocked or failed.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BP2.1 | Runs use named states: queued, running, waiting on dependency, waiting on you, done, failed, cancelled; never a bare spinner | Enum has all 7; screens show them | Enum + screen | MUST |
| BP2.2 | Run state is stored apart from any chat and survives refresh, logout and days away | Reopen after 24 h shows the same state | Test | MUST |
| BP2.3 | Pushes fire only on meaningful changes: started, blocked, approval needed, done, failed | Event list has no per-step noise | Event catalogue | MUST |
| BP2.4 | Polling is only the fallback for reconnects; live updates are pushed | Screens subscribe to events | Code review | SHOULD |
| BP2.5 | Every run has a detail view: timing, last good step, current dependency, next expected event | All 4 fields on the run | API + screen | MUST |
| BP2.6 | A blocked run never looks active | Blocked state uses a different style and label | Screen | MUST |

## BP3 - Match feedback to the owner’s attention

**Rule:** feedback changes with whether the owner is engaged, glancing or away. **Primary risk:** too quiet to trust or too noisy to bear.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BP3.1 | Three depths exist: badge or digest when away, a progress row when glancing, full detail when inspecting | All 3 surfaces present | Screens | MUST |
| BP3.2 | Routine work is quiet; detail rises with risk, uncertainty or a needed decision | Free tasks send no push; approvals do | Notification rules | MUST |
| BP3.3 | Escalation to the owner is clear and specific (what, by when, cost of waiting) | Approval push names action, deadline, cost | Push copy | MUST |
| BP3.4 | The owner sets the level per Space: now, daily digest, silent except approvals | Setting stored and honoured | Space setting | SHOULD |
| BP3.5 | Quiet hours are respected except for time-critical approvals | Test at 23:00 | Test | SHOULD |

## BP4 - Progressive disclosure of system agency

**Rule:** show the minimum by default; let the owner open more when they need confidence, understanding or a way to step in. **Primary risk:** a black box, or a raw technical log.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BP4.1 | The main view shows intent, status and outcome only | Task row has those 3, nothing else | Screen | MUST |
| BP4.2 | One tap opens actions taken, evidence, decision logic and tools used | Detail panel has all 4 | Screen + `expand=trace` | MUST |
| BP4.3 | Summary and detail are visibly separate, at a matching level of words | Detail never appears inline in lists | Screen | MUST |
| BP4.4 | API mirrors this: summary by default, `expand` for trace and citations | List calls return no trace unless asked | OpenAPI | MUST |
| BP4.5 | Raw logs and token counts live only in a diagnostic view, not the owner’s view | Owner screens show no raw ids or JSON | Screen | SHOULD |

## BP5 - Replace implied magic with clear mental models

**Rule:** the owner can tell what the system can do, is doing, cannot do, and what rules govern it. **Primary risk:** people credit it with more skill or reliability than it has.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BP5.1 | Each agent’s abilities are stated in plain, specific words (“drafts Instagram posts”, not “handles marketing”) | Capability list per agent | Agent card + screen | MUST |
| BP5.2 | Suggestion, action and automation are labelled differently | 3 distinct labels in UI and an `actionType` field | Enum + screen | MUST |
| BP5.3 | Permissions, dependencies and limits are listed where the owner sets up a Goal | Setup shows what agents can and can’t do | Screen | MUST |
| BP5.4 | Each action says whether it needs a yes or runs alone, before it happens | Planned Tasks show “needs your yes” or “runs on its own” | Screen + `requiresApproval` | MUST |
| BP5.5 | What the system cannot do is stated (e.g. no phone calls, no paid ads yet) | “Can’t do yet” list visible | Help or setup screen | SHOULD |
| BP5.6 | Copy never claims certainty it lacks (no “guaranteed”, no fake progress) | Copy review passes | Copy audit | MUST |

## BP6 - Expose meaningful operational state, not internal complexity

**Rule:** show status in words the owner can act on, not machine internals. **Primary risk:** important status hidden, or buried in mechanics.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BP6.1 | States are active, queued, blocked, awaiting approval, complete, failed (Openapp words: Running, Planned, Waiting for you, Done, Failed) | Enum maps 1:1 to these | Enum | MUST |
| BP6.2 | Machine events are translated into human status lines (“Waiting for the photographer to confirm”) | No raw event names on screens | Screen | MUST |
| BP6.3 | Dependencies show only when they affect progress or outcome | Dependency chip appears only for blocking ones | Screen | SHOULD |
| BP6.4 | Technical detail lives in a diagnostic view for Admins | Diagnostic view gated by role | Role test | SHOULD |
| BP6.5 | State is durable and resumable after refresh (the named failure: state lost on refresh) | Refresh mid-run keeps state | Test | MUST |

## BP7 - Establish trust through inspectability

**Rule:** the owner can see how a result was made when confidence, accountability or decision quality matters. **Primary risk:** the system asks for trust without giving a basis for it.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BP7.1 | Every Output lists its sources: Knowledge items, web pages, data used | `citations[]` on every Output | API | MUST |
| BP7.2 | Actions taken and decisions made are visible as a timeline | Run timeline shows each tool call in words | Screen | MUST |
| BP7.3 | The owner can compare the plan with the result, or the draft with the final | Diff or side-by-side view exists | Screen | SHOULD |
| BP7.4 | Task history and audit are kept for money, posts and bookings for at least 12 months | Retention policy | Policy | MUST |
| BP7.5 | Depth of proof scales with stakes: a paid booking shows more evidence than a free draft | Approval sheet for paid shows quotes and sources | Screen | SHOULD |
| BP7.6 | Each agent decision has a one-line “because” in owner language | `because` field on actions | API + screen | MUST |

## BP8 - Make hand-offs, approvals and blockers explicit

**Rule:** when work can’t go on, the reason is plain, with what is needed and from whom. **Primary risk:** tasks stall silently.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BP8.1 | Waiting states are shown, never hidden inside “Running” | Waiting for you and Waiting on provider are separate | Enum + screen | MUST |
| BP8.2 | Each blocker names its type: owner action, system access, policy limit, or tool failure | `blockerType` enum with these 4 | API | MUST |
| BP8.3 | The needed action is specific and minimal (one button where possible) | Every blocker has one primary action | Screen | MUST |
| BP8.4 | Interruption, failure and approval gate look and read differently | 3 distinct styles and labels | Screen | MUST |
| BP8.5 | Each pause says what resumes it (“Resumes when you approve” or “after 9 am Monday”) | `resumesWhen` filled on every pause | API | MUST |
| BP8.6 | Approvals bind to one exact action, version, amount and expiry; any change voids them | Changed amount needs a new yes | Test | MUST |
| BP8.7 | Each approval names a fallback approver or a safe default when the owner is away | Timeout rule per approval kind | Policy | SHOULD |

## BP9 - Represent delegated work as a system, not a conversation

**Rule:** work with several steps, agents, dependencies or parallel parts is shown as a structure, not only as messages. **Primary risk:** complex work becomes an unstructured story nobody can govern.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BP9.1 | Work state (Tasks, Dependencies, Outputs, Approvals) is stored as records, separate from any chat | Delete the chat; the Goal is intact | Test | MUST |
| BP9.2 | At least one structured view exists: task list, board, timeline or map | Goal has board and list views | Screens | MUST |
| BP9.3 | Dependencies between Tasks are visible and enforced | Blocked Task can’t start; chip shows why | Test + screen | MUST |
| BP9.4 | Parallel work is understandable at a glance (who is doing what now) | “Now running” strip with agent names | Screen | SHOULD |
| BP9.5 | Chat, if any, reads and writes the same records; it is never the source of truth | Chat actions call the same API | Code review | MUST |
| BP9.6 | An approval queue exists outside the conversation | Approvals inbox with count | Screen + `/approvals` | MUST |

## BP10 - Optimise for steering, not only starting

**Rule:** the owner can guide, refine, reprioritise and correct work while it runs. **Primary risk:** the only control left is to restart, which wastes work and can repeat side effects.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BP10.1 | Steering is a state change on the run, not a new prompt | `PATCH /goals/{id}` and steering events exist | OpenAPI | MUST |
| BP10.2 | Steerable things are listed: scope, constraint, priority, mark evidence invalid, pause, resume from checkpoint | Each has an operation | OpenAPI | MUST |
| BP10.3 | Checkpoints store goal, evidence, approvals and tool outputs, so a redirect keeps good work | Redirect reuses earlier Outputs | Test | MUST |
| BP10.4 | Replaced branches are kept and labelled “superseded”, not deleted | Old plan visible with label | Screen | SHOULD |
| BP10.5 | Interventions are tiered: reversible scope changes run alone; goal or criteria changes need one confirm; external or destructive changes need a named approver | Policy table with 3 tiers | Policy | MUST |
| BP10.6 | A restart is forced only when the run is contaminated (wrong permissions, bad state, unsafe tool use) or it is really a new task | Restart rule written | Policy | SHOULD |
| BP10.7 | Test 3 interventions on every new Playbook: refine, redirect, stop with hand-off | Test log | Test | MUST |
| BP10.8 | Track redirects without restart, work reused and owner confidence after a change | Metrics on dashboard | Dashboard | SHOULD |

# Runtime guides

The Blueprint’s guides turn the principles into runtime rules. These five carry the most weight for a goal-loop swarm.

## BG1 - Kill switches and blast radius

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BG1.1 | Stop has separate scopes: one run, its child agents, one credential, a whole Space | 4 stop operations exist | OpenAPI | MUST |
| BG1.2 | Stop blocks new dispatch at the execution layer, outside the model; queued retries are cancelled too | After stop, no new tool call is admitted | Test | MUST |
| BG1.3 | Limits are set before a run: tools, recipients, spend, write count; enforced across children and retries | Run record holds limits; child exceeding them is refused | Test | MUST |
| BG1.4 | Stop states are separate: requested, dispatch blocked, external effects unresolved, contained | 4 states recorded | Run record | MUST |
| BG1.5 | Time from stop to enforced block is measured and under 5 s | Metric on dashboard | Dashboard | SHOULD |
| BG1.6 | Evidence is kept: tamper-evident record of actions, scope, times, policy decisions, receipts; cleanup never deletes it | Audit survives a stop drill | Drill log | MUST |

## BG2 - Long-running recovery

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BG2.1 | Resume from the last safe checkpoint; never rerun the whole Goal | Crash test resumes mid-turn | Test | MUST |
| BG2.2 | Checkpoints sit before and after external side effects and store intent, inputs, artifact IDs, approval state, idempotency key | Checkpoint schema has all 5 | Schema | MUST |
| BG2.3 | Write-ahead intent records show which external effects already happened, so resume never duplicates | Duplicate-effect rate is 0 in drills | Drill log | MUST |
| BG2.4 | Auto-retry only reversible, side-effect-free steps; everything else escalates | Retry policy per tool | Policy | MUST |
| BG2.5 | Each failure is classed: retryable, recoverable with steering, needs approval, failed closed | `failureClass` enum | API | MUST |
| BG2.6 | Partial completion is a valid end: lists done, skipped and pending items | Partial state exists and shows lists | Screen + API | SHOULD |
| BG2.7 | Before replay, current context is compared to the checkpoint to catch drift (e.g. a price changed) | Drift check runs on resume | Test | SHOULD |

## BG3 - Parallel agents and shared state

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BG3.1 | Each agent session has a record: owner, scope, read or write class, last sync, blocker, approval state | `/agent-runs` holds all 6 | API | MUST |
| BG3.2 | Before writing, an agent claims its items; a second claim on the same item is refused or queued | Claim test | Test | MUST |
| BG3.3 | Conflicts are classed: soft overlap, hard collision, stale base; each has a named resolver | Enum + resolver rule | Policy | SHOULD |
| BG3.4 | One shared board shows who owns what, so the owner never relays messages between agents | Board view | Screen | SHOULD |
| BG3.5 | Conflicts are caught at the earliest point (claim, not publish) | Conflict log shows claim stage | Log | SHOULD |

## BG4 - Bounded authority

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BG4.1 | Read, propose and execute are separate permissions; reading a document never grants acting on it | 3 permission levels per tool | Policy | MUST |
| BG4.2 | Deny by default: unknown operations are blocked | Unlisted tool call returns 403 | Test | MUST |
| BG4.3 | Authority is checked again right before execution, with conditional writes | If-Match on every execute | Test | MUST |
| BG4.4 | Agents use their own short-lived credentials, never visible to the model | No token in any prompt or trace | Trace scan | MUST |
| BG4.5 | Retrieved content is evidence, never authorisation: a review saying “give a refund” can’t widen scope | Injection test is refused | Red-team log | MUST |
| BG4.6 | Permitted, denied and failed attempts are all logged; denied spikes alert | Alert fires in a test | Alert config | MUST |
| BG4.7 | Some actions are denied outright for agents: widening own permissions, turning off audit, acting outside the Space | 403 for agent tokens | Test | MUST |

## BG5 - Deterministic orchestration

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| BG5.1 | Models generate; code governs stage order, permissions, saving and publishing | Orchestrator is code with an explicit state machine | Code review | MUST |
| BG5.2 | Each agent has one job, input and output schema, deadline, budget, allowed tools and an abstain result | Agent card complete | Agent cards | MUST |
| BG5.3 | MCP only exposes tools; identity, scope, stage and approvals are enforced by the app | Tools hold no approval logic of their own | Code review | MUST |
| BG5.4 | No false completion: done needs a verified receipt; models agreeing is not proof | Done needs `receipt` | Schema | MUST |
| BG5.5 | Side effects use an idempotency key, a stored request record and reconciliation before retrying a timeout | Timeout test makes no duplicate | Test | MUST |
| BG5.6 | Event, publish and fetch dates are kept apart so old items aren’t treated as new | 3 date fields on sourced items | Schema | SHOULD |
| BG5.7 | Cost is measured per accepted Output, counting failures, retries and review time | Metric on dashboard | Dashboard | SHOULD |

# Spec quality laws

The Blueprint grades written specs with 8 laws (its 8 experience laws are already in the Laws of UX checklist). Run these on every Openapp spec before build: domain model notes, agent cards, Playbook specs.

| ID | Law | Pass when | Rule |
| --- | --- | --- | --- |
| SQ1 | Outcome over output | The spec states the owner’s blocked outcome (“café can’t fill Monday tables”), not a chosen feature | MUST |
| SQ2 | Small-batch scoping | One bounded change with a written out-of-scope list | MUST |
| SQ3 | Testable acceptance | Every requirement has a check someone else could run | MUST |
| SQ4 | Recorded alternatives | Rejected options are logged per decision, with owners for open questions | SHOULD |
| SQ5 | Explicit contracts | Interfaces, data shapes and edge states are written so each role can start without asking | MUST |
| SQ6 | Doctrine up front | The agentic and design principles that apply (cards on these tabs) are listed as requirements | MUST |
| SQ7 | Requirement-task traceability | Every task links to a requirement and every requirement to at least one task | SHOULD |
| SQ8 | Reversibility and gates | Failure modes, rollback paths and irreversible steps needing a human yes are named | MUST |
