# Law cards

One card per law: what it says, key takeaways, the checks with pass thresholds, decision rules, do and don’t, where it bites in Openapp, how to test it, and related laws. Core laws (checked on every screen) are marked Core.

## Seeing and grouping (L01-L08)

### L01 Law of Proximity · Core

**Rule.** Things placed near each other are read as one group.

**Takeaways**

- Space is the cheapest way to show what belongs together; it often replaces borders and labels.
- Gaps between groups must be clearly bigger than gaps inside them, or the groups blur.
- Labels sit closest to the thing they name.

**Checks (pass when all true)**

- Space between groups is at least 2× the space inside a group (spacing scale 8 / 16 / 24 / 40).
- Every label, price and helper line sits closer to its own control than to the next one.
- A button sits next to the content it acts on, not at the far edge of the page.

**Decision rules**

- If two items need a divider to look separate, increase the gap first; add a line only if that fails.
- If a cost or ‘why’ line belongs to a decision, put it inside the same card as the button.

**Do:** group fields, chips and actions tightly; separate sections with clear air. **Don’t:** spread a card’s parts evenly so nothing groups.

**In Openapp:** approval cards (title, cost, unlocks, buttons), the right-hand context panel rows, goal card target and progress.

**Test:** squint or blur the board; the groups you see should match the groups you meant.

