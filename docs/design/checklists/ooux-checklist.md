# Openapp - OOUX checklist

Dec 18, 2026 · @Dinesh

## How to use

Run this checklist on the object model before any screen work, and again whenever the API or the agents change an entity. It checks structure (objects, relationships, actions, attributes); the Laws of UX checklist checks the screens built on top.

- **OOUX** (Object-Oriented UX) designs from the nouns users think in, not from pages or features. Motto: objects first, actions second.
- **ORCA** = Objects, Relationships, Calls to action (CTAs), Attributes. Four rounds, 15 steps, run again and again as the product learns.
- **When to run:** new entity or field in the domain model · a new flow · after the agent spike · before visual design.
- **Order:** OOUX audit first (is the model right?), then Laws of UX (are the screens right?).
- **Severity:** High = users can’t find, trust or act on an object; Medium = slows or confuses; Low = polish.
- **Ready to build** = no High and at most 3 Medium per round.
- **Check IDs:** O = objects, R = relationships, C = CTAs, A = attributes, P = representation. Each check has a test you can answer yes or no.

## ORCA: 4 rounds, 15 steps

Each round passes over the same four letters with more detail; later rounds often send you back to earlier ones, and that is expected.

| Round (goal) | Objects | Relationships | CTAs | Attributes | Output |
| --- | --- | --- | --- | --- | --- |
| 1 Discovery (smoke out complexity) | 1 Object discovery: noun foraging | 2 Relationship discovery | 3 CTA discovery | 4 Attribute discovery | Object map v0 |
| 2 Requirements (untangle complexity) | 5 Object requirements: object guide | 6 Relationship requirements: nested object matrix | 7 CTA requirements: CTA matrix, object-oriented user stories | 8 Attribute requirements | Object guide, NOM, CTA matrix |
| 3 Prioritization (for users and the business) | 9 Object prioritization: object roadmap | 10 Relationship prioritization | 11 CTA prioritization (incl. contra CTAs) | 12 Attribute prioritization | Ranked map, MVP scope |
| 4 Representation (sketch, design, prototype) | 13 Object representation: cards, list and detail views | 14 Relationship representation: contextual navigation | 15 CTA representation: buttons that match across views | (shown inside 13) | Wireframes, prototype |

**Openapp mapping:** rounds 1-2 = the domain model and API contract; round 3 = the build order; round 4 = the wireframes, checked against the model.

## Each step: inputs, process, outputs

Each step takes the previous step’s outputs as inputs. Openapp column = what that step means for us now.

| Step | Inputs | Process | Outputs | Openapp now |
| --- | --- | --- | --- | --- |
| 1 Object discovery | Brief, user interviews, goals, competitor products, agent outputs, wireframes | Noun foraging: highlight nouns, keep the recurring ones, drop views and outcome words, run the object test (own fields, 2+ instances, helps a goal) | Object list, one card per object | 15 draft objects (object map v0) |
| 2 Relationship discovery | Object list | For each pair ask: does B show inside A? Draw lines on the map | Object map v0 with nesting | Space > Goal > Playbook > Task > Output > Result, plus links |
| 3 CTA discovery | Object map, user stories | Per object, list what users and agents do to it (create, view, edit, approve, book, cancel) | Raw CTA list per object | Review and book, OK photos, pause agents... |
| 4 Attribute discovery | Object map, real examples (a real café, a real photo job) | Per object, list core content and metadata; mark unsure ones with ? | Raw attribute list per object | Task: title, status, price, due date, who does it |
| 5 Object requirements | Steps 1-4 outputs, stakeholder answers | Write the object guide: definition, synonyms to avoid, example, states, owner | Object guide | Glossary + states per object |
| 6 Relationship requirements | Object map, object guide | Fill the nested object matrix: cardinality, direction, who creates or breaks the link, junction objects | Nested object matrix (NOM) | e.g. Goal has 1-5 Playbooks; Job joins Task and Provider |
| 7 CTA requirements | Raw CTA list, roles, states | Fill the CTA matrix: why, who, where, state needed, agent alone or owner’s yes, complexity; write object-oriented user stories | CTA matrix + user stories | Which tasks an agent may run alone |
| 8 Attribute requirements | Raw attribute list | Specify each field: data type, required, allowed values, who sets it, who edits it | Attribute spec | Becomes the database schema and API fields |
| 9 Object prioritization | Object guide, business goals, user value | Rank objects: launch now, later, research | Object roadmap | Build order for the walking skeleton |
| 10 Relationship prioritization | NOM, revenue model | Rank nested objects per object for users and for revenue | Ranked NOM | What a Goal page shows first |
| 11 CTA prioritization | CTA matrix | Mark each CTA launch, later or research; add contra CTAs (cancel, undo, refund) | Ranked CTA matrix | Demo CTAs vs later |
| 12 Attribute prioritization | Attribute spec | Force-rank fields per object, must-have vs nice-to-have; trust fields high | Ranked attribute lists | What a Task card shows |
| 13 Object representation | Ranked attributes, object guide | Design each object’s card, list row and detail view once, with its unique fields | Object views in the components kit | One Task card used everywhere |
| 14 Relationship representation | Ranked NOM | Place nested objects on detail views as links (contextual navigation) | Navigation flow between objects | Task links to its Playbook, Job, Outputs |
| 15 CTA representation | Ranked CTA matrix, object views | Put each CTA on its object, same label and place in every view; state-gated | Buttons on views, clickable prototype | Review and book sits on the Task, everywhere |

