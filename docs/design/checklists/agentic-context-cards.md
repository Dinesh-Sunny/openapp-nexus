# Context engineering - principle cards

Context is what an agent sees when it acts: instructions, tools, examples, Knowledge, history. These cards come from Anthropic’s context engineering guide and Openapp’s scoped knowledge model. The core idea: give each agent the smallest set of high-signal tokens that makes the right outcome likely.

## CE1 - Context is a finite budget

**Rule:** treat tokens as a budget with falling returns; more context can make answers worse. **Failure signs:** whole Space dumped into every call; cost rising with no quality gain; answers drifting on long runs.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| CE1.1 | Each task type has a token budget for its context pack | Budget field on every Context recipe | Recipe schema | MUST |
| CE1.2 | Packs are measured per run against the budget | Trace records pack tokens | Trace | MUST |
| CE1.3 | Quality is tested at smaller pack sizes to find the useful minimum | Eval at 3 sizes per recipe | Eval report | SHOULD |
| CE1.4 | Items are ranked by relevance and cut from the bottom when over budget | Ranking + cut rule in code | Code review | MUST |

## CE2 - System prompts at the right altitude

**Rule:** prompts are specific enough to guide, loose enough to let the model use judgment. **Failure signs:** long if-then rules that break on new cases; vague “be helpful” prompts.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| CE2.1 | Each agent prompt starts minimal and grows only from observed failures | Prompt history shows a failure note per addition | Repo history | SHOULD |
| CE2.2 | Prompts are sectioned (role, goal, rules, tools, output) with clear headings or tags | Template used by every agent | Repo | MUST |
| CE2.3 | No hard-coded logic that code should own (prices, approval rules, limits) | Prompt scan finds none | Review | MUST |
| CE2.4 | Owner’s brand voice and rules come from Knowledge, not baked into prompts | Prompts reference recipe slots | Repo | MUST |

## CE3 - Minimal, clear tool sets

**Rule:** a small tool set with no overlap; ambiguous choices confuse agents. Detailed tool rules are on the MCP tool cards.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| CE3.1 | Each agent loads only its own tools | Agent card tool list under 10 | Agent cards | MUST |
| CE3.2 | No two tools in one agent’s set could do the same job | Overlap review | Review | MUST |
| CE3.3 | Tool outputs are token-efficient (see MT6) | Average tokens per tool result tracked | Dashboard | SHOULD |

## CE4 - A few canonical examples

**Rule:** show a small set of varied, typical examples, not a list of every edge case.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| CE4.1 | Each task type has 2-5 canonical examples of a good Output | Example set per recipe | Repo | SHOULD |
| CE4.2 | Examples are varied (different businesses, tones, sizes) | Review | Review | SHOULD |
| CE4.3 | Accepted Outputs from the owner can become Space-level examples, with the owner’s yes | “Use as example” action exists | API + screen | SHOULD |
| CE4.4 | Examples are versioned with the prompt | Same PR | Repo | MUST |

## CE5 - Just-in-time retrieval

**Rule:** keep light references (IDs, links, queries) in context and load the detail with tools when needed. **Failure signs:** every Asset and review pasted up front; stale copies of data in prompts.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| CE5.1 | Packs hold references plus short summaries; full items load through a read tool | Pack schema has `ref` + `summary` | Schema | SHOULD |
| CE5.2 | Metadata travels with each reference: kind, scope, `updatedAt`, source | All 4 on every item | Schema | MUST |
| CE5.3 | Scope inheritance resolves User > Space > Goal > Playbook > Task, nearest wins; overrides need the owner’s yes | Override test | Test | MUST |
| CE5.4 | Each item says where it came from (`inheritedFrom`) so the owner can see it in the Knowledge panel | Field + panel | API + screen | MUST |
| CE5.5 | A hybrid choice is written per recipe: what is loaded up front vs on demand | Recipe states both lists | Recipe | SHOULD |
| CE5.6 | Private items and person notes never enter packs for Provider-facing agents | Provider pack scan | Test | MUST |

## CE6 - Compaction

**Rule:** when a run nears its limit, summarise and continue from the summary; clear old tool results first. **Failure signs:** runs that forget the goal halfway; summaries that drop decisions.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| CE6.1 | Old tool results are cleared once used | Trace shows clearing | Trace | SHOULD |
| CE6.2 | Compaction keeps goal, decisions, open items, approvals and constraints | Summary template has these 5 | Template | MUST |
| CE6.3 | Compaction is tuned for recall first (nothing important lost), then trimmed | Recall eval passes | Eval | SHOULD |
| CE6.4 | Approvals and money facts are never compacted away; they are re-read from the API | Approval re-read after compaction | Test | MUST |

## CE7 - Structured notes and memory

**Rule:** agents write notes outside the context window and read them back later, so long work keeps its thread.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| CE7.1 | `Agents write and read structured notes as Knowledge items of kind note, scoped to the Task or Goal` | Next run reads the note | API | MUST |
| CE7.2 | Each Goal loop turn reads the last turn’s notes before planning | Trace shows the read | Trace | MUST |
| CE7.3 | Lessons learned become Knowledge items (kind `lesson`) at the right scope, with the owner’s yes for Space-wide ones | Lesson flow works | Test | SHOULD |
| CE7.4 | Playbook template lessons are shared across Openapp only after removing business-specific and private data | Scrub step in pipeline | Code review | MUST |
| CE7.5 | Notes have an owner, a date and an expiry; stale notes are flagged | Fields + stale flag | Schema | SHOULD |

## CE8 - Sub-agents and long-horizon work

**Rule:** focused sub-agents work with clean context and return a short summary to the lead; pick compaction, notes or sub-agents by task type.

| ID | Check | Pass when | Evidence | Rule |
| --- | --- | --- | --- | --- |
| CE8.1 | Sub-agents start with only their task, constraints and recipe items, not the lead’s history | Handoff payload size cap | Trace | MUST |
| CE8.2 | Sub-agents return a condensed result (under a set token cap) plus references to full Outputs | Return schema | Schema | MUST |
| CE8.3 | Each recipe names its long-run strategy: compaction (conversational), notes (milestones), sub-agents (parallel research) | Field on recipe | Recipe | SHOULD |
| CE8.4 | Parallel sub-agents never write the same item without a claim (see BG3) | Claim test | Test | MUST |
| CE8.5 | The lead agent checks sub-agent results against the success criteria before passing them on | Check step in orchestrator | Code review | MUST |
