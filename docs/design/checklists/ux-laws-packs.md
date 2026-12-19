# Packs

The laws cover how people perceive and decide. These five packs cover what the laws don’t: usability basics, accessibility, AI agents, marketplace trust, and screen states and copy. Each item has an ID (A01, B01...) used in the findings log like a law ID.

## Pack A · Nielsen’s 10 usability heuristics

The standard heuristic set from [Nielsen Norman Group](https://www.nngroup.com/articles/ten-usability-heuristics/). Every screen is checked against all 10.

| ID | Heuristic | Check (pass when true) | Levels |
| --- | --- | --- | --- |
| A01 | Visibility of system status | Users always see what the system and agents are doing, with a status chip and a time (‘Working · 2 min’). | S, C |
| A02 | Match with the real world | Words, icons and order follow the owner’s world, not the system’s (covers, reviews, regulars). | S, C |
| A03 | User control and freedom | Every action has a clear exit: Back, Cancel, Undo, Pause; undo stays available as long as it’s possible. | F, S, C |
| A04 | Consistency and standards | One name and one look per thing across all screens; platform norms followed (links L03, L18). | S, C |
| A05 | Error prevention | Risky actions need a confirm with the consequence stated; impossible choices are disabled with a reason. | S, C |
| A06 | Recognition rather than recall | Options, recent items and context are visible; nothing must be remembered from another screen (links L13). | S, Se |
| A07 | Flexibility and efficiency | Shortcuts for frequent users: bulk approve, standing approvals, keyboard, saved filters. | S, C |
| A08 | Aesthetic and minimalist design | Each screen shows only what serves its decision (links L14, L28). | S |
| A09 | Help users recover from errors | Errors say what happened, what it means for money, and the fix, in plain words. | S, C |
| A10 | Help and documentation | Help is inline and searchable through Ask; no screen depends on docs (links L23). | S |

## Pack B · Accessibility (WCAG 2.2 AA essentials)

The items most likely to fail on Openapp screens, from [WCAG 2.2](https://www.w3.org/TR/WCAG22/). Wireframes check structure; contrast and focus are re-checked in the design system.

| ID | Item | Check (pass when true) | Levels |
| --- | --- | --- | --- |
| B01 | Text contrast | Body text 4.5:1, large text (24px+) and icons 3:1 against their background. | C |
| B02 | Not colour alone | Status, errors and selections also use text, icon or shape, never colour only. | C |
| B03 | Keyboard access | Every action works by keyboard in a logical order; no keyboard traps. | S, C |
| B04 | Visible focus | The focused element is clearly visible and not hidden behind sticky bars or panels. | C |
| B05 | Target size | Targets are at least 24 × 24 px (Openapp aims for 44 × 44 px, see L19). | C |
| B06 | Labels and names | Every input has a visible label; icon buttons have an accessible name. | C |
| B07 | Headings and structure | One H1 per screen; headings follow order; regions are marked (nav, main, aside). | S |
| B08 | Status messages | Live updates (agent progress, saved, errors) are announced to screen readers. | C |
| B09 | Motion | No flashing; motion respects ‘reduce motion’ settings. | C |
| B10 | No re-entry | Info already given (address, business details) is never asked again in the same process. | F |
| B11 | Accessible sign-in | Sign-in needs no memory or puzzle tests; passkeys, Google sign-in and copy-paste are allowed. | S |
| B12 | Zoom and reflow | Content works at 200% zoom and at 320px wide without sideways scrolling. | S |

## Pack C · AI agent UX

Openapp’s agents act for the owner, so trust depends on control, clarity and undo. Built from the vault’s agentic UX research (notes 62 and 67) and Microsoft’s [Guidelines for Human-AI Interaction](https://www.microsoft.com/en-us/research/project/guidelines-for-human-ai-interaction/).

| ID | Item | Check (pass when true) | Levels |
| --- | --- | --- | --- |
| C01 | Say what agents can do | Each agent shows what it can and can’t do, and its current autonomy level. | S, C |
| C02 | Named, visible team | Each agent has a name, icon and status chip: Working, Waiting for you, Done, Stuck. | C |
| C03 | Why this | Every suggestion has a ‘because’ line (up to 6 words) and a ‘How we know’ link with sources and dates. | C |
| C04 | Show work in progress | Agent work shows verb + count + place (‘Reading 212 reviews, Wembley’), never a bare spinner. | C |
| C05 | Confidence and labels | Results and estimates are labelled Reported, Attributed or Modelled; uncertain claims say so. | C |
| C06 | Human yes for money, rights, posting | Paying, releasing money, granting rights and posting always need an explicit yes in one fixed approval sheet. | F, C |
| C07 | Autonomy is earned | Start at ‘act with approval’; offer a capped, revocable standing approval only after repeated yeses. | F, S |
| C08 | Easy to correct | Every agent output can be edited, swapped or rejected in one step, and the agent learns from it (Memory). | C |
| C09 | Undo and history | Every agent action is in the activity log, with Undo where still possible. | S, C |
| C10 | Respect the user’s time | Ideas are batched into a digest; agents interrupt only for money, safety or blockers. | F |
| C11 | Memory is visible and editable | Users can see, edit and forget what agents remember, with source and date. | S |
| C12 | Graceful failure | When an agent fails, it says what happened, what it means, and offers a fix or a human route. | S, C |

## Pack D · Marketplace trust and money

Openapp connects owners with real people and businesses and holds money between them. These checks come from the vault’s trust and money research (notes 65 and 67) and apply to both sides.

| ID | Item | Check (pass when true) | Levels |
| --- | --- | --- | --- |
| D01 | All-in price first | The full price, Openapp’s fee included, shows from the first time a paid step appears. | S, C |
| D02 | Answer the worry where it appears | One trust line under every pay button (up to 6 words): ‘Paid only when it’s done’. | C |
| D03 | Every pound has a state and a date | Money shows its state (Held, Live, In review, On its way, In your bank) and a date. | S, C |
| D04 | Real people, verified | Providers show verification, rating, job count and distance; nothing invented. | C |
| D05 | Real activity only | Counts and social proof come from real data; thin areas are stated honestly. | S |
| D06 | Clear fees both sides | Owners see price + fee; providers see price − fee and when they’re paid. The two must add up. | S |
| D07 | Protection stated | What happens if a provider doesn’t deliver (refund, swap) is shown before paying. | S |
| D08 | Two-sided fairness | Briefs, deadlines and rules are shown the same to both sides; changes need both sides’ agreement. | F |
| D09 | ID only when needed | Identity checks are asked only when money is about to move, never at sign-up. | F |
| D10 | Ads are labelled | Any paid post or creator content is marked as an ad, and this shows in previews. | C |

## Pack E · States, devices and copy

Every screen is checked in each state and on mobile first. Copy rules come from the vault’s voice guide (note 67).

### States

| ID | State | Check (pass when true) |
| --- | --- | --- |
| E01 | Empty | Says why it’s empty and gives one first action. |
| E02 | Loading | Skeleton or live progress within 400 ms; no blank screen. |
| E03 | Partial | Shows what’s ready and what’s still coming. |
| E04 | Success | Confirms the result and gives the next move. |
| E05 | Error | Says what happened, what it means for money, and the fix. |
| E06 | Offline or slow | Keeps the user’s input; says when it will retry. |
| E07 | No permission | Says who can do it and how to ask. |

### Devices

| ID | Device | Check (pass when true) |
| --- | --- | --- |
| E08 | Mobile first (390 × 844) | Today, Approvals, Pay, Output review and the provider app work fully on a phone. |
| E09 | Thumb reach | Main actions sit in the bottom half on mobile. |
| E10 | Desktop (1440) | Uses the width for context (side panel), not for longer lines. |

### Copy

| ID | Rule | Check (pass when true) |
| --- | --- | --- |
| E11 | Headlines | Up to 7 words; optional sub-line up to 10 words. |
| E12 | Lead with the number or verb | ‘£2,800 held’, not a sentence about it. |
| E13 | Buttons | 1-3 words, verb first (‘Approve’, ‘Pay £132’). |
| E14 | Because lines | Up to 6 words, no agent name. |
| E15 | Explanations | Sit behind ‘Why?’, ‘How we know’ or ‘Details’, not on the screen. |
| E16 | One trust line per screen | Up to 6 words. |
| E17 | Edge cases | What happened (up to 6 words) + what it means for money + what to do. |
| E18 | No meta text | No text that explains the page itself or the design; only words a visitor needs. |

### Consistency across screens

| ID | Rule | Check (pass when true) |
| --- | --- | --- |
| E19 | Facts, numbers and promises match | Every fact, number, price, time promise, step count, name and claim is the same on every screen of the flow and matches its source (what agents found, what was promised, what is charged). A mismatch is Medium; in money, trust or an agent claim it is High. |