## Object checks (O)

An object is a thing users name, recognise and come back to: it has its own content, more than one of it can exist, and it does a job for the user.

| ID | Check | Test (yes = pass) | Severity if failed |
| --- | --- | --- | --- |
| O1 | Objects come from users’ and the business’s words | Each object traces to a brief, interview, goal or agent output noun | High |
| O2 | Recurring nouns are objects | Nouns said 3+ times across sources are on the map, or noted as dropped with a reason | Medium |
| O3 | No outcome nouns as objects | Words like “growth”, “exposure”, “visibility” are goals or metrics, not objects | Medium |
| O4 | No views as objects | Feed, calendar, map, library, dashboard, inbox are views of an object, not objects | High |
| O5 | Verbs imply objects | Every action (“comment on”, “approve”, “book”) points at an object that exists (Comment, Approval, Booking) | High |
| O6 | Each object has structure, instances and purpose | It has its own fields, 2+ instances can exist, and it helps a user goal | High |
| O7 | One name per object, the user’s name | Same word in UI, API, database and agents; matches the glossary | High |
| O8 | Types, not lookalikes | Objects sharing most fields are one object with a type field (or a parent and children) | Medium |
| O9 | States are listed | Each object lists its states and who or what changes them | High |
| O10 | Object guide exists | One-line definition, synonyms to avoid, example instance, owner | Medium |

| ID | Check | Test (yes = pass) | Severity if failed |
| --- | --- | --- | --- |
| O11 | Lowest effective dose | Each object is needed: it can’t be merged into another (e.g. a special offer as a state of a menu item) or left to another app (e.g. reviews stay on Google) | Medium |
| O12 | Example instances exist | The object guide has 2+ real examples per object (a real café, a real photo job) | Medium |

**The four unintuitive objects to hunt for:**

- **Isolated:** an object with no links to its related objects. Fix: link both ways, nest related cards on the detail view.
- **Broken:** an object users can’t open, sort, filter, save or share. Fix: list every action users want on it before designing.
- **Masked:** different objects drawn the same. Fix: show each one’s unique top fields, a type label or a different shape.
- **Shapeshifter:** the same object drawn differently in different places. Fix: design its card, list row and detail view once, reuse everywhere.

## Relationship checks (R)

Relationships decide what nests inside what, and so decide the navigation: the content is the navigation.

