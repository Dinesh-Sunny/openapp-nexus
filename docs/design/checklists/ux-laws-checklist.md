# Openapp - Laws of UX checklist

Dec 18, 2026 · @Dinesh

## How to use this checklist

Every Openapp wireframe (V1, 44 boards) is checked against the 30 Laws of UX and five packs (usability, accessibility, AI agents, marketplace trust, states and copy) before any V2 screen is built. Nothing is redesigned until its audit is done and reviewed.

**Four levels.** Each law is checked at the level where it shows up:

| Level | What it covers | Example |
| --- | --- | --- |
| Flow | A run of screens to one outcome | Front door to Sign up |
| Screen | One board | 4.1 Today - active |
| Section | A block inside a screen | Needs your yes |
| Component | A shared piece used on many screens | Approval card, Goal card, Left nav |

**Result values.** Pass · Partial · Fail · N/A. Only Partial and Fail need a finding.

**Severity.** High = blocks or confuses the main task. Medium = slows it down or adds doubt. Low = polish.

**The loop for each flow**

1. Audit: fill one finding row per Partial or Fail (template below).
2. Score each screen with the scorecard.
3. Review: Dinesh approves, cuts or changes the fixes.
4. Build V2 boards from the approved fixes only, on the V2 page beside V1.
5. Re-check the V2 boards against the same laws and mark the flow Done.

**Order.** Shared components first, because one fix carries to every screen. Then flows by value: Onboarding, Today, Goals and playbooks, Steps and results, What we know, Account, Provider app, Marketing site.

**What to check, and where.** Checking every law on every board would mean about 1,300 checks, so the work is tiered:

| Tier | What | Checked on |
| --- | --- | --- |
| Core laws (12) | L01, L03, L07, L09, L10, L12, L14, L17, L18, L19, L20, L24 | Every screen |
| Level laws (18) | All other laws, at the levels in their row | Only at those levels: flow, section or component |
| Flow laws | L13, L16, L21, L23, L25, L26, L27, L30 | The flow scorecard, once per flow |
| Packs A-E | Usability, accessibility, AI agents, trust, states and copy | Every screen; Pack B in full once the design system exists |

**States and devices.** Every screen is checked in each state it can show (empty, loading, partial, success, error) and on mobile first for Today, Approvals, Pay, Output review and the provider app.

**Who it’s for.** Every finding names the persona affected: owner, creator, provider or agency.

**Who checks.** Claude runs the first pass. A fresh reviewer with no context from the build re-checks each round. Each flow ends with a 5-person test with real owners before its V2 screens become real designs.

**Where the detail lives.** Law cards: Law cards · Packs: Packs · Coverage map: Coverage map

## The 30 laws

