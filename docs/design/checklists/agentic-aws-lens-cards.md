# AWS Agentic AI Lens - principle cards

Each card turns one AWS design principle into checks you can pass or fail. A card has the rule, why it matters, failure signs, the checks (with what “pass” looks like and the evidence to collect), and where it lands in Openapp. The short checks on the main tab (SW, GL, OB, DL) summarise these cards; run the card when that area changes.

Rule strength: **MUST** fails the audit if missing; **SHOULD** fails unless a written reason exists.

## AW1 - Decompose into specialized, bounded agents

**Rule:** every agent has one job, a declared scope, explicit limits and clear authority. **Why:** small agents are easier to test, secure, scale and replace, and every other control depends on this split.

**Failure signs:** agents defined by what they can do rather than what they are accountable for; two agents that overlap; one “do everything” agent; handoffs with no protocol or escalation path; wildcard permissions.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| AW1.1 | Each agent has a written agent card: purpose, owner, inputs, outputs, tools, limits, success criteria | Every agent in the registry has all 7 fields filled | `/agents` list | MUST |
| AW1.2 | Success criteria are measurable and tied to a business metric | Each card names a number (e.g. “post draft accepted first time 80%”) | Agent card + dashboard | MUST |
| AW1.3 | No two agents share a responsibility | A capability matrix shows one owner per task type | Matrix in repo | MUST |
| AW1.4 | Each agent’s tools are the minimum it needs (least privilege) | No agent holds a tool it never called in 30 days of evals | Tool usage report | MUST |
| AW1.5 | Agents are atomic: one task type per call, with input and output schemas | Schemas exist; out-of-scope input returns an abstain result | Schema + test | MUST |
| AW1.6 | Each agent has an explicit “I can’t do this” (abstain) result, not a guess | Test with an out-of-scope task returns abstain | Eval transcript | MUST |
| AW1.7 | Agents are described in a capability taxonomy that drives routing, not hard-coded names | Router reads the taxonomy; swapping an agent needs no code change | Router config | SHOULD |
| AW1.8 | Hierarchies are as shallow as the work allows (orchestrator plus specialists, rarely a third level) | Max depth in traces is 2 | Trace sample | SHOULD |
| AW1.9 | Each critical agent has an ordered fallback (another agent, a simpler model, or the owner) | Fallback chain on the card, exercised in a fault test | Fault test log | SHOULD |

**Openapp:** agents per Playbook step type (copywriter, scheduler, local scout, booking agent, reviewer), one orchestrator per Goal. Feeds main-tab SW1, SW2, SW8.

## AW2 - Make every agent action observable and traceable

**Rule:** reasoning steps, tool calls, memory reads and handoffs land in one trace, so the same data answers cost, speed, quality and safety questions. **Why:** watching servers says nothing about whether an agent did the right thing.

**Failure signs:** only infrastructure metrics; traces that break at agent boundaries; baselines set once and never refreshed; logs that can be edited or hold personal data.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| AW2.1 | One trace ID runs from the owner’s action through orchestrator, specialists, tools and API writes | A sample Goal turn shows one unbroken trace | Langfuse trace | MUST |
| AW2.2 | Every span records agent, model, prompt version, tokens, credits, latency, outcome | All 8 fields present on 100% of spans | Trace schema | MUST |
| AW2.3 | Tool calls log inputs and outputs with secrets and personal data redacted | Redaction test finds no tokens, emails or person notes | Log sample | MUST |
| AW2.4 | Audit log is append-only with integrity checks | Edit attempt fails; hash chain verifies | Audit store config | MUST |
| AW2.5 | KPIs per workflow: completion rate, first-time acceptance, cost per accepted Output, time to Result | Dashboard shows all 4 per Playbook | Dashboard | MUST |
| AW2.6 | Anomaly alerts on agent behaviour: loops, tool-call spikes, denied calls, cost jumps | Alert fires in a seeded test | Alert config + test | SHOULD |
| AW2.7 | Baselines refresh on a schedule (monthly) and after each agent change | Baseline date under 31 days | Dashboard | SHOULD |
| AW2.8 | Cost is attributed per Space, Goal, agent and model | Sum of attributed cost equals the bill within 2% | Cost report | MUST |