| ID | Check | Test (yes = pass) | Severity if failed |
| --- | --- | --- | --- |
| R1 | Nested object matrix (NOM) is filled | A grid of every object against every other: each cell says whether B shows inside A, and why | High |
| R2 | Cardinality is written | Each pair says one-to-one, one-to-many or many-to-many, with min and max (“a Goal has 1-5 Playbooks”) | High |
| R3 | Both directions are decided | If B shows on A, the matrix also says whether A shows on B | Medium |
| R4 | No dead ends | Every object’s detail view links to at least one related object | High |
| R5 | Mechanics are clear | Each relationship says who creates, breaks and edits it: user, agent or system | High |
| R6 | Junction objects are named | A many-to-many that carries its own data (date, price, status) is an object, not a line | High |
| R7 | Tree vs web is a choice | Strict parent-child (tree) only where users think that way; elsewhere cross-links | Medium |
| R8 | Contextual navigation beats menus | Users reach related objects from the object itself, not only from the top menu | Medium |
| R9 | Relationship priority is set | Each object ranks its nested objects for users and for revenue | Medium |
| R10 | Unresolved links are flagged | Open questions stay on the map with a ? and an owner, not dropped | Low |

| ID | Check | Test (yes = pass) | Severity if failed |
| --- | --- | --- | --- |
| R11 | Delete rules are set | For each parent, what happens to its children when it’s deleted: delete, move, keep, or ask the user | High |
| R12 | Default sort and filters per nest | Each nested list has its default order and filters (e.g. a Goal’s Playbooks sorted by priority) | Medium |
| R13 | Dependencies are named | Which objects can’t exist without their host (a Task needs a Playbook) | High |

## CTA checks (C)

A CTA is the door into an interaction flow. List them per object, before designing any flow.

| ID | Check | Test (yes = pass) | Severity if failed |
| --- | --- | --- | --- |
| C1 | CTA matrix is filled per object | Rows = object + CTA; columns: why, who (role), where, state needed, complexity, priority, questions | High |
| C2 | Every CTA names its object | “Approve” becomes “Approve Task”; no floating verbs | High |
| C3 | Full lifecycle is covered | Create, view, edit, delete or archive, plus share, save, sort, filter where users need them | High |
| C4 | Roles and permissions are set | Who can do it: owner, team role, provider, agent, Openapp ops | High |
| C5 | States gate CTAs | The matrix says in which states each CTA shows (no “Pay” on a Done task) | High |
| C6 | Agent vs human is explicit | Each CTA says whether an agent may do it alone, or needs the owner’s yes (money, posting, rights) | High |
| C7 | Contra CTAs are listed | The way back: cancel, undo, refund, pause, unsubscribe, delete account | High |
| C8 | Object-oriented user stories | “As a \[role\], I want to \[CTA\] a \[object\] so that...” for each priority CTA | Medium |
| C9 | Priority balances user and business | Each CTA marked launch, later or research, with the user and business reason | Medium |
| C10 | Same CTA, same object, same name | One verb per action across all views and the API | Medium |

## Attribute checks (A)

Attributes are what an object holds: core content (what users read or see) and metadata (what users sort, filter or decide on).

| ID | Check | Test (yes = pass) | Severity if failed |
| --- | --- | --- | --- |
| A1 | Core content and metadata are split | Each attribute is tagged content or metadata | Medium |
| A2 | Attributes aren’t hidden relationships | A field holding another object’s name or ID is a relationship, not an attribute | High |
| A3 | Common attributes considered | Name, description, image, type, status, owner, created and updated dates, price, location, rating, count, tags, source, visibility, due date | Medium |
| A4 | Each attribute is specified | Data type, required or optional, allowed values, who sets it (user, agent, system), editable by whom | High |
| A5 | Sort and filter come from metadata | The default sort and every filter exist as attributes | Medium |
| A6 | Attributes are force-ranked | One ordered list per object, must-have vs nice-to-have | Medium |
| A7 | Trust attributes rank high | Price all in, source, who did it, date, and measured vs estimated show where decisions happen | High |
| A8 | Unique attributes identify the type | Each object has 1-2 attributes no other object has, used on its card | Medium |
| A9 | Unknowns are kept | Uncertain fields stay with a ? until answered | Low |