All 30 principles listed on [Laws of UX](https://lawsofux.com/), grouped into five families. Each row has the rule in plain words, the questions to ask, and the levels where it is checked (F flow, S screen, Se section, C component). Core laws: L01, L03, L07, L09, L10, L12, L14, L17, L18, L19, L20, L24. Full detail for each law (takeaways, pass thresholds, decision rules, do and don’t, tests) is in the Law cards tab.

### Seeing and grouping

| ID | Law | Rule | Check questions | Levels |
| --- | --- | --- | --- | --- |
| L01 | Law of Proximity | Things placed close together read as one group. | Are related items closer to each other than to unrelated ones? Is spacing between groups clearly bigger than inside them? | Se, C |
| L02 | Law of Common Region | Things inside one boundary read as one group. | Does each group sit in one card, panel or band? Does any boundary hold unrelated things? | Se, C |
| L03 | Law of Similarity | Things that look alike read as alike. | Do same-kind items share one look (chips, buttons, cards)? Does anything look alike but behave differently? | S, C |
| L04 | Law of Uniform Connectedness | Things joined by a line or shared frame read as more related. | Are steps, dependencies and parent-child links shown with lines or nesting? Are unrelated items ever visually joined? | Se, C |
| L05 | Law of Prägnanz | People read a busy or unclear picture in its simplest form. | Can the screen’s structure be read in one glance? Can any shape, icon or layout be simplified? | S, C |
| L06 | Aesthetic-Usability Effect | Good-looking designs feel easier to use. | Is the screen calm, aligned and consistent? Is polish hiding a real usability problem? | S |
| L07 | Von Restorff Effect | The one item that differs is the one remembered. | Is there exactly one standout per screen (the main action)? Are too many things competing to stand out? | S, Se |
| L08 | Selective Attention | People only notice what serves their current goal. | Is the user’s goal for this screen obvious from the top? Is anything important placed where users won’t look (banner blindness)? | S, Se |

### Choosing and remembering

| ID | Law | Rule | Check questions | Levels |
| --- | --- | --- | --- | --- |
| L09 | Hick’s Law | Decisions slow down as choices grow in number and complexity. | How many choices at each decision point? Is there a recommended default? Can choices be staged or hidden until needed? | S, Se |
| L10 | Choice Overload | Too many options overwhelm and stall people. | Are lists of goals, ideas or playbooks capped with a clear ‘more’ path? Are options comparable side by side? | S, Se |
| L11 | Miller’s Law | Working memory holds about 7 (±2) items. | Is information chunked into small groups? Does any list or nav exceed about 7 items without grouping? | S, Se, C |
| L12 | Chunking | Information grouped into meaningful pieces is easier to take in. | Are long blocks split into labelled groups? Are numbers, steps and fields chunked? | Se, C |
| L13 | Working Memory | People hold a little information briefly while doing a task. | Does the user have to remember anything from a previous screen? Is the needed context shown where the decision is made? | F, S |
| L14 | Cognitive Load | Every bit of mental effort the interface asks for adds up. | What can be removed, defaulted or done by agents? Is there extra text, jargon or visual noise? | F, S, Se |
| L15 | Serial Position Effect | The first and last items in a list are remembered best. | Are the most important items first and last (nav, lists, steps)? Is key info buried in the middle? | S, Se, C |
| L16 | Cognitive Bias | Systematic thinking shortcuts shape how people judge and decide. | Does any framing push users unfairly (anchoring, defaults, scarcity)? Are biases used honestly, never as dark patterns? | F, S |
| L17 | Mental Model | People act on their own picture of how a system works. | Do our words (Goal, Playbook, Step, Space) match how owners think? Does the structure match what users expect from similar tools? | F, S |
| L18 | Jakob’s Law | People expect your product to work like the ones they already use. | Do nav, search, settings, checkout and approvals follow familiar patterns? Is anything novel without a good reason? | F, S, C |

### Effort and speed

| ID | Law | Rule | Check questions | Levels |
| --- | --- | --- | --- | --- |
| L19 | Fitts’s Law | Small or far-away targets take longer to hit. | Are main buttons big enough (44px+) and near where the eye and hand already are? Are risky actions kept away from common ones? | Se, C |
| L20 | Doherty Threshold | People stay engaged when the system responds within about 400ms. | Does every action show a response in under 400ms (optimistic state, skeleton, progress)? Are long agent jobs shown as live progress? | F, S, C |
| L21 | Tesler’s Law | Every system keeps some complexity that can’t be removed, only moved. | Who carries the complexity: user or Openapp? Is unavoidable complexity handled by agents and defaults? | F, S |
| L22 | Postel’s Law | Be liberal in what you accept, conservative in what you send. | Does input accept any format (link, file, voice, text, typo)? Is output clear, predictable and consistent? | F, C |
| L23 | Paradox of the Active User | People skip instructions and start using things at once. | Can the screen be used with zero reading of help? Is help inline and at the moment of need? | F, S |

### Motivation and feeling

| ID | Law | Rule | Check questions | Levels |
| --- | --- | --- | --- | --- |
| L24 | Goal-Gradient Effect | Effort rises as people get closer to a goal. | Is progress visible (steps done, target bar)? Does the user start with some progress already made? | F, S, C |
| L25 | Zeigarnik Effect | Unfinished tasks stick in the mind more than finished ones. | Are open items shown so users come back (needs your yes, steps left)? Are they shown without nagging? | F, S |
| L26 | Peak-End Rule | Experiences are judged by their best moment and their ending. | What is the peak moment of this flow? Does it end on a clear, good close (result, thank-you, next move)? | F |
| L27 | Flow | Deep, enjoyable focus happens when challenge matches skill and nothing interrupts. | Can the user finish the task without leaving the flow? Are interruptions (modals, alerts) only when truly needed? | F, S |

### Product and system

| ID | Law | Rule | Check questions | Levels |
| --- | --- | --- | --- | --- |
| L28 | Occam’s Razor | Among equal options, the simplest one with the fewest assumptions wins. | Can this screen, section or step be removed or merged? Is there a simpler way to get the same result? | F, S, Se |
| L29 | Pareto Principle | About 80% of the effect comes from 20% of the causes. | Which 20% of features do most users need? Are those front and centre, the rest one level down? | F, S |
| L30 | Parkinson’s Law | Work expands to fill the time given. | Are tasks time-boxed with clear finish lines (about 10 seconds, 2 minutes)? Can agents do it faster than the user expects? | F, S |

Source: [lawsofux.com](https://lawsofux.com/), read Dec 18, 2026.

## Audit template

One row per Partial or Fail. Every finding names the law, what we see now, and the fix, so V2 screens are built only from approved rows.

### Fields

| Field | What to write | Example |
| --- | --- | --- |
| ID | F-### in order found | F-014 |
| Round | Audit round number | 2 |
| Flow | Row on the canvas | 3 · Onboarding |
| Screen | Board number and name | 3.1 Pick your goal |
| Level | Flow, Screen, Section or Component | Section |
| Element | The exact part checked | Goal cards grid |
| State | Default, Empty, Loading, Partial, Success, Error | Default |
| Device | Mobile, Desktop, Both | Mobile |
| Persona | Owner, Creator, Provider, Agency, All | Owner |
| Source | Law ID or pack item ID, with name | L09 Hick’s Law |
| Check | The exact check from the law card or pack that failed | Each decision offers 3 options or fewer, one recommended |
| Result | Pass, Partial, Fail, N/A | Partial |
| Evidence | What the V1 board shows now | 6 goal cards plus ‘write your own’, none pre-selected |
| Problem | Why it hurts the user | Owner compares 7 options before seeing any value |
| Fix | The proposed change, one line | Show 3 picks, top one pre-selected; ‘3 more’ link |
| Rule | Design rule the fix follows | R2 |
| Severity | High, Medium, Low | Medium |
| Effort | S, M, L | S |
| Affects | Other screens or components that share it | 5.0 Goals ideas inbox |
| Decision | Approve, Change, Cut, Later (set in review) | Approve |
| Status | Not started, In review, Approved, Built in V2, Verified | In review |
| V2 board | Board the fix lands on | 3.1 Pick your goal - V2 |

### Findings log

**Round 2 · Onboarding pilot** (1.0, 1.1, 3.0, 3.1, 3.2, 3.3) · persona Owner · 18 Dec 2026 · first pass by Claude, second pass by an independent reviewer. 31 findings: 9 High, 17 Medium, 5 Low. All 31 approved by Dinesh on 18 Dec 2026 and built in V2 on the canvas (rows ‘3 · Onboarding - V2 desktop’ and ‘V2 mobile’, plus 1.0 and 1.1 V2 beside V1). F-021 (counter floor) is a data rule, not a screen change. F-026 is met by 4.0 Today’s welcome and will be re-checked in Round 3. V2 re-check pending.

| ID | Screen | Element | Source | Problem | Fix | Rule | State · Device | Severity | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| F-001 | 3.2 Your playbooks | ‘Why this?’ on P1 | C03, A04 | Says listing has no photos and old hours; 3.0 Reading found 12 photos and current hours. The first recommendation contradicts the agents’ own evidence. | Write ‘Why this?’ from facts shown in 3.0 and link to that row (‘12 photos, none of mornings’). | R5, R24 | Default · Both | High |  |
| F-002 | 3.2 Your playbooks | ‘Free’ badge on P1 | D01, L16 | A paid photographer step sits inside the ‘Free’ playbook. | Badge ‘Free to start · £132 optional step’; all-in price on paid steps. | R27, R21 | Default · Both | High |  |
| F-003 | 3.2 Your playbooks | Steps ‘We update / We post / We reply’ | C06, A03 | Public actions read as automatic; nothing says the owner approves each one. | Tag public and paid steps ‘You approve’; one trust line: ‘Nothing posts or spends without your yes.’ | R25 | Default · Both | High |  |
| F-004 | 3.1 Pick your goal | 6 goal cards, own goal, ‘pick up to 3’ | L09, L10 | Heavy first decision; multi-select isn’t used later (3.2 shows one goal). | 3 goals, top one pre-selected, ‘See 3 more’; single select. | R2 | Default · Both | High |  |
| F-005 | 3.1 Pick your goal | Goal cards as selection | B03, B06 | Cards aren’t real controls: no keyboard, no screen-reader state. | Build as a radio group with the whole card as the label. | R15 | Default · Both | High |  |
| F-006 | Whole flow | No 390px boards | E08, B12 | Owners arrive on phones; layout, aside and CTAs are unchecked on mobile. | Mobile frames for all 6; context aside becomes a ‘What we found’ disclosure; sticky bottom main button. | R14 | Default · Mobile | High |  |
| F-007 | 1.0 → 3.0 | Time promise | L30, A01 | Front door promises ‘about 10 seconds’; Reading shows ‘About 20 seconds left’ after rows are done. | Measure the real time; one honest figure everywhere, shown as live progress. | R19 | Loading · Both | High |  |
| F-008 | 3.0 Reading | ‘Checked your Instagram’ | C01, C11 | Agents read an account the owner never gave; feels like surveillance and may be the wrong account. | ‘Found @handle · Is this you?’ with Confirm or Skip; read only confirmed accounts. | R10 | Default · Both | High |  |
| F-009 | 3.3 Sign up | Email route | Coverage A05, A07 | No Enter code, Code expired, Existing account or Sign in screens; the email path can’t be finished. | Add those 4 boards. | R15 | Default · Both | High |  |
| F-010 | 3.0-3.3 | Step label | L24, A01 | ‘Step 1 of 3’ to ‘3 of 3’ then ‘Last step’: 4 steps shown as 3; Reading isn’t a user step. | User steps only: Goal 1/3, Playbooks 2/3, Save 3/3; Reading shown as progress. | R7 | Default · Both | Medium |  |
| F-011 | 3.0 Reading | ‘Looks right. Pick my goals’ | A01, E13 | Enabled while 2 agents still work, with no word on what happens; 5-word label. | ‘Pick goals’ plus ‘We’ll finish in the background.’ | R9 | Partial · Both | Medium |  |
| F-012 | 3.2 Your playbooks | ‘28 more playbooks’ | A04, L16 | 3 + 28 doesn’t match the 31 found; reads as a teaser gate. | Accurate count per goal, or ‘Save to see your other goals’. | R21 | Default · Both | Medium |  |
| F-013 | 3.2 Your playbooks | Save without choosing | A03, C06 | Unclear if saving commits to all 3, including paid ones. | ‘You choose what starts after saving. Nothing paid starts without your yes.’ | R25 | Default · Both | Medium |  |
| F-014 | 3.1 Pick your goal | Claims on cards | C03, C05 | ‘40% quieter’, ‘2x map clicks’ have no source; ‘You said brunch starts in January’ is false. | Source tag per claim (‘From Google popular times’); remove ‘You said’ unless said. | R29 | Default · Both | Medium |  |
| F-015 | 3.1 Pick your goal | ‘Most picked by cafés like yours’ | L16, D05 | Social proof with no real count at beta scale. | ‘Recommended for you’ with a Why link; real count only when meaningful. | R21 | Default · Both | Medium |  |
| F-016 | 3.1 Pick your goal | Competing asks | L14, L07 | Add own goal, target, Add menu, Connect Instagram, See everything, Show playbooks around one decision. | Keep goal choice + ‘Show playbooks’; target as default with Edit; setup asks move after sign-up. | R1 | Default · Both | Medium |  |
| F-017 | 1.0 Front door | Header | L07, L09 | Header ‘Start free’ (filled) competes with the hero button; 3 dropdowns add choices. | Header ‘Start free’ as outline, scrolls to the input. | R1 | Default · Desktop | Medium |  |
| F-018 | 1.0 Front door | Page length and supply-side content | L14, L17 | 9 sections incl. creator earnings, ChatGPT/Claude, integrations, before an owner acts. | Move earn/creator content to its own page; keep hero, how it works, proof, trust, pricing, CTA. | R3 | Default · Both | Medium |  |
| F-019 | 1.0 Front door | Demo widgets | L03, A04 | Demo buttons (‘Run this playbook’, ‘Approve in Openapp’) look real and do nothing. | Show demos as muted previews inside a device frame. | R16 | Default · Both | Medium |  |
| F-020 | 1.0 Front door | Pricing hint | D01, L14 | ‘50 credits’ has no unit; owners can’t estimate cost. | One line: ‘50 credits ≈ \[N\] listing updates’; one example all-in price. | R27 | Default · Both | Medium |  |
| F-021 | 1.0 Front door | \[N\] counters | D05 | Live counters at beta scale may show tiny numbers; source undefined. | Define the data source and a floor below which the counter hides. | R29 | Default · Both | Medium |  |
| F-022 | 1.1 Input states | 1.4 Can’t read it | A09, L22 | No reason given and no inline fix. | Keep the input editable; ‘Did you mean thecafe.co.uk?’; Maps link or one line as options. | R11 | Error · Both | Medium |  |
| F-023 | 3.2 Your playbooks | Save box placement | L19, E09 | On mobile the save box drops below 3 tall cards, far from the thumb. | Sticky bottom ‘Start free’ on mobile. | R14 | Default · Mobile | Medium |  |
| F-024 | 3.0-3.3 | Missing states | E03, E05 | No partial reading, no goals found, no sign-up error states. | Add partial and error variants per screen. | R18 | Partial, Error · Both | Medium |  |
| F-025 | 3.2 and app | P1/P2/P3 chips | L17, A02 | Priority codes are team jargon to owners. | ‘Start here’ on the first; drop codes from owner screens. | R20 | Default · Both | Medium |  |
| F-026 | 3.3 Sign up | End moment | L26, E04 | Ends on a form; no thanks or next move. Reviewer rates High; first pass rates Medium because 4.0 opens with a welcome. | Confirm 4.0 carries the end (‘You’re in. First step: confirm your hours.’) or add a short success state. | R18 | Success · Both | Medium |  |
| F-027 | 3.0-3.3 | Tap targets | L19, B05 | Buttons 40px, search 34px, check dots 22px, small text links. | 44px minimum, padded hit areas. | R13 | Default · Both | Low |  |
| F-028 | 1.0, 3.0 | Button labels | E13 | ‘Show me what works’ (4), ‘Looks right. Pick my goals’ (5). | ‘Show me’, ‘Pick goals’, ‘See playbooks’. | R1 | Default · Both | Low |  |
| F-029 | 3.3 Sign up | Terms line, email hint | B06, A10 | Terms aren’t links; no hint of a sign-in link vs password. | Real links; ‘We’ll email you a sign-in link.’ | R15 | Default · Both | Low |  |
| F-030 | 1.1, 3.0 | Submitting and reading | A03, B08 | No cancel or edit; progress not announced to screen readers. | ‘Edit what I sent’; live region for agent rows. | R9 | Loading · Both | Low |  |
| F-031 | 3.1 Pick your goal | Own-goal input | B06 | Placeholder only, no visible label. | Label ‘Your own goal’. | R15 | Default · Both | Low |  |

**Screen scores (Round 2).** Ready = no High and at most 3 Medium.

| Screen | High | Medium | Low | Ready for V2 |
| --- | --- | --- | --- | --- |
| 1.0 Front door | 0 | 5 | 1 | No |
| 1.1 Input states | 0 | 1 | 1 | Yes, after mobile (F-006) |
| 3.0 Reading | 2 | 3 | 3 | No |
| 3.1 Pick your goal | 2 | 3 | 2 | No |
| 3.2 Your playbooks | 3 | 5 | 1 | No |
| 3.3 Sign up | 1 | 2 | 2 | No |
| Flow-level | 1 (F-006) |  |  | No |

**Round 2 re-check · Onboarding V2** (17 boards) · 18 Dec 2026 · checklist v1.3 · first pass by Claude, second pass by an independent reviewer (marked R). All 9 V1 High findings are fixed on desktop. 24 new findings: 6 High, 12 Medium, 6 Low. Two Highs are mobile regressions (V-002, V-006).

| ID | Screen | Problem | Fix | Source | By | Severity | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V-001 | 3.4 Check your email (+ mobile) | Code boxes aren’t a real input: no label link, paste, autofill or wrong-code error. | One numeric input with autocomplete one-time-code, paste allowed, error announced. | B06, L22 | R | High |  |
| V-002 | 1.0 Front door mobile | Main input isn’t a real labelled field; hint drops @handle and file. | Real input with label; same hint as desktop. | B06, E19 | R | High |  |
| V-003 | 3.2 Your playbooks (+ mobile) | ‘All in’ covers only the printer; agent credits and the 10% fee aren’t shown; card 1 has no total. | Each card: one total first (people + fee + credits a month), then the trust line. | D01, R27 | R | High |  |
| V-004 | 3.2 Your playbooks | ‘First results in 7 days’ on the free card depends on the paid photo step. | Give the free path’s own timing, or tie 7 days to the paid step. | L30, R19 | R | High |  |
| V-005 | 3.1 Pick your goal | ‘+40 covers’ and ‘more map clicks’ shown as facts with no source or baseline. | Mark targets as estimates with ‘How we set this’; remove the click claim or source it. | C03, C05 | R | High |  |
| V-006 | 3.0 Reading mobile | Instagram confirm drops ‘We only read it if you say yes’. | Add the line; button ‘Yes, read it’. | C01, C11 | R | High |  |
| V-007 | 1.0 → 3.2 | ‘Starting this week’ and ‘about 30 seconds’ don’t match the real path (reading + pick + matching) or first results (7-21 days). Reviewer: High; first pass: Medium. | ‘Your first plan in about a minute’; ‘first results in about 7 days’. | L30, E19 | R | Medium |  |
| V-008 | All screens | Buttons over 3 words (Save and start free, Email me a code, Yes, this is it, ...). | Save plan, Email code, That’s mine, Resend code, Change email. | E13 | R | Medium |  |
| V-009 | 1.0 Front door | Two headlines over 7 words. | ‘See how others like you grew’; ‘Real people do the work’. | E11 | R | Medium |  |
| V-010 | 1.0, 3.0-3.2 | Step models differ: front door shows 4 steps, onboarding bar 3; Reading shows the bar with no current step; no aria-current. | One model everywhere; Reading as ‘step 0’; aria-current. | L24, E19 | R | Medium |  |
| V-011 | 3.1 Pick (+ mobile) | ‘Edit’ links inside radio labels; no fieldset on mobile. | Edit outside the label; fieldset and legend on mobile. | B03, L19 | R | Medium |  |
| V-012 | 3.2 Your playbooks | No way to skip a step, pause or stop after saving. | Per-step Skip; ‘Pause or stop any playbook anytime.’ | A03, C08 | R | Medium |  |
| V-013 | 3.2 Your playbooks mobile | Cards 2-3 lose why, timing, steps and ‘You approve’; ‘You choose what starts after saving’ is missing. | One-line why + timing; cards expand to steps; add the line. | E08, C03 | Both | Medium |  |
| V-014 | 3.4 Check your email mobile | Resend link sits above the main button; expiry and change email missing. | Resend below the button; add expiry and change email. | L19, E19 | R | Medium |  |
| V-015 | 3.3 Sign up (+ mobile) | Google one-tap is the fastest path on a phone but styled secondary. | Test Google as the filled button on mobile. | L23, L19 | R | Medium |  |
| V-016 | All mobile | No Sign in on mobile front door or onboarding headers. | ‘Sign in’ link in the mobile header. | L18, A03 | Both | Medium |  |
| V-017 | Whole flow | 23 consistency mismatches (E19 list below). | Fix each to one wording and one source. | E19 | R | Medium |  |
| V-018 | 3.3 → 4.0 | End moment still not shown: sign-up goes straight to Today. | Check in Round 3 that 4.0 opens with ‘You’re in’ and the first step. | L26, R18 | Claude | Medium |  |
| V-019 | 3.6 Existing account | ‘Space’ not introduced; screen reveals whether an email has an account. | ‘Added to your account as a new business’; neutral wording. | A02, privacy | R | Low |  |
| V-020 | 3.8 Edge states | Partial row shows ‘Ready’ and ‘Done’; ‘Add later’ is vague; error has no alert role. | One status word; ‘Connect later’; role alert on the error. | A04, B08 | Both | Low |  |
| V-021 | 3.0 Reading | Whole list is a live region; progress has no value text. | Announce only new rows; value text ‘12 seconds left’. | B08 | R | Low |  |
| V-022 | 1.0 Front door | 6 nav choices before the input; header and hero labels differ; one demo control under 44px. | Slim nav; one CTA label; 44px. | L09, R13 | R | Low |  |
| V-023 | 3.2 Your playbooks mobile | ‘Start here’ badge stretches full width. | Badge sized to its text. | L03 | Claude | Low |  |
| V-024 | 3.1 Pick your goal | Aside link ‘See all 5’ when all 5 are listed. | Remove the link. | E19 | R | Low |  |

**E19 mismatches found (V-017):** ‘Free ones first’ vs one free playbook · 4-step vs 3-step models · ‘this week’ vs 7-21 days · ‘30 seconds’ vs full path · ‘Free, no account’ vs credits used before an account · ‘first playbook plan’ vs ‘3 playbooks ready’ · ‘+10% fee’ vs ‘all in’ with no fee · card 1 with no total · 10 table cards £44 vs 500 stamp cards £28 · ‘slow mornings’ vs ‘quiet mornings’ · ‘new offices’ and date only on some screens; gyms never used · 4.6 vs 4.5+ threshold · covers target with no baseline · source dates 15-17 Dec on a live reading · 5 agents vs 3 rows on mobile · ‘See all 5’ · mobile Pick without targets · input hint differs on mobile · code expiry missing on mobile · ‘plan still saved’ before sign-up · ‘Email me a code’ vs ‘Email me a sign-in code’ · ‘Space’ vs ‘account’ · three CTA names for one entry.

**V2 screen scores.** Not ready: 3.1 Pick, 3.2 Your playbooks, 3.4 Check your email, and the mobile 1.0, 3.0, 3.2, 3.4. Ready: 1.1 Input states, 3.0 Reading, 3.3 Sign up, 3.5 Code expired, 3.6 Existing account, 3.7 Sign in, 3.8 Edge states, 1.0 Front door (3 Medium).

**V2 decisions.** Dinesh approved fixing all V-001 to V-024 and the 23 E19 mismatches (18 Dec). All were built into the V2 boards the same day. The independent check that followed found 0 High and 12 Medium or Low (W-001 to W-012); all were fixed, W-005 by a new 3.8 Sign in code screen.

**Round 2b · component audit** (Reading, Pick, Playbooks, Sign up, Code, States, Edge; desktop and mobile). Checked cards and the elements inside them: text per card, text styles, repeats between the main area and the right panel. 23 findings, 9 High. All approved and built as V3 from 8 onboarding components.

| ID | Screen | Finding | Fix | Severity |
| --- | --- | --- | --- | --- |
| W2-001 | Playbooks | Playbook card about 92 words, 7 lines before step 1 | Title, 1 price, 1 timing chip, 1 why line | High |
| W2-002 | Playbooks | Each price shown 3 times | 1 price; breakdown behind Cost details | High |
| W2-003 | Playbooks | Credits line on every card | Credits once, in the plan panel | High |
| W2-004 | Playbooks | 10 steps, each with Skip | Steps folded; no Skip before saving | High |
| W2-005 | Playbooks | Start here and You approve used the same dark pill | Dark pill only for Start here; OK icon on steps | High |
| W2-006 | Playbooks | 9 text styles per card | 4 styles, nothing under 12px | Medium |
| W2-007 | Playbooks | Two timings on one line | 1 timing chip | Medium |
| W2-008 | Playbooks | Why line plus a separate source link | 1 why line with an info icon | Medium |
| W2-009 | Playbooks | Trust line in main and in the panel | Panel only | Low |
| W2-010 | Pick | Goal card about 40 words, 2 links each | Title, 1 why line, 1 target; links only on the picked card | High |
| W2-011 | Pick | Source glued to every why line | Removed; sources in the panel | Medium |
| W2-012 | Pick | Recommended badge looked like You approve | Own outline style with a star | Low |
| W2-013 | Reading | Progress shown 3 ways | Bar and time left only | Medium |
| W2-014 | Reading | Dot and chip both show status | Dot only | Medium |
| W2-015 | Reading | Rows repeat the panel facts | Rows show the action only | High |
| W2-016 | Reading | Instagram question inside the status list | Own question card | Medium |
| W2-017 | Reading | Source line on every fact | 1 source line per panel | Medium |
| W2-018 | Reading | Edit details and Fix it do the same job | Fix only, in the panel | Low |
| W2-019 | All | Same fact on 4 screens | Each fact once in main | Medium |
| W2-020 | Mobile Playbooks | Card header 6-7 lines | Same limits as desktop | High |
| W2-021 | Mobile Reading | More words than desktop | Facts folded; rows cut | Medium |
| W2-022 | Edge | Read and Done on one row | Done removed | Low |
| W2-023 | Sign up, Code | Clean | Kept as the benchmark | Low |

**V3 re-check** (independent). 2 High, both about money: no total at Save plan, and Free to start hid the optional £132 photo step. Both fixed: the plan panel shows £71.50 if every paid step is OK’d, photos +£132 optional, and the card reads Free · photos +£132 optional. The 12 Medium and Low (X-003 to X-014: one main button, 44px info icons, focus ring, one target pattern, no nested folds on mobile) were fixed the same day.

**Onboarding final** (18 Dec). One set on the canvas: 3.0 Reading, 3.1 Pick, 3.2 Playbooks, 3.3 Sign up, 3.4 Check your email, 3.5 Code expired, 3.6 Existing account, 3.7 Sign in, 3.8 Sign in code, 3.9 Edge states, mobile 1.0 and 3.0-3.4, and the Onboarding components board. Old V1, V2 and V3 boards removed; the canvas history keeps them. Main-area words: Reading 120 → 54, Pick 129 → 78, Playbooks 281 → 89.

**Rounds 3 to 8** (18 Dec). Each flow was audited, fixed, re-checked by an independent reviewer, fixed again, and then replaced the old boards on the canvas. All flows are now final.

| Round | Flow | Boards | Audit findings (High) | Re-check findings (High) | Status |
| --- | --- | --- | --- | --- | --- |
| 3 | Today | 4.S-4.5 | T-001 to T-021 (6) | Y-001 to Y-020 (2) | Final |
| 4 | Goals and playbooks | 5.0-5.6 | G-001 to G-019 (7) | H-001 to H-019 (6) | Final |
| 5 | Steps, approvals and results | 6.0-6.8 | S-001 to S-019 (7) | K-001 to K-012 (2) | Final |
| 6 | What we know | 7.0-7.5 | W6-001 to W6-025 (9) | Q-001 to Q-015 (1) | Final |
| 7 | Account | 8.0-8.4 | A-001 to A-024 (10) | Z-001 to Z-015, shared with round 8 (3) | Final |
| 8 | Provider app | 9.0-9.7 | P-001 to P-017 (7) | Z-001 to Z-015, shared with round 7 | Final |

**Decisions made during rounds 3 to 8**

- Agents get the owner’s yes before anything posts, books (including contacting a provider) or spends, in every mode.
- One item type for all work: Goal > Playbook > Step > Sub-task. One status set: Idea, Planned, Waiting for you, Running, Paused, Done. Each chain link is shown once, as “Waits for” on the waiting item.
- Payment model: a paid step books on the owner’s yes. Card ••42 is charged only after the owner OKs the result. Nothing is held, so there is nothing to refund before then.
- Credits pay for agent work and are bought now. Card money pays for steps, within the £300 monthly budget. Screens keep the two apart.
- Accounts are 4: Google, Instagram, payment card, till. The website is a Profile fact.
- Every fact in What we know shows its source and date and can be edited or forgotten. Agent guesses say Estimated. Agents ask before saving a note about a person.
- Providers keep 100% of their price, and the café pays the 10% fee. Providers are paid within 24 hours of the café’s OK. With no reply in 3 days, Openapp reminds the café and steps in; the owner is never charged without an OK.
- The final Components board holds the shared parts: 4 text styles, buttons, status chips, level tags, goal card, playbook row, step row, waits-for link, yes card, fact row, agent row, switch, radio group, dialog, states.

## Screen scorecard

Each board gets one scorecard: the laws that apply at its tier, one result each, plus a pack summary. Each flow also gets one flow scorecard.

**Ready for V2** when the screen has no High finding and no more than 3 Medium findings across laws and packs. Severity, not a percentage, decides: one High failure blocks a screen whatever else passes.

**Wireframe stage:** L06 Aesthetic-Usability and Pack B contrast and focus items (B01, B04, B09) are marked N/A until the design system exists.

**Header to copy for each screen:** Screen · Flow · State · Device · Checked by · Date · High · Medium · Ready for V2 (yes / no).

| Law | Result | Finding IDs |
| --- | --- | --- |
| L01 Proximity |  |  |
| L02 Common Region |  |  |
| L03 Similarity |  |  |
| L04 Uniform Connectedness |  |  |
| L05 Prägnanz |  |  |
| L06 Aesthetic-Usability |  |  |
| L07 Von Restorff |  |  |
| L08 Selective Attention |  |  |
| L09 Hick’s Law |  |  |
| L10 Choice Overload |  |  |
| L11 Miller’s Law |  |  |
| L12 Chunking |  |  |
| L13 Working Memory |  |  |
| L14 Cognitive Load |  |  |
| L15 Serial Position |  |  |
| L16 Cognitive Bias |  |  |
| L17 Mental Model |  |  |
| L18 Jakob’s Law |  |  |
| L19 Fitts’s Law |  |  |
| L20 Doherty Threshold |  |  |
| L21 Tesler’s Law |  |  |
| L22 Postel’s Law |  |  |
| L23 Paradox of the Active User |  |  |
| L24 Goal-Gradient |  |  |
| L25 Zeigarnik |  |  |
| L26 Peak-End Rule |  |  |
| L27 Flow |  |  |
| L28 Occam’s Razor |  |  |
| L29 Pareto Principle |  |  |
| L30 Parkinson’s Law |  |  |

### Pack summary (per screen)

| Pack | Items checked | Pass | Partial | Fail | Finding IDs |
| --- | --- | --- | --- | --- | --- |
| A Usability heuristics |  |  |  |  |  |
| B Accessibility |  |  |  |  |  |
| C AI agent UX |  |  |  |  |  |
| D Trust and money |  |  |  |  |  |
| E States, devices, copy |  |  |  |  |  |

### Flow scorecard (once per flow)

**Header:** Flow · Boards · Persona · Success metric · Target · Checked by · Date.

| Check | Answer | Result |
| --- | --- | --- |
| Peak moment (L26) | Which moment, and is it designed? |  |
| End moment (L26) | Does it end with result, thanks and next move? |  |
| Flow kept (L27) | Can the task finish without leaving the path? |  |
| Open loops (L25) | Are unfinished items shown calmly and resumable? |  |
| Context carried (L13) | Does each decision show what it needs, without going back? |  |
| Complexity owner (L21) | Is the hard part carried by agents and defaults? |  |
| Time promise (L30) | Is the time stated and met in tests? |  |
| No help needed (L23) | Can a first-time user finish with no intro? |  |
| Honest nudges (L16) | Are defaults, anchors and proof honest? |  |
| Human yes (C06) | Do money, rights and posting each need an explicit yes? |  |
| Mobile (E08) | Does the whole flow work on a phone? |  |
| 5-person test | Task success, time, quotes |  |

## Audit order and status

Ten audit rounds (Round 0 settles the model and coverage) cover all 44 V1 boards in the [wireframes canvas](https://claude.ai/artifact/2G4yNmZiq9yh4u51PqRs8R). Each round ends with a review before any V2 board is built.

| Round | Area | Boards | Persona | Success metric | High | Medium | Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 0 | Model and coverage | Coverage map tab | All | One model agreed; every board mapped to flows |  |  | Not started |
| 1 | Shared components | Components sheet, 4.S Shell | All | Every component passes the core laws |  |  | Not started |
| 2 | 3 · Onboarding | 3.0 Reading, 3.1 Pick your goal, 3.2 Your playbooks, 3.3 Sign up | Owner | Time to first recommendation; sign-up rate |  |  | Not started |
| 3 | 4 · Today | 4.0-4.2 Today, 4.3 Ask, 4.4 Activity, 4.5 Alerts | Owner | Time to clear ‘Needs your yes’; weekly return |  |  | Not started |
| 4 | 5 · Goals and playbooks | 5.0 Goals, 5.1 Goal, 5.2 Playbook, 5.3 New goal, 5.4-5.6 Views | Owner, Agency | Playbooks started per goal |  |  | Not started |
| 5 | 6 · Steps, approvals and results | 6.0 Step, 6.1 Pay, 6.2 Output, 6.3 Results, 6.4 Report, 6.5 Steps inbox, 6.6-6.7 Problems | Owner | Approval rate; time to approve; refund rate |  |  | Not started |
| 6 | 7 · What we know | 7.0 Profile, 7.1 Assets, 7.2 Accounts, 7.3 Memory, 7.4 Findings | Owner | Profile completeness; corrections made |  |  | Not started |
| 7 | 8 · Account | 8.0 Spaces, 8.1 Add a Space, 8.2 Settings, 8.3 Credits | Owner, Agency | Settings tasks done without help |  |  | Not started |
| 8 | 9 · Provider app | 9.0 Jobs, 9.1 Brief, 9.2 Deliver, 9.3 Earnings | Provider | Job accept rate; on-time delivery |  |  | Not started |
| 9 | 1-2 · Marketing site | 1.0 Front door, 1.1 Input states, 1.2 Mega menu, 2.0 Pricing | Visitor | Box submit rate; pricing to sign-up |  |  | Not started |

## Openapp design rules

These 30 rules turn the laws, the packs and the vault’s 10 UX principles (note 67) into instructions for every V2 screen and component. All 30 were approved by Dinesh on 18 Dec 2026 and are binding for every V2 screen.

| # | Rule | From | Applies to | Decision |
| --- | --- | --- | --- | --- |
| R1 | One primary action per screen: one filled button in view. | L07, L09, L08 | Every screen | Approve |
| R2 | At most 3 options at any decision; the recommended one first and pre-selected. | L09, L10, L16 | Pick goal, playbooks, approvals | Approve |
| R3 | Chunk long content into labelled groups; never cut a needed item just to hit a number. | L11, L12 | Nav, lists, forms | Approve |
| R4 | Focus goals capped at 5; everything else in Ideas or Library. | L10, L29 | Goals, Today | Approve |
| R5 | Every decision shows its cost, why, and what it uses right beside the button. | L13, L14, D02 | Approvals, Pay, Step | Approve |
| R6 | Most-used item first, Settings last, in nav and lists. | L15, L29 | Left nav, lists | Approve |
| R7 | Progress always visible; show steps as done only when they truly are. | L24, L16 | Goal cards, playbooks, onboarding | Approve |
| R8 | Open items shown as counts and in Today, never as pop-ups that break the task. | L25, L27 | Nav badges, Alerts, Today | Approve |
| R9 | Every action responds within 400 ms; agent work over 2 s shows live progress. | L20, C04 | Buttons, Reading, Ask | Approve |
| R10 | Agents carry the unavoidable complexity; the user sees a recommendation and a yes or no. | L21, L14 | Every flow | Approve |
| R11 | Input accepts anything: link, file, photo, voice, text, typos. | L22 | Input box, Ask, uploads | Approve |
| R12 | No screen needs a help page; hints are inline, at the moment of need. | L23, A10 | Every screen | Approve |
| R13 | Tap targets at least 44 × 44 px with 8 px between them. | L19, B05 | Buttons, chips, cards | Approve |
| R14 | Main action next to the content it acts on, in thumb reach on mobile; destructive actions set apart and confirmed. | L19, A05 | Cards, sheets, modals | Approve |
| R15 | Familiar patterns for shell, checkout, sign-in and settings. | L18, L17 | Shell, Pay, Settings | Approve |
| R16 | Same thing, same look everywhere: one card style per object, one chip style per meaning. | L03, L02, A04 | Components | Approve |
| R17 | Spacing scale 8 / 16 / 24 / 40: tighter inside groups, wider between them. | L01, L02 | All layouts | Approve |
| R18 | Every flow ends on a peak: the result, a thank-you, and the next move. | L26, E04 | Sign up, Pay, Output, Report | Approve |
| R19 | Time promises in copy (‘about 10 seconds’, ‘2 minutes’), and kept. | L30, L20 | Onboarding, steps | Approve |
| R20 | One glossary (Space, Goal, Playbook, Step, Output, Result) used everywhere. | L17, A02 | All copy | Approve |
| R21 | Honest nudges only: no fake scarcity, no hidden costs, no pre-ticked paid options. | L16, D05 | Pricing, Pay, Top up | Approve |
| R22 | Decisions, not dashboards: Today is a ranked stack of 3-5 actions, charts one level down. | Note 67 #1, L29 | Today | Approve |
| R23 | Frame + stage: nav, timeline, money and rights never move; the main area adapts to the user’s goals. | Note 67 #2, L18 | Shell | Approve |
| R24 | Agents are a named, visible team with status, a because line and a next-up line. | Note 67 #3, C02, C03 | Agent team, activity | Approve |
| R25 | Always a human yes for money, rights and posting, in one fixed approval sheet. | Note 67 #4, C06 | Approvals, Pay | Approve |
| R26 | Autonomy is earned: start at ‘act with approval’, offer capped, revocable standing approvals later. | Note 67 #5, C07 | Settings, approvals | Approve |
| R27 | All-in price from the first screen, with one trust line under every pay button. | Note 67 #6, D01, D02 | Pricing, Pay | Approve |
| R28 | Every pound has a state and a date. | Note 67 #7, D03 | Money, Pay, Earnings | Approve |
| R29 | Real activity only: counts from real data, thin areas said honestly. | Note 67 #9, D05 | Social proof, matching | Approve |
| R30 | Calm by default, peaks on purpose: quiet motion, celebrations only at named key moments. | Note 67 #10, L26, B09 | Motion, Today | Approve |

Note 67’s principle #8 (‘one thing to start, then we recommend’) is covered by R10 and R11.

## Version and changelog

Version 1.5. Every change to laws, packs, rules or scoring is logged here, newest first.

| Version | Date | Change |
| --- | --- | --- |
| 1.5 | 18 Dec 2026 | Rounds 3 to 8 logged (Today, Goals and playbooks, Steps and results, What we know, Account, Provider app). All flows final. Decisions recorded: yes rule in every mode, one pyramid item type, payment model, credits vs card, 4 accounts, facts with source and date, provider keeps 100%. |
| 1.4 | 18 Dec 2026 | Added component-level audit (Round 2b): limits per card, 4 text styles, nothing under 12px, each fact once. Onboarding finalised from 8 onboarding components. |
| 1.3 | 18 Dec 2026 | From the Onboarding pilot: added E19 cross-screen consistency check (Packs tab); independent reviewer now mandatory every round, including V2 re-checks; review shows High findings first and batches the rest. |
| 1.2 | 18 Dec 2026 | Dinesh approved all 30 rules. Source of truth set to the new model (Space → Goal → Playbook → Step); the October Campaign model and flow spec are reference only. Round 0 model decision done. |
| 1.1 | 18 Dec 2026 | Added Law cards, Packs A-E and Coverage map tabs; tiered laws (12 core); severity-based pass rule; State, Device, Persona and Rule fields; flow scorecard; Round 0; fixed R3, R7, R13; merged note 67’s principles as R22-R30 |
| 1.0 | 18 Dec 2026 | First version: 30 laws, audit template, screen scorecard, tracker, 20 rules |