**Related:** L02, L12, L05 · [Source](https://lawsofux.com/law-of-proximity/)

### L02 Law of Common Region

**Rule.** Things inside one clear boundary are read as one group.

**Takeaways**

- A card, panel or tinted band groups content more strongly than space alone.
- Nested boundaries show hierarchy: page, then section, then card.
- Too many boxes turn into noise; use a boundary only where space can’t do the job.

**Checks**

- Each card holds one object only (one goal, one playbook, one step).
- No boundary mixes unrelated things (for example, credits inside the nav list).
- Nesting is at most 2 levels deep inside the main area.

**Decision rules**

- One object = one card. A group of objects = one section with a heading, not a card around cards.
- If a section has a single item, drop the outer box.

**Do:** use cards for clickable objects and panels for persistent context. **Don’t:** put a border on every block.

**In Openapp:** goal cards, approval cards, the context panel, modals.

**Test:** for each box, name the one thing it holds in 3 words or fewer.

**Related:** L01, L03, L04 · [Source](https://lawsofux.com/law-of-common-region/)

### L03 Law of Similarity · Core

**Rule.** Things that look alike are read as alike and as related.

**Takeaways**

- Same look must mean same behaviour; different behaviour needs a different look.
- Links, buttons and chips must be visually distinct from each other.
- Status colours and shapes must mean one thing everywhere.

**Checks**

- Each object type (goal, playbook, step, approval, result) has exactly one card style across all screens.
- Each chip meaning (status, priority, tag, link) has one style, and no two meanings share a style.
- Primary, secondary and text buttons look different from each other and from links.

**Decision rules**

- Before adding a new style, reuse an existing one if the meaning is the same.
- If an element is clickable, it must not look like static text or a static chip.

**Do:** keep a components sheet and build every screen from it. **Don’t:** style the same status two ways on two screens.

**In Openapp:** status chips (Waiting for you, Running, Blocked), dependency chips, priority chips.

**Test:** cover the labels; can a tester still sort the elements into the right types?

**Related:** L02, L07, L18 · [Source](https://lawsofux.com/law-of-similarity/)

### L04 Law of Uniform Connectedness

**Rule.** Things joined by a line, connector or shared frame look more related than things that aren’t.

**Takeaways**

- Lines and connectors are the clearest way to show order and dependency.
- Steppers, timelines and trees rely on this law.
- Never connect things that aren’t related, even by accident (a shared background band).

**Checks**

- Every sequence (steps, onboarding, timeline) shows a visible connector or numbered path.
- Every ‘Blocked by’ or ‘Unlocks’ link can be seen on the Map and Timeline, not only read in a chip.
- No decorative line runs between unrelated items.

**Decision rules**

- Order matters → stepper or connector. Order doesn’t matter → grid with no lines.
- Dependency matters to the decision → show the link where the decision is made.

**Do:** draw steps as a connected path. **Don’t:** rely on text alone to explain what waits for what.

**In Openapp:** playbook steps, onboarding progress, Growth map, Timeline.

**Test:** ask a tester what must happen first; they should answer from the picture, not the words.

**Related:** L01, L05, L24 · [Source](https://lawsofux.com/law-of-uniform-connectedness/)

### L05 Law of Prägnanz

**Rule.** People read a complex or unclear picture in its simplest possible form.

**Takeaways**

- Simple shapes and layouts are understood faster and remembered better.
- An unclear layout makes people invent their own reading, often the wrong one.
- Icons should be simple, familiar shapes.

**Checks**

- The screen’s layout can be described in one sentence (‘nav left, decisions top, work below, context right’).
- No more than 3 visual weights of text per section.
- Every icon is a common, single-meaning shape, with a text label on first use.

**Decision rules**

- If a layout needs a legend to be read, simplify it.
- If two layouts do the same job, keep the simpler one everywhere.

**Do:** a stable grid and few type sizes. **Don’t:** decorative shapes that compete with content.

**In Openapp:** Today, Growth map, Pay sheet.

**Test:** 5-second test: show the screen for 5 seconds; the tester names its purpose and main action.

**Related:** L14, L28, L06 · [Source](https://lawsofux.com/law-of-pragnanz/)

### L06 Aesthetic-Usability Effect

**Rule.** People see attractive designs as easier to use, and forgive small problems in them.

**Takeaways**

- Good looks raise trust, especially where money is involved.
- Polish can hide real usability problems in tests, so watch behaviour, not praise.
- Not judged on greyscale wireframes; judged once the design system exists.

**Checks (design stage only)**

- Alignment, spacing and type follow the design system with no one-off values.
- Money and approval screens look the most finished and calm.
- Test notes record what users did, not only what they said.

**Decision rules**

- Wireframe audits mark L06 as N/A.
- If users praise a screen but fail its task, the task result wins.

**Do:** invest polish where trust is decided (Pay, Approvals, first Results). **Don’t:** use polish to cover a confusing flow.

**In Openapp:** Pay, Output review, Weekly report, Front door.

**Test:** compare task success with a satisfaction rating; a big gap means looks are hiding problems.

**Related:** L26, L16 · [Source](https://lawsofux.com/aesthetic-usability-effect/)

### L07 Von Restorff Effect · Core

**Rule.** The one item that stands out from similar items is the one people notice and remember.

**Takeaways**

- Use contrast for the one thing that matters most, not several.
- Colour alone isn’t enough; add weight, size, shape or position for people with low colour vision.
- Too many standouts cancel each other out.

**Checks**

- Each screen has exactly one filled primary button in view.
- At most one ‘strong’ card per section (next best move, recommended option).
- The standout uses more than colour (border, weight or size).

**Decision rules**

- Two things fighting to stand out → demote one to secondary.
- Warnings stand out only when action is needed now.

**Do:** one clear next action. **Don’t:** dark-fill every button in a list of approvals.

**In Openapp:** Next best move, recommended goal in Pick your goal, Approve buttons.

**Test:** ask testers what they would click first; at least 4 of 5 should pick the intended action.

**Related:** L08, L09, L03 · [Source](https://lawsofux.com/von-restorff-effect/)

### L08 Selective Attention

**Rule.** People notice only the parts of a screen that serve their current goal and filter out the rest.

**Takeaways**

- Anything that looks like an ad or a banner gets ignored (banner blindness).
- Changes outside the focus area are often missed (change blindness), so important updates need to appear where people are looking.
- Design each screen around one user goal.

**Checks**

- The page title or first line states the user’s goal or the answer (‘3 things need you’).
- Critical alerts appear in the main column, not only in a side panel or bell.
- Nothing important is styled like a promo banner.

**Decision rules**

- If something must not be missed, put it in the path of the main task, not beside it.
- If a block doesn’t serve this screen’s goal, move it one click away.

**Do:** lead with what needs the user now. **Don’t:** hide a failed payment in a side panel.

**In Openapp:** Today header, problem states (6.6, 6.7), credits warnings.

**Test:** after a task, ask testers what changed on the screen; misses show attention gaps.

**Related:** L07, L14, L15 · [Source](https://lawsofux.com/selective-attention/)

## Choosing and remembering (L09-L18)

### L09 Hick’s Law · Core

**Rule.** The time to decide grows with the number and complexity of choices.

**Takeaways**

- Cut choices where speed matters most (first run, approvals, checkout).
- Break a complex choice into smaller steps.
- Highlight a recommended option; don’t remove choice so far that people feel boxed in.

**Checks**

- Each decision point offers 3 options or fewer in view, with one recommended and marked.
- Extra options sit behind ‘More’ or a second step.
- Each option is described in one line with its key difference (cost, time, outcome).

**Decision rules**

- More than 3 real options → show 3, rank by fit, put the rest one click away.
- Rarely used settings → move to Settings or an advanced section.

**Do:** Pick your goal shows 3 ranked goals, top one pre-selected. **Don’t:** show 6 goal cards plus a free-text box with nothing recommended.

**In Openapp:** 3.1 Pick your goal, 3.2 Your playbooks, 6.6 problem options, autonomy dial.

**Test:** time to first choice; testers should pick within 10 seconds on onboarding screens.

**Related:** L10, L14, L28 · [Source](https://lawsofux.com/hicks-law/)

### L10 Choice Overload · Core

**Rule.** Too many options overwhelm people and can stop them choosing at all.

**Takeaways**

- Long lists lower confidence and satisfaction with the choice made.
- Side-by-side comparison of key attributes makes choosing easier.
- Curation (a ranked shortlist) beats a full catalogue.

**Checks**

- Lists of goals, ideas or playbooks show a ranked shortlist first (3-5) with a clear path to the rest.
- Options that are compared share the same fields in the same order (cost, time, first result).
- Filters exist once a list passes about 10 items.

**Decision rules**

- Agent ideas go to an inbox, batched (daily or weekly digest), never straight onto Today.
- Focus goals stay capped at 5; extras go to Ideas or Library.

**Do:** ‘New ideas · 23’ as a count with the top 3 shown. **Don’t:** dump 140 library ideas on one screen.

**In Openapp:** 5.0 Goals (Focus / Ideas / Library), Ideas inbox, provider choice on 6.6.

**Test:** ask testers to choose and rate their confidence; low confidence flags overload.

**Related:** L09, L29, L16 · [Source](https://lawsofux.com/choice-overload/)

### L11 Miller’s Law

**Rule.** People can hold only a small number of items in working memory at once (about 7, often fewer).

**Takeaways**

- Don’t use ‘7’ as a hard limit on menus or lists; the point is to organise content into small, meaningful chunks.
- Short-term memory varies by person and by context.
- What matters is how much people must hold in mind at one moment.

**Checks**

- Long content is split into labelled groups the eye can take in one at a time.
- Nav groups items under headings (Work, What we know) instead of one long list.
- No step asks the user to remember more than 3 facts from another screen.

**Decision rules**

- Use Miller as a reason to chunk, never as a reason to hide useful items.
- If a list must be long, make it scannable (headings, sort, search).

**Do:** group nav into sections. **Don’t:** cut a needed nav item only to hit 7.

**In Openapp:** left nav, filter bars, Settings.

**Test:** ask testers to recall the main options after 10 seconds; forgotten groups show weak chunking.

**Related:** L12, L13, L14 · [Source](https://lawsofux.com/millers-law/)

### L12 Chunking · Core

**Rule.** Breaking information into small, meaningful groups makes it easier to scan, understand and remember.

**Takeaways**

- Chunking turns a wall of content into a clear hierarchy.
- Group by meaning (what it’s for), not by type of field.
- Format long values (money, phone numbers, codes) in chunks.

**Checks**

- Every section has a heading that names its job.
- Forms are split into short groups of 3-5 fields with a label.
- Money uses tabular numbers and clear units (£132, 412 / 600 credits).

**Decision rules**

- More than about 5 related rows → add a sub-heading or group.
- A long screen → sections in the order of the user’s task.

**Do:** Pay sheet in 3 chunks: who, cost breakdown, protection. **Don’t:** one long list of mixed rows.

**In Openapp:** Today sections, Pay, Settings, Profile fields.

**Test:** ask testers to find one fact; search time shows how well content is chunked.

**Related:** L11, L01, L02 · [Source](https://lawsofux.com/chunking/)

### L13 Working Memory

**Rule.** People can hold and work with only a little information for a short time while doing a task.

**Takeaways**

- Recognition is easier than recall: show options instead of making people remember them.
- Carry context forward between screens.
- Interruptions wipe working memory.

**Checks**

- The info needed for a decision (cost, why, what it uses, what it unlocks) is on the same screen as the decision.
- Breadcrumbs show where the user is.
- Recent choices and drafts are kept if the user leaves and comes back.

**Decision rules**

- If a decision depends on another screen’s data, bring that data into this screen.
- After an interruption, return the user to the exact spot.

**Do:** approval card shows cost, unlocks and what will be sent. **Don’t:** make users open the playbook to recall what a step is for.

**In Openapp:** approvals, 6.0 Step, Ask panel answers, Steps inbox.

**Test:** ask testers to decide without going back; any back-navigation shows missing context.

**Related:** L11, L14, L25 · [Source](https://lawsofux.com/working-memory/)

### L14 Cognitive Load · Core

**Rule.** Every bit of mental effort the interface asks for adds up and gets in the way of the task.

**Takeaways**

- Intrinsic load comes from the task itself; extraneous load comes from the design and should be cut.
- Remove anything that doesn’t help the decision (extra text, decoration, duplicate info).
- Let agents and defaults do the thinking where possible.

**Checks**

- No duplicate information on one screen.
- Each screen asks for at most one decision at a time.
- Copy follows the voice rules: headlines up to 7 words, buttons 1-3 words, ‘because’ lines up to 6 words.
- Explanations sit behind ‘Why?’ or ‘Details’, not on the main screen.

**Decision rules**

- If text explains how the UI works, redesign the UI instead.
- If agents can pre-fill a field, pre-fill it and let the user confirm.

**Do:** pre-filled targets with ‘Today: about 60 a week’. **Don’t:** ask the owner to type their own numbers.

**In Openapp:** onboarding, goal creation, settings, Report.

**Test:** count steps and fields per task; compare with the minimum possible.

**Related:** L21, L28, L05 · [Source](https://lawsofux.com/cognitive-load/)

### L15 Serial Position Effect

**Rule.** People remember the first and last items in a series best.

**Takeaways**

- Put the most important items at the start and the end of lists and nav.
- Middle items get the least attention.
- The last thing on a page shapes the final impression.

**Checks**

- Nav starts with the most used item (Today) and ends with Settings.
- Lists of options put the recommended option first.
- Each page ends with a clear next step, not a loose block.

**Decision rules**

- Key action in a long page → near the top, and repeated at the end if the page scrolls.
- Least important options → the middle.

**Do:** recommended playbook first, ‘See 28 more’ last. **Don’t:** bury the main action halfway down.

**In Openapp:** left nav order, playbook lists, Report (ends with Next week).

**Test:** ask testers what they remember from a list after 10 seconds.

**Related:** L08, L26, L29 · [Source](https://lawsofux.com/serial-position-effect/)

### L16 Cognitive Bias

**Rule.** Systematic thinking shortcuts shape how people see options and decide.

**Takeaways**

- Defaults, anchors, framing and social proof strongly steer choices.
- Use them to help users decide well, never to trick them (dark patterns).
- Be aware of our own biases when we design and test.

**Checks (each one separately)**

- **Default:** pre-selected options are what most users truly want, and easy to change.
- **Anchoring:** the first number shown is honest (all-in price, not a teaser).
- **Framing:** gains and losses are stated plainly, with no fake urgency.
- **Social proof:** counts are real (‘N businesses this week’), never invented.
- **Confirmation bias:** our audit uses tests, not only opinions.

**Decision rules**

- Any nudge must pass: ‘Would we be happy if the user saw exactly how it works?’
- No fake scarcity, no pre-ticked paid options, no hidden fees.

**Do:** ‘Free’ and ‘Most picked’ only when true. **Don’t:** countdown timers or ‘only 2 left’ without real limits.

**In Openapp:** Pricing, Pick your goal, Pay, Top up, social proof strip.

**Test:** ask testers why they chose an option; reasons that cite the nudge, not the value, flag manipulation.

**Related:** L10, L06, R20 · [Source](https://lawsofux.com/cognitive-bias/)

### L17 Mental Model · Core

**Rule.** People act on their own simple picture of how a system works.

**Takeaways**

- Match the product to the models users already hold, then teach new parts gently.
- Designers and users often hold different models; tests reveal the gap.
- Names shape the model: one word per concept, used everywhere.

**Checks**

- Every screen uses the glossary words (Space, Goal, Playbook, Step, Output, Result, What we know) and nothing else for those things.
- A tester can explain what a Playbook is after one screen.
- The structure matches how owners think: ‘what I want’ → ‘what to do’ → ‘who does it’ → ‘what happened’.

**Decision rules**

- A new term needs a reason; prefer the owner’s own words.
- If testers rename something consistently, adopt their name.

**Do:** ‘Needs your yes’ (owner’s words). **Don’t:** mix Campaign, Playbook and Plan for the same thing.

**In Openapp:** nav labels, Goal vs Playbook, Space types, autonomy levels.

**Test:** card sort or ‘explain it back’ test with 5 owners.

**Related:** L18, L13, L23 · [Source](https://lawsofux.com/mental-model/)

### L18 Jakob’s Law · Core

**Rule.** People spend most of their time on other products and expect yours to work the same way.

**Takeaways**

- Familiar patterns let people use their existing skills.
- Make big changes gradually, and let people keep the old way for a while.
- Be novel only where it adds clear value.

**Checks**

- Shell follows common patterns: left nav, top search, avatar menu top right, breadcrumb.
- Payment, sign-in and settings look like familiar checkout and account screens.
- Icons and gestures follow platform norms (iOS, Android, web).

**Decision rules**

- New pattern → write down why the familiar one doesn’t work, and test it.
- When in doubt, copy the pattern from the tools owners already use (Google Business, Instagram, Square).

**Do:** Pay looks like a standard checkout. **Don’t:** invent a new place for Settings.

**In Openapp:** shell, Pay, Sign up, Settings, Board view.

**Test:** first-click test on familiar tasks; first clicks should land right 80% of the time.

**Related:** L17, L03, L23 · [Source](https://lawsofux.com/jakobs-law/)

## Effort and speed (L19-L23)

### L19 Fitts’s Law · Core

**Rule.** The time to reach a target depends on its distance and size: small, far targets are slow and error-prone.

**Takeaways**

- Touch targets need to be large enough to hit accurately.
- Leave enough space between targets so people don’t hit the wrong one.
- Place targets where the hand or pointer already is.

**Checks**

- **Size:** every tap target is at least 44 × 44 px on mobile (WCAG minimum is 24 × 24 px).
- **Spacing:** at least 8 px between neighbouring targets.
- **Placement:** the main action sits close to the content it acts on; on mobile, within thumb reach at the bottom.
- **Safety:** destructive actions (Delete, Cancel and refund) are set apart from the main action and need a confirm.

**Decision rules**

- Frequent action → bigger and closer. Rare or risky action → smaller, further, confirmed.
- Whole card clickable when the card is one object; buttons inside it still work on their own.

**Do:** full-width Approve on mobile sheets. **Don’t:** tiny ‘x’ close icons or text links as the main action.

**In Openapp:** approval cards, Pay, Output photo picker, mobile Today.

**Test:** mis-tap rate in mobile tests; time from screen open to main tap.

**Related:** L18, L07, B05 · [Source](https://lawsofux.com/fittss-law/)

### L20 Doherty Threshold · Core

**Rule.** People stay engaged and productive when the system responds in under about 400 ms.

**Takeaways**

- Every action should show a response within 400 ms, even if the full result takes longer.
- Progress shown well makes waiting feel shorter.
- A purposeful short animation can cover a load without feeling slow.

**Checks**

- Every button shows a pressed or loading state in under 100 ms and a result or progress in under 400 ms.
- Agent work over 2 s shows live progress in plain words (‘Reading 212 reviews’).
- Lists load with skeletons, not blank screens or blocking spinners.
- Optimistic updates for safe actions (posting a reply shows at once, with undo).

**Decision rules**

- Under 1 s → inline state. 1-10 s → progress with what’s happening. Over 10 s → let the user leave and notify when done.
- Never block the whole screen for an agent job.

**Do:** 3.0 Reading shows each finding as it lands. **Don’t:** a 20-second spinner with no words.

**In Openapp:** Reading, Ask panel, Approve, Pay, Post photos.

**Test:** time each action in the prototype; log any response over 400 ms without feedback.

**Related:** L27, L25, C04 · [Source](https://lawsofux.com/doherty-threshold/)

### L21 Tesler’s Law

**Rule.** Every system has a core amount of complexity that can’t be removed, only moved between the system and the user.

**Takeaways**

- Someone always carries the complexity; it should be the product, not the user.
- Over-simplifying can push complexity back onto users in hidden ways.
- Design for real users, not an idealised one.

**Checks**

- For each task, the complexity is listed and an owner named: agent, default, or user.
- Users never do work an agent could do safely (finding providers, writing briefs, scheduling).
- Simplified screens still let experts reach the detail (Details, Settings, Advanced).

**Decision rules**

- If the user must decide, they decide with the agent’s recommendation already made.
- Money, rights and publishing stay human decisions, however complex the rest.

**Do:** agents write the shot list; the owner approves. **Don’t:** ask the owner to brief the photographer from scratch.

**In Openapp:** briefs, matching, scheduling, reporting, goal targets.

**Test:** count user inputs per outcome; compare with what agents could pre-fill.

**Related:** L14, L28, C01 · [Source](https://lawsofux.com/teslers-law/)

### L22 Postel’s Law

**Rule.** Be liberal in what you accept from people and conservative in what you send back.

**Takeaways**

- Accept many input forms and fix small mistakes quietly.
- Output must be clear, consistent and predictable.
- Anticipate odd input instead of rejecting it.

**Checks**

- The input box takes a link, handle, file, photo, voice note or one line, and tolerates typos.
- Forms accept common formats (phone, dates, money with or without £) and normalise them.
- Errors suggest a fix, never just ‘invalid’.
- Outputs (reports, receipts, briefs) use one fixed format.

**Decision rules**

- If input can be understood, accept it and confirm what was understood.
- If it can’t, ask one clear question (as in 1.3 ‘Is this your business?’).

**Do:** ‘thecafe.co’ → ‘Did you mean thecafe.co.uk?’. **Don’t:** reject an input because of format.

**In Openapp:** front door input, Ask panel, Add a Space, uploads, provider deliveries.

**Test:** feed messy inputs (typos, partial links, photos of menus) and log failures.

**Related:** L20, A09, E05 · [Source](https://lawsofux.com/postels-law/)

### L23 Paradox of the Active User

**Rule.** People don’t read manuals; they start using the product straight away.

**Takeaways**

- Guidance must appear inside the product at the moment it’s needed.
- Tours and long onboarding get skipped.
- Every screen must make sense to someone who read nothing.

**Checks**

- No screen relies on a help page or tour to be usable.
- Hints are inline, short (up to 10 words), and appear where the decision is.
- Empty states teach by giving one useful first action.

**Decision rules**

- If a tester asks ‘what does this do?’, fix the screen, not the help.
- Teach a concept the first time it appears, then never again.

**Do:** empty Results: ‘Your first numbers show after 7 days of running.’ **Don’t:** a 5-step product tour before first value.

**In Openapp:** first visit (4.0), empty states, autonomy dial, credits.

**Test:** give testers a task with no intro; count questions asked.

**Related:** L17, L18, E01 · [Source](https://lawsofux.com/paradox-of-the-active-user/)

## Motivation and feeling (L24-L27)

### L24 Goal-Gradient Effect · Core

**Rule.** People put in more effort the closer they get to a goal.

**Takeaways**

- Showing progress motivates people to finish.
- Starting with some progress already made (endowed progress) speeds people up, but only when that progress is real.
- Short, visible milestones beat one far-off target.

**Checks**

- Every goal, playbook and multi-step flow shows progress (bar, step count or checkmarks).
- Progress counts only real completed work; nothing is pre-filled to look further along than it is.
- Long goals show the next milestone, not only the final target.

**Decision rules**

- If agents really did a step (found the listing, read reviews), show it as done.
- Never fake a completed step to motivate; R20 applies.

**Do:** ‘Steps · 2 of 4 done’; ‘18 of 40, on track for 2 Mar’. **Don’t:** a progress bar that starts at 20% for nothing.

**In Openapp:** goal cards, onboarding steps, playbook steps, provider deliveries.

**Test:** compare completion rates with and without visible progress.

**Related:** L25, L04, L26 · [Source](https://lawsofux.com/goal-gradient-effect/)

### L25 Zeigarnik Effect

**Rule.** People remember unfinished or interrupted tasks better than finished ones.

**Takeaways**

- Clear signs of unfinished work invite people back.
- Breaking work into visible parts helps people return to it.
- Too many open loops cause stress; show them calmly.

**Checks**

- Open items show as counts (nav badges, ‘Needs your yes · 3’) and in one place (Steps inbox).
- Leaving mid-flow saves state and offers ‘Pick up where you left off’.
- Reminders are batched (daily digest), not one ping per item.

**Decision rules**

- One open item → show it on Today. Many → show the count and the most valuable one.
- Nothing open → say so plainly (‘Nothing needs you today’).

**Do:** the quiet-week state ends open loops calmly. **Don’t:** red badges on every nav item.

**In Openapp:** Today, Steps inbox, nav badges, Alerts, digest emails.

**Test:** return rate after an unfinished session; stress rating in interviews.

**Related:** L24, L13, L08 · [Source](https://lawsofux.com/zeigarnik-effect/)

### L26 Peak-End Rule

**Rule.** People judge an experience mostly by how it felt at its most intense moment and at its end.

**Takeaways**

- Design the peak moments and the ending on purpose.
- Negative moments weigh more than positive ones, so problems need extra care.
- A good ending can lift the memory of the whole flow.

**Checks (flow level)**

- Each flow names its peak moment and its end moment.
- The peak has a small, calm celebration (motion, a clear number) as listed in the key moments.
- Each flow ends with the result, a thank-you, and the next move.
- Problem moments (refund, failure) end with a clear fix and reassurance.

**Decision rules**

- Spend design effort first on the peak and the end of each flow.
- After a negative moment, always show what happens to the money and what to do next.

**Do:** Output review ends ‘Posted · first results Friday’. **Don’t:** Pay ends on a plain ‘Success’ with nowhere to go.

**In Openapp:** first recommendations (3.2), first approval, photos posted, first Result, payout landed.

**Test:** after a test, ask testers which moment they remember most and how it ended.

**Related:** L06, L15, L24 · [Source](https://lawsofux.com/peak-end-rule/)

### L27 Flow

**Rule.** People reach deep, enjoyable focus when the task’s challenge matches their skill and nothing breaks their concentration.

**Takeaways**

- Give clear goals and immediate feedback.
- Remove friction and interruptions during the task.
- Too hard causes stress; too easy causes boredom.

**Checks (flow level)**

- A user can finish a core task without leaving it (approve, pay, pick photos in one path).
- Pop-ups and modals appear only when a decision truly needs one.
- Feedback follows each action straight away (L20).

**Decision rules**

- Interrupt only for money, safety or a blocking error.
- Ideas and tips wait for the digest, never mid-task.

**Do:** Step → Pay → back to Today in one path. **Don’t:** a new-ideas modal during an approval.

**In Openapp:** approval path, onboarding, Output review, provider Deliver.

**Test:** count interruptions and context switches per task in a recorded session.

**Related:** L20, L14, L25 · [Source](https://lawsofux.com/flow/)

## Product and system (L28-L30)

### L28 Occam’s Razor

**Rule.** When two options work equally well, choose the one with the fewest assumptions: the simplest.

**Takeaways**

- The best way to cut complexity is not to add it in the first place.
- A design is finished when nothing else can be removed without losing value.
- Every element must earn its place.

**Checks**

- For each section, the question ‘what breaks if we remove this?’ has a real answer.
- No two screens or components do the same job.
- Each flow uses the fewest screens that still keep decisions clear.

**Decision rules**

- Two similar components → merge into one with variants.
- A section with no user decision or key info → move it one level down or remove it.

**Do:** one approval card used everywhere. **Don’t:** separate ‘Needs your yes’, ‘Steps waiting’ and ‘Alerts’ lists that show the same items differently.

**In Openapp:** Today vs Steps inbox vs Alerts, Goals hub vs Board, Profile vs Settings.

**Test:** remove the element in the prototype; if task success doesn’t drop, keep it removed.

**Related:** L14, L21, L05 · [Source](https://lawsofux.com/occams-razor/)

### L29 Pareto Principle

**Rule.** Roughly 80% of the effects come from 20% of the causes.

**Takeaways**

- A few features carry most of the value; put them first.
- A few issues cause most of the pain; fix those first.
- Use real data to find the 20%.

**Checks**

- Each screen’s main area shows the 20% of actions used most (approve, next best move, results).
- Rare features sit one level down (Settings, More, Details).
- Audit findings are fixed in order of impact (High severity first).

**Decision rules**

- Default view = what most users need most of the time; power views (Board, Timeline, Map) are optional.
- Prioritise flows by usage and money: Onboarding, Today, Approvals first.

**Do:** Today shows approvals and the next move. **Don’t:** put Growth map on the home screen.

**In Openapp:** Today, nav order, audit round order.

**Test:** after launch, check analytics for the 20% of actions that make 80% of usage, and re-rank.

**Related:** L15, L10, L28 · [Source](https://lawsofux.com/pareto-principle/)

### L30 Parkinson’s Law

**Rule.** Any task will expand to fill the time available for it.

**Takeaways**

- Set clear, short time expectations for tasks.
- Shorten tasks below what users expect, so the product feels fast.
- Autofill and defaults cut the time a task takes.

**Checks**

- Each task that takes user time shows how long it takes (‘about 10 seconds’, ‘2 minutes’).
- Agent jobs show an end time or ETA (‘Photos in 48 hours’).
- Goals and steps have dates; nothing open-ended without a next date.

**Decision rules**

- If a task takes longer than its promise in tests, shorten the task or fix the promise.
- Every open item has a due date or a review date.

**Do:** ‘Free, no account, about 10 seconds’. **Don’t:** open-ended onboarding with no sense of length.

**In Openapp:** onboarding, approvals, provider deadlines, goal targets.

**Test:** compare promised time with measured time for each task.

**Related:** L20, L24, L14 · [Source](https://lawsofux.com/parkinsons-law/)