**Openapp:** Langfuse is the trace store (see Langfuse Lab); the owner-facing “Why did the agent do this?” reads from the same trace. Feeds main-tab OB1-OB3.

## AW3 - Treat agent behavior as code

**Rule:** prompts, tool catalogs, agent roles, model choices and policies are versioned files that go through review, tests, staged rollout and rollback. **Why:** a one-line prompt edit can change behaviour as much as a code change.

**Failure signs:** prompts edited live in a dashboard; only unit tests, no shadow tests on real traffic; quality measured once at release; eval data never refreshed; rollback written down but never rehearsed.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| AW3.1 | Every prompt, recipe, tool description, model setting and policy lives in the repo | Nothing agent-facing is editable outside a pull request | Repo tree | MUST |
| AW3.2 | Each agent version pins its prompt, model and tool versions at run start; no “latest” reloads mid-run | Run record stores the 3 version IDs | Run record | MUST |
| AW3.3 | Tests run in layers: unit (tool), agent (single task), workflow (whole Goal turn) | All 3 suites in CI | CI config | MUST |
| AW3.4 | Evals use versioned datasets and rubrics, refreshed each month from real runs | Dataset version date under 31 days | Eval repo | SHOULD |
| AW3.5 | LLM-as-judge scores are checked against human labels on a sample | Judge agreement with humans above 85% | Calibration report | SHOULD |
| AW3.6 | Changes roll out in stages: shadow, then 10% of Spaces, then all | Rollout log shows the stages | Feature flags | SHOULD |
| AW3.7 | Review depth follows risk: low-risk changes pass automated gates, money and posting agents need human sign-off | Change policy written and followed | PR history | MUST |
| AW3.8 | Rollback of a prompt, tool or model is one command and is rehearsed each quarter | Last drill date under 92 days | Drill log | MUST |

**Openapp:** this is the Agents Factory rule: the factory builds agents only from versioned definitions. Feeds main-tab SW8, OB4-OB6.

## AW4 - Pair autonomy with proportionate human oversight

**Rule:** decide autonomy levels and escalation paths up front; how deeply a human reviews depends on the consequence of the action. **Why:** reviewing everything causes rubber-stamping, reviewing nothing lets costly mistakes through.

**Failure signs:** alignment handled only in the prompt; one guardrail profile for every agent; every action sent to review (fatigue) or none; risk judged by an LLM that read the same untrusted content.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| AW4.1 | Autonomy levels are named per agent: observer, assistant, autonomous, orchestrator | Every agent card states its level | Agent cards | MUST |
| AW4.2 | Every action has a risk tier set by code, not by the model: Tier 1 free and reversible, Tier 2 checkpointed, Tier 3 needs the owner’s yes | A table maps each tool to a tier | Policy file | MUST |
| AW4.3 | Tier 3 covers spend, book, post, re-ask, delete and anything outside the Space | Policy file includes all 6 | Policy file | MUST |
| AW4.4 | Guardrails work in layers: schema validation and permissions (fixed) plus input and output filters (probabilistic) | Both layers present on every agent | Architecture review | MUST |
| AW4.5 | Inputs are screened for prompt injection before the model sees them, not only outputs after | Injection test on a scraped review is blocked | Red-team log | MUST |
| AW4.6 | Approvers get enough context: what, why, cost, alternatives, what happens if they say no | Approval sheet shows all 5 | Approval screen + API | MUST |
| AW4.7 | Each approval has a timeout and a safe default (usually “don’t do it”) | Expired approval leaves the action undone | Test | MUST |
| AW4.8 | Guardrail hits and approval decisions are logged and reviewed monthly to tune tiers | Review minutes exist | Monthly report | SHOULD |
| AW4.9 | Autonomy is earned: an agent moves up a level only after a measured clean record | Promotion rule written with a threshold | Policy file | SHOULD |

