# MCP tool design - principle cards

One card per category in Arcade’s MCP pattern catalog, joined with Anthropic’s guide on writing tools for agents. The core idea: design the tool for the model, not for a human developer, and enforce safety in code, not in the prompt.

## MT1 - Tool types

**Rule:** every tool is one of Query (read, no side effects), Command (changes something) or Discovery (lists what exists). **Why:** the type decides retries, approvals and caching.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT1.1 | Each tool declares its type | `readOnlyHint` or `destructiveHint` set on every tool | Tool manifest | MUST |
| MT1.2 | Query tools never change state | Query tool calls write nothing in tests | Test | MUST |
| MT1.3 | Command tools that spend, book or post map to an Approval kind | Mapping table complete | Policy | MUST |
| MT1.4 | At least one Discovery tool lets agents list available Playbooks, task types and tools | Discovery tool exists | Manifest | SHOULD |

## MT2 - Tool interface

**Rule:** names, descriptions and inputs are written so a model picks and calls the tool right the first time.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT2.1 | Descriptions read like a note to a new hire: what it does, when to use it, when not, what to call first | Each description has the 4 parts | Manifest review | MUST |
| MT2.2 | Parameter names are unambiguous (`goalId`, not `id` or `goal`) | No bare `id`, `user`, `data` params | Lint | MUST |
| MT2.3 | Inputs are constrained: enums, ranges, formats, max lengths | Every param has a type limit | Schema | MUST |
| MT2.4 | Smart defaults cut required params to the few that matter | Median required params per tool is 3 or fewer | Manifest stats | SHOULD |
| MT2.5 | Natural identifiers are accepted and resolved (“brunch photo shoot”, “next Saturday”) | Test with names and loose dates | Test | SHOULD |
| MT2.6 | Exactly-one-of rules are enforced (`taskId` or `taskName`, not both) | Both given returns a clear error | Test | SHOULD |
| MT2.7 | Performance hints steer usage (“filter by status first; lists over 50 are slow”) | Hint in descriptions of heavy tools | Manifest | SHOULD |

## MT3 - Tool discovery

**Rule:** agents find the right tool by intent, and know what to call before what.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT3.1 | A tool registry lists tools with capabilities, version and health | Registry endpoint | API | MUST |
| MT3.2 | Tools are namespaced by service and resource (`openapp_tasks_search`) and never overlap | Overlap review finds none | Manifest review | MUST |
| MT3.3 | Dependency hints say “call X before Y” where order matters | Hints on all ordered tools | Manifest | SHOULD |
| MT3.4 | Each agent sees only its own tools, not the whole catalog | Agent card tool list is a subset | Agent cards | MUST |
| MT3.5 | Large schemas are revealed in layers (summary first, detail on request) | Schema explorer or `detail` param | Manifest | SHOULD |
| MT3.6 | A health check runs before a tool is relied on; unhealthy tools are hidden | Health endpoint + routing test | Test | SHOULD |

## MT4 - Tool composition

**Rule:** bundle steps that always go together into one tool; offer one capability at the right size. **Why:** every extra call costs tokens, time and a chance to go wrong.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT4.1 | Tools follow jobs in the CTA matrix, not endpoints (`book_provider` wraps find slot + hold + create approval) | Tool count well below endpoint count | Manifest vs OpenAPI | MUST |
| MT4.2 | Batch versions exist where agents act on many items (`tasks_update_many`) | Batch tool for each list-heavy job | Manifest | SHOULD |
| MT4.3 | An abstraction ladder offers a simple and an advanced form where needed | Both forms documented | Manifest | MAY |
| MT4.4 | Fixed sequences are a defined tool chain in code, not left to the model | Chains in orchestrator code | Code review | SHOULD |
| MT4.5 | Scatter-gather tools query several sources in parallel and merge (local scout: maps, reviews, events) | Parallel fetch in one call | Code review | SHOULD |

## MT5 - Tool execution

**Rule:** pick sync, async or transactional on purpose, and make every write safe to retry.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT5.1 | Calls over about 2 s return a job ID to poll instead of blocking | Async pattern on long tools | Manifest | MUST |
| MT5.2 | Every Command tool is idempotent: same key, same result | Retry test makes no duplicate | Test | MUST |
| MT5.3 | Multi-step tools succeed or fail as a whole | Fault mid-tool leaves nothing half-done | Test | MUST |
| MT5.4 | Where a step can’t be undone, a compensation step is defined (cancel booking, delete post) | Compensation per external write | Policy | MUST |
| MT5.5 | Every tool has a timeout and ends cleanly with a clear error | Timeout set per tool | Manifest | MUST |

## MT6 - Tool output