| ID | Check | Test (yes = pass) | Severity if failed |
| --- | --- | --- | --- |
| A10 | Required vs conditional is marked | Each field is required, optional, or shown only for some types (e.g. shoot date only on photo jobs) | High |
| A11 | Every metadata lists its options | Each metadata field has its full list of allowed values; these become enums | High |
| A12 | States, statuses, stages and types are separate | State = set by actions; status = a timed label; stage = a step in a sequence; type = a kind of object | Medium |
| A13 | Visibility by role is set | Fields some roles must not see are marked (e.g. provider payout only to the provider and ops) | High |

## Representation checks (P)

These checks run on wireframes: each screen is a view of objects, so the model must show through.

| ID | Check | Test (yes = pass) | Severity if failed |
| --- | --- | --- | --- |
| P1 | Every object has three designed views | Card, list row and detail view exist in the components kit | High |
| P2 | One look per object (no shapeshifters) | The same object uses the same card and labels on every screen | High |
| P3 | Different objects look different (no masks) | Cards of different objects differ by shape, type label or unique fields | High |
| P4 | Users can name what they see | The object’s name shows on its card and detail page | Medium |
| P5 | Nested objects show in priority order | Detail views list related objects in the NOM’s rank, with links | Medium |
| P6 | CTAs sit on their object | Buttons live on the object they act on, and match across card, list and detail | High |
| P7 | Attribute order follows the ranking | Top-ranked attributes are the most visible; ranking is priority, not position on the page | Medium |
| P8 | States are visible | Each object’s status shows the same way everywhere | High |
| P9 | No page-only things | Each screen section maps to an object, a list of objects or a CTA; anything else is questioned | Medium |
| P10 | Screens trace to the model | Every field on screen exists in the domain model, and every must-have field is on some screen | High |

| ID | Check | Test (yes = pass) | Severity if failed |
| --- | --- | --- | --- |
| P11 | List, card and detail nest | Fields on the list row also show on the card, and card fields also show on the detail view | Medium |
| P12 | Priorities tested with users | The attribute ranking was checked with real users, not only guessed | Medium |

## API checks (X)

The object map is the first draft of the API: objects become models, attributes become properties, relationships become references, CTAs become operations, and metadata options become enums.

| ID | Check | Test (yes = pass) | Severity if failed |
| --- | --- | --- | --- |
| X1 | One model per object | Every object in the guide has a model in the API, with the same name | High |
| X2 | Attributes match properties | Every attribute has a property with type and required flag; no extra unexplained fields | High |
| X3 | Relationships are references | Links between objects use references (IDs), not copied data, unless the copy is deliberate | High |
| X4 | Each CTA has an operation | The CTA matrix lists the operation name and type (create, read, update, delete, action) | High |
| X5 | Enums come from metadata | Status, type and other option fields are enums matching A11 | Medium |
| X6 | Outside data is marked | Fields filled from other APIs (Google, Stripe, the till) are flagged with their source | Medium |

## Audit template and findings log

Log one row per failed or partial check. Fixes change the domain model first, then the API, then the wireframes.

| ID | Round | Object | Check | Problem | Fix | Severity | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OX-01 | 1 | Review | O1, O5 | Sam’s review and a reply task show on screens, but Review isn’t an object | Add Review from the Google Account; the reply is an Output | High | Open |
| OX-02 | 1 | Provider | Isolated, A7 | Owner can’t see who the photographer is before paying £132 | Provider card and detail from Task and Pay | High | Open |
| OX-03 | 1 | Payment method | Masked, O8 | Card ••42 listed in Accounts with Google, Instagram, till | Separate Payment method in Settings, Money | High | Open |
| OX-04 | 1 | Task | Shapeshifter, P2 | Brunch photo shoot card differs on Today, Goal, Tasks, Map, Report | One Task card everywhere | High | Open |
| OX-05 | 1 | Payment, Payout | O8, X1 | Provider earnings and payouts have no object | Split Payment and Payout | High | Open |
| OX-06 | 1 | Approval | O7 | Never named on screens; several labels | Keep Approval; one screen label | High | Open |
| OX-07 | 1 | Finding, Memory note, Profile | O8 | Three places hold business facts | Clear split: Space fields, Memory note, Finding | Medium | Open |
| OX-08 | 1 | Sub-task | O6 | No screen shows one | v1: checklist field on Task | Medium | Open |
| OX-09 | 1 | Output, Asset | R5 | Output-to-Asset move undefined | Approved Output saves files as Assets | Medium | Open |
| OX-10 | 1 | Agent | Broken | Agents can’t be opened | Agent detail: role, runs, pause | Medium | Open |
| OX-11 | 1 | Goal, Playbook, Task | R11 | No delete rules | Use the nested object matrix rules | Medium | Open |
| OX-12 | 1 | Member | O1 | Roles decided, no object | Add Member, fixed v1 roles | Medium | Open |
| OX-13 | 1 | Credit entry | A7 | No list of what used credits | Credit entry per run or top-up | Medium | Open |
| OX-14 | 1 | Plan | O7 | Plan has 3 meanings | Plan = credit plan only | Low | Open |
| OX-15 | 1 | Report | O4 | View or object unclear | View for v1 | Low | Open |