**Openapp:** agent modes “Ask first” and “Run free tasks”, approval kinds book, pay, post, re-ask. Feeds main-tab AG1-AG3, DL8.

## AW5 - Ground autonomous behavior in explicit contracts

**Rule:** schemas, registries, structured success criteria and confidence signals replace guesses about what an agent will do. What used to sit in a prompt becomes an interface that code enforces. **Why:** a contract can be tested and enforced; a prompt can only be hoped.

**Failure signs:** free-text outputs parsed with regex; agents found by hard-coded names; “done” decided by the agent itself; valid JSON treated as a correct answer.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| AW5.1 | Every agent input and output is a JSON schema in the contract | Validation runs on 100% of calls | Schema + middleware | MUST |
| AW5.2 | Invalid output gets one repair try, then abstain or escalate; never a silent pass | Test with malformed output | Test log | MUST |
| AW5.3 | Agents and tools are found through a registry with capabilities, versions and health | Registry endpoint returns all live agents | `/agents` | MUST |
| AW5.4 | Each task type has structured success criteria checked by code or a judge before “Done” | Criteria field on every Task type | Task schema | MUST |
| AW5.5 | A run is complete only after a verified receipt from the destination (post ID, booking reference) | No Task reaches Done without a receipt | Task records | MUST |
| AW5.6 | Outputs carry a confidence signal; low confidence routes to the owner | Routing rule tested at the threshold | Test | SHOULD |
| AW5.7 | Handoffs between agents use a typed contract: goal, inputs, constraints, minimum context, expected output | Handoff schema used everywhere | Trace sample | MUST |
| AW5.8 | Inter-agent messages are signed or pass only through the API, with trust zones per agent group | No agent-to-agent channel outside the API | Architecture review | SHOULD |

**Openapp:** the OpenAPI contract plus agent cards are the contracts; Task “Done” needs a receipt. Feeds main-tab GL1, GL7, SW3.

## AW6 - Pillar add-ons: cost, reliability, security

The lens applies the 5 principles across its 6 pillars. These checks come from the pillar questions that matter most for a swarm (AGENTCOST01, AGENTREL04, AGENTSEC06, AGENTSEC07).

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| AW6.1 | Every reasoning loop has an end condition and a confidence-based exit; no unbounded loops | Max steps and stop rule on every agent | Agent cards | MUST |
| AW6.2 | Handoffs carry the minimum context, never the full conversation history | Handoff payload under a set token cap | Trace sample | MUST |
| AW6.3 | Simple routing uses code, not an AI supervisor | Router is a rule table for known task types | Router code | SHOULD |
| AW6.4 | Model size matches the task (small model for routing and checks, large for planning and writing) | Model choice per agent card, with cost per task | Cost report | SHOULD |
| AW6.5 | Conflicts between agents go to one arbiter (the orchestrator), never peer-to-peer negotiation | No agent edits another agent’s work directly | Trace review | MUST |
| AW6.6 | The control plane keeps state durably (database), not in one process’s memory | Kill the orchestrator process; the Goal resumes | Fault test | MUST |
| AW6.7 | Fallback chains are exercised by fault injection at least each quarter | Drill log under 92 days | Drill log | SHOULD |
| AW6.8 | Agents sit in trust zones; a provider-facing agent cannot read owner-only data | Cross-zone read is denied | Security test | MUST |
| AW6.9 | Rogue-agent detection: an agent acting outside its card (new tool, new destination, cost spike) is paused automatically | Seeded rogue behaviour gets paused | Alert + pause log | MUST |
| AW6.10 | Humans’ oversight controls cannot be changed by any agent (approval rules, audit settings, its own permissions) | Agent token gets 403 on policy endpoints | Security test | MUST |

**Openapp:** credits make cost visible to the owner, so AW6.1-AW6.4 also protect the price promise.