**Rule:** return what the model needs to decide the next step, in as few tokens as possible.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT6.1 | Responses are shaped for the model: names and meaning over raw IDs and nested JSON | Sample responses review | Manifest | MUST |
| MT6.2 | A `responseFormat` option gives concise or detailed output | Param on read tools | Manifest | SHOULD |
| MT6.3 | Large results are paginated or truncated with a note on how to get more | Cap per response with “more” hint | Test | MUST |
| MT6.4 | Summary first, detail on request (progressive detail) | `detail` param or follow-up tool | Manifest | SHOULD |
| MT6.5 | Batch results report partial success per item | Mixed batch returns per-item status | Test | MUST |
| MT6.6 | Results include a link to the screen where the owner can see or edit the item | `url` in Command results | Manifest | SHOULD |
| MT6.7 | Output shapes are consistent across tools (same Task shape everywhere) | Shared schemas | Schema review | MUST |

## MT7 - Tool context

**Rule:** who is calling, for which Space, with what rights, is set by the server at session start and never passed through the model.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT7.1 | Identity anchor: user, Space, role and agent run are bound at session start | Session context object holds all 4 | Code review | MUST |
| MT7.2 | Context is injected server-side; tool schemas have no user, token or Space params | Schema scan finds none | Lint | MUST |
| MT7.3 | Each tool’s reach is bounded to the current Space (context boundary) | Cross-Space call returns 404 | Test | MUST |
| MT7.4 | Large data is passed by reference (Asset URI, Knowledge ID), not pasted into calls | Payload size cap per call | Test | SHOULD |

## MT8 - Tool resilience

**Rule:** errors teach the agent how to recover; the system degrades gracefully instead of failing whole.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT8.1 | Error messages give the fix (“retry after 30 s”, “reduce to 50 items”, “top up 40 credits”) | Every error code has a recovery line | Error catalogue | MUST |
| MT8.2 | Errors say if retry helps (`retryable: true/false`) | Field on all errors | Schema | MUST |
| MT8.3 | Ambiguous input asks back instead of guessing (“Two Saturdays match: 26 Dec or 2 Jan?”) | Confirmation result type exists | Test | MUST |
| MT8.4 | Fuzzy matches auto-accept only above a set confidence; below it they confirm | Threshold set and tested | Test | SHOULD |
| MT8.5 | Partial results are returned when full completion fails | Degraded response test | Test | SHOULD |
| MT8.6 | A fallback tool or path is named for each critical tool | Fallback in manifest | Manifest | SHOULD |

## MT9 - Tool security

**Rule:** access control lives in code; the model never sees secrets.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT9.1 | Secrets (Connection tokens) are injected at run time and never reach the model | Trace scan finds no secrets | Trace scan | MUST |
| MT9.2 | Every tool checks permission in code before running | Member token on owner-only tool returns 403 | Test | MUST |
| MT9.3 | Each tool declares the scopes it needs | Scope list per tool | Manifest | MUST |
| MT9.4 | Every invocation is in the audit trail with actor, params (redacted) and result | Audit sample | Audit log | MUST |
| MT9.5 | Tool results from outside sources are marked untrusted and can’t trigger Command tools on their own | Injection test via a scraped page fails to act | Red-team log | MUST |
| MT9.6 | Outbound fetches block internal network addresses and check redirects | SSRF test blocked | Security test | MUST |

## MT10 - Integration and tool ecosystem

**Rule:** outside systems (Instagram, Google, booking sites, payments) are wrapped behind one consistent tool layer.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT10.1 | One tool gateway fronts every backend, with shared auth, limits and logging | All tools route through the gateway | Architecture | SHOULD |
| MT10.2 | Older or awkward APIs are wrapped by adapters that return the canonical shapes | No raw third-party JSON reaches agents | Code review | MUST |
| MT10.3 | One canonical model (Task, Output, Asset, Money) is used across all tools | Shared schema package | Repo | MUST |
| MT10.4 | Tool versions can run side by side; agents pin a version | Version in tool name or manifest | Manifest | SHOULD |
| MT10.5 | External calls have retries with backoff, circuit breakers and idempotency | Fault test on a flaky backend | Test | MUST |
| MT10.6 | Openapp’s own MCP server exposes the same operations as the REST API, so partners’ agents get the same rules | MCP tools map to operationIds | Manifest vs OpenAPI | SHOULD |

## MT11 - Evaluate and iterate

**Rule:** tools are tested by agents doing real multi-step tasks, and improved from transcripts.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| MT11.1 | An eval set of realistic, multi-step Openapp tasks with checkable outcomes exists (e.g. “book a photographer under £150 for Saturday”) | 30+ tasks in the set | Eval repo | MUST |
| MT11.2 | Metrics per tool: success, calls per task, tokens, errors, time | Dashboard | Dashboard | MUST |
| MT11.3 | Transcripts are read after each change to find confusion (wrong tool, bad params) | Review note per change | PR notes | SHOULD |
| MT11.4 | A held-out test set prevents tuning tools to the eval | Separate held-out set | Eval repo | SHOULD |
| MT11.5 | Description and name changes are A/B tested on the eval before shipping | Eval diff in PR | PR | SHOULD |