Round 1 score after the independent re-check: 30 findings, 12 High, 15 Medium, 3 Low. All 30 accepted on 18 Dec 2026 and applied in domain model v0.2 (Account renamed Connection); round 2 re-check running. The reviewer corrected the evidence on OX-02, 05, 07, 08, 12 and 15 (see the canvas). Canvas: [Openapp - Domain model](https://claude.ai/artifact/PRknwUeLQuWzjwh9JrhD8G).

| ID | Round | Object | Check | Problem | Fix | Severity | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| OX-16 | 1 | User | O1, masked | No owner for Spaces, plan, credits; Account means login and tool | Add User; rename tool object Connection | High | Open |
| OX-17 | 1 | Plan | O1, C7 | Plan has states but is no object; Cancel plan on Space | Plan under User; Credit entries on User | High | Open |
| OX-18 | 1 | Task, Approval | R2 | One task collects several yeses | Task has 0-many Approvals with a kind | High | Open |
| OX-19 | 1 | Task, Job | R2 | Jobs are declined, taken, released, re-offered | Task has 0-many Jobs; add states and CTAs | High | Open |
| OX-20 | 1 | Payment | R2 | Top-ups, plan fees, late-cancel fees; no Declined | Payment kind and Declined state | High | Open |
| OX-21 | 1 | Asset | R5, A13 | Many sources, used by Playbooks, can be hidden | Space owns Assets; Used by; Hidden | High | Open |
| OX-22 | 1 | Playbook template | Masked | Catalogue and running playbooks look the same | Add Playbook template | Medium | Open |
| OX-23 | 1 | Budget | Shapeshifter | Shown 3 ways | One Space field, edited in Settings | Medium | Open |
| OX-24 | 1 | Memory note / Fact | States | No states listed | Suggested, Saved, Confirmed, Forgotten | Medium | Open |
| OX-25 | 1 | Finding | Isolated | Market shown 4 ways, no link to goal | Link to Goal or Playbook idea; one card; Undo | Medium | Open |
| OX-26 | 1 | Agent run, Agent | O1, states | Activity and credits have no object | Add Agent run; Agent states; Resume | Medium | Open |
| OX-27 | 1 | Task | States | No Booked, Skipped, Cancelled, Blocked | Add states and Skip, Change time, Rebook | Medium | Open |
| OX-28 | 1 | Dependency | R13 | Playbooks wait for Tasks; no cancel rule | Dependency relation; ask the owner | Medium | Open |
| OX-29 | 1 | Request | Masked | Agent requests look like Tasks | Add Request with its own card | Medium | Open |
| OX-30 | 1 | Payout method, Invoice | O1 | Bank and invoices not modelled | Add both; rating is a Provider field | Low | Open |

**Scorecard per round:** objects checked, High count, Medium count, ready yes or no.

**Independent check:** after each round, a fresh reviewer with no build context re-runs the checks.

## Openapp object map v0

Draft objects from the wireframes, to audit in round 1. Every row is open to change once the agent spike runs.

| Object | One-line definition | Nests | States |
| --- | --- | --- | --- |
| Space | One business, app or person being grown | Goals, Accounts, Assets, Memory, Findings | Active, Paused, Deleted |
| Goal | A measurable result the owner wants by a date | Playbooks, Results | Idea, Planned, Running, Paused, Done |
| Playbook | A proven plan of tasks toward a goal | Tasks | Idea, Planned, Running, Paused, Done |
| Task | One piece of work, done by an agent, a tool or a provider | Sub-tasks, Approval, Job, Outputs | Planned, Waiting for you, Running, Paused, Done |
| Output | What a task produced (photos, post, reply) | Assets | Draft, Approved, Rejected |
| Result | A measured change tied to a goal | Source | Measured, Estimated |
| Approval | The owner’s yes or no on a task that posts, books or spends | - | Waiting for you, Approved, Declined |
| Job | A task offered to a real provider | Provider, Payment | Offered, Accepted, Delivered, Paid |
| Provider | A real person or business who does paid work | Jobs, Earnings | Active, Paused |
| Payment | Money for a job, charged after the owner’s OK | - | Pending, Charged, Refunded, Paid out |
| Account | A connected tool (Google, Instagram, card, till) | - | Connected, Needs attention, Not connected |
| Asset | A file or link the agents can use | - | Active, Archived |
| Finding | Something an agent learned (a market, a review trend) | - | New, Used, Dismissed |
| Agent | A named helper that does tasks | Agent runs | Running, Paused |
| Credit | Units agents spend on work | - | Plan, Top-up |

**Open questions:** is Memory its own object or a set of Findings? Is Sub-task an object, or a field of Task? Is Agent run its own object?

**Decided 18 Dec 2026: scoped knowledge.** Every object can hold its own knowledge. One Knowledge item object with a kind (fact, rule, tone of voice, preference, learned, person note, brief, lesson) and a scope (User, Space, Goal, Playbook, Task, Provider or Playbook template). A task inherits knowledge from everything above it; the nearest scope wins; overrides need the owner’s yes; person notes never reach providers. Each Agent run builds one context pack from a recipe and cites every item it used. New proposed objects: Knowledge item, Brand kit, Offer, Audience, Competitor, Request. See boards 6 and 7 on the [domain model canvas](https://claude.ai/artifact/PRknwUeLQuWzjwh9JrhD8G).

## Sources and changelog

The full ORCA course material is paid (OOUX Certification); this checklist uses the public sources below.

- [OOUX home](https://ooux.com/) and [What is OOUX](https://ooux.com/what-is-ooux)
- [Object-Oriented UX (2015 article)](https://ooux.com/resources/object-oriented-ux)
- [OOUX: A Foundation for Interaction Design (CTA inventory)](https://alistapart.com/article/ooux-a-foundation-for-interaction-design/)
- [How to sell UX research (ORCA rounds)](https://alistapart.com/article/how-to-sell-ux-research/)
- [OOUX podcast, ORCA series #1-15](https://creators.spotify.com/pod/profile/ooux)
- [Unintuitive objects (OddBird)](https://www.oddbird.net/2023/11/09/unintuitive-objects)

* [OOUX + API design (slides)](https://www.slideshare.net/slideshow/ooux-api-design-love-at-first-site/249877427)
* [An introduction to OOUX and how to do it (Prototypr)](https://prototypr.io/post/an-introduction-to-object-oriented-ux-and-how-to-do-it)
* [OOUX resource archive](https://ooux.com/resource-archive)

**Free OOUX assets behind an email sign-up (download yourself):** guide to the 15 most common attribute types, ORCA Object Card, one-page object map guide, ORCA templates for Miro, Figma, Whimsical, MURAL and Notion, Object Guide worksheets, Figma OOUX component library.

| Version | Date | Change |
| --- | --- | --- |
| 1.2 | 18 Dec 2026 | Step renamed Task; scoped knowledge decided (Knowledge item with kind and scope, context packs); round 1 audit logged (30 findings) |
| 1.1 | 18 Dec 2026 | Added inputs, process and outputs per step; 11 checks (O11-12, R11-13, A10-13, P11-12) and new API checks X1-X6, 66 checks in total; more sources |
| 1.0 | 18 Dec 2026 | First version: ORCA map, 49 checks (O, R, C, A, P), audit template, object map v0 |
