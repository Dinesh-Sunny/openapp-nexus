<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/openapp-logo-dark-crisp.svg">
  <img src="public/brand/openapp-logo-crisp.svg" alt="Openapp" width="340">
</picture>

### From seeing an opportunity to doing something about it.

Openapp finds the competitions, grants, credits, paid work and ways to earn that fit you, then a team of AI agents on **Fireworks** helps you do the work. You stay in charge: nothing is sent, spent, posted or submitted until you say yes.

[![Fireworks Ultra-fast Buildathon](https://img.shields.io/badge/Fireworks%20Ultra--fast%20Buildathon-Startup%20track-6720FF)](https://ultra-fast-buildathon.fireworks.ai)
[![Built on Fireworks Nexus](https://img.shields.io/badge/Built%20on-Fireworks%20Nexus%20Auto-6720FF)](https://fireworks.ai)
[![14 live models](https://img.shields.io/badge/Agent%20models-14%20live%20on%20Fireworks-0066FF)](src/lib/ai/catalog.ts)
[![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](tsconfig.json)
[![Postgres](https://img.shields.io/badge/Neon-Postgres%2017%20%2B%20pgvector-00E599?logo=postgresql&logoColor=white)](src/db/schema)
[![MCP](https://img.shields.io/badge/MCP-14%20tools%20at%20%2Fapi%2Fmcp-111111)](src/features/mcp/server/tools.ts)
[![Tests](https://img.shields.io/badge/tests-162%20passing%2C%205%20skipped-2EA44F)](#-testing-and-evaluation)
[![Data](https://img.shields.io/badge/real%20data-1%2C871%20opportunities-E0117F)](data/explore)
[![Live](https://img.shields.io/badge/live-openapp.ai-2EA44F)](https://openapp.ai)
[![Demo video](https://img.shields.io/badge/%E2%96%B6%20demo-video-E0117F)](https://ultra-fast-buildathon.fireworks.ai/api/project-demos/0acebd34-207e-4f7a-8e1e-41ff729300d0/horizontal)

[**Live app: openapp.ai**](https://openapp.ai) ·
[**Buildathon submission**](https://ultra-fast-buildathon.fireworks.ai/dashboard/submit) ·
[**▶ Demo video**](https://ultra-fast-buildathon.fireworks.ai/api/project-demos/0acebd34-207e-4f7a-8e1e-41ff729300d0/horizontal) ·
[**Judge quick path**](#-judge-quick-path) ·
[**Demo**](#-demo) ·
[**How it works**](#-how-it-works) ·
[**Fireworks Nexus**](#-how-fireworks-nexus-is-used) ·
[**Run it**](#-run-it-locally) ·
[**Evidence**](#-testing-and-evaluation) ·
[**Rubric map**](#-rubric-map-startup-track)

</div>

<p align="center"><img src="docs/screenshots/01-home.jpg" alt="Openapp home page: find what you can win, powered by Fireworks Nexus" width="900"></p>

> [!IMPORTANT]
> **Built for the Fireworks Ultra-fast Buildathon, Startup track (19-21 Dec 2026).** Solo build by Dinesh Potluru with Claude Code on **Fireworks Nexus Auto**. Every model call in the app runs on Fireworks. Nexus Account ID: `dineshiitb-ae-105oit`.

---

## 📑 Contents

<details open>
<summary>Show all sections</summary>

1. [Judge quick path](#-judge-quick-path)
2. [The problem](#-the-problem)
3. [Who it is for](#-who-it-is-for)
4. [The solution](#-the-solution)
5. [Why adopt it: the numbers](#-why-adopt-it-the-numbers)
6. [Demo](#-demo)
7. [Ways to earn and the marketplace](#-ways-to-earn-and-the-marketplace)
8. [How it works](#-how-it-works)
9. [The agent team](#-the-agent-team)
10. [How Fireworks Nexus is used](#-how-fireworks-nexus-is-used)
11. [Models and configuration](#-models-and-configuration)
12. [Features](#-features)
13. [Safety: agents prepare, you publish](#-safety-agents-prepare-you-publish)
14. [Failure cases we handle](#-failure-cases-we-handle)
15. [Architecture](#-architecture)
16. [Data model](#-data-model)
17. [Use Openapp from any AI tool (MCP)](#-use-openapp-from-any-ai-tool-mcp)
18. [Run it locally](#-run-it-locally)
19. [Testing and evaluation](#-testing-and-evaluation)
20. [Market readiness and business model](#-market-readiness-and-business-model)
21. [Rubric map (Startup track)](#-rubric-map-startup-track)
22. [Project structure](#-project-structure)
23. [Honest limits](#-honest-limits)
24. [Roadmap](#-roadmap)
25. [FAQ](#-faq)
26. [Credits and built-on](#-credits-and-built-on)

</details>

---

## ⚡ Judge quick path

| You want to check                        | Look here                                                                                    | Time   |
| ---------------------------------------- | -------------------------------------------------------------------------------------------- | ------ |
| What it is and why it matters            | [The problem](#-the-problem) and [Why adopt it](#-why-adopt-it-the-numbers)                  | 2 min  |
| Try it yourself                          | [openapp.ai](https://openapp.ai) (live)                                                      | 2 min  |
| That it works end to end                 | [Demo](#-demo) and the screenshots                                                           | 3 min  |
| How Fireworks Nexus is used              | [How Fireworks Nexus is used](#-how-fireworks-nexus-is-used) and [`src/lib/ai/`](src/lib/ai) | 2 min  |
| Engineering quality and failure handling | [Failure cases](#-failure-cases-we-handle), [Architecture](#-architecture)                   | 3 min  |
| Reproduce it                             | [Run it locally](#-run-it-locally), then `pnpm test` and `node scripts/explore/validate.ts`  | 10 min |
| Score against the rubric                 | [Rubric map](#-rubric-map-startup-track)                                                     | 1 min  |

---

## 🎯 The problem

Every day, someone posts a hackathon win, a grant, a first creator payout. And somewhere in the back of your mind you think: **could I do that too?**

You have the desire. Maybe even an idea. So you open Claude or ChatGPT and start asking. But the questions multiply. Where do I begin? Which of these is right for me? What actually works? How do I turn all these answers into something real?

You jump between tools and tabs, and you still don't know the next step. And when you do find something, it's a lot:

1. **It's scattered.** Prizes, grants, credits, bounties and paid work live on hundreds of different sites.
2. **Each one has its own rules.** Eligibility, deadlines, judging criteria. Reading them properly takes most of an hour.
3. **Then there's the actual work.** Research, a plan, a build, a write-up, a demo, often on top of a day job.

**The problem isn't a lack of ambition. It's the gap between wanting to start and knowing how to take action.**

## 👤 Who it is for

| User                                | Their job to be done                                     | What changes with Openapp                                                            |
| ----------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **Solo builders and indie hackers** | Win hackathons, bounties and prizes                      | Agents read the rules, plan to the rubric and draft the work                         |
| **Early-stage founders**            | Get grants, cloud credits and accelerator places         | One fit check across 1,871 real opportunities, then a ready-to-review application    |
| **Freelancers and job seekers**     | Find paid work that fits them                            | _Get hired_: matched jobs, a profile from their own links, messages drafted for them |
| **Creators**                        | Start earning streams (creator programs, revenue shares) | 30 checked earning streams with the steps to qualify                                 |

## 💡 The solution

Openapp helps you move from inspiration to action. Opportunities, AI agents and real people, in one place.

1. **Explore** what's out there: real opportunities, ways to earn and trends, each with its source, checked against you.
2. **Pick one and make it a Goal**, say "Win the Fireworks Ultra-fast Buildathon". Openapp reads the rules and writes down what winning actually takes.
3. **Get a plan.** Every task is tied to one of those criteria, with a date and an owner.
4. **Let the agents work.** Each agent has a role, instructions, skills, tools and a Fireworks model you choose. A Checker makes sure the work matches the brief and your rules.
5. **Stay in charge.** Anything that sends, spends, posts or submits waits for your yes. The goal isn't to hand over control. It's to give you more of it.

And when AI isn't the answer, bring in a real person through the marketplace.

---

## 📈 Why adopt it: the numbers

> [!NOTE]
> These are **estimates with their assumptions stated**, not measured user results. Openapp is pre-launch.

**Time saved per month for one active builder**

| Step                                   | By hand (assumption) | With Openapp                                              | Saved             |
| -------------------------------------- | -------------------- | --------------------------------------------------------- | ----------------- |
| Find and shortlist 20 opportunities    | 20 × 15 min = 5 h    | Explore with fit checks: about 20 min                     | ~4.7 h            |
| Read rules and check eligibility for 8 | 8 × 45 min = 6 h     | Success criteria drafted from the rules: about 5 min each | ~5.3 h            |
| Plan and draft 2 entries               | 2 × 8 h = 16 h       | Agents plan and draft, you review: about 3 h each         | ~10 h             |
| **Total**                              | **~27 h**            | **~7 h**                                                  | **~20 h a month** |

$$\text{value} \approx 20\ \text{h} \times \pounds 30/\text{h} = \pounds 600\ \text{a month, against a £29 Grow plan}$$

- **£30/h is my assumption** for a solo developer's time. At half that (£15/h) it is still about £300 a month, ten times the Grow plan. If Openapp only saved the 5 hours of searching, it would still pay for itself.
- **Who we start with:** solo builders who enter two or more hackathons or grant rounds a month. They feel the pain every week and are easy to reach in hackathon communities. Freelancers and creators come next, through the same agents.

**Measured vs estimated, so nothing is mixed up**

| Number                                                                                 | Measured or estimated | Where it comes from                                           |
| -------------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------- |
| 1,871 opportunities, 30 streams, 19 trends, 65 win posts                               | Measured              | Counted by `scripts/explore/validate.ts` from `data/explore/` |
| All 14 agent models + Nexus Auto answer (15/15); `gpt-oss-120b` failed and is excluded | Measured              | Live call per model, `scripts/check-models.mjs`               |
| 647M tokens, 96% cache hits, $7 spend                                                  | Measured              | My Nexus dashboard, 19-21 Dec                                 |
| $233 on Claude Opus 5.5                                                                | Estimated by Nexus    | Nexus Savings page                                            |
| ~20 hours a month saved                                                                | My estimate           | The table above, with its assumptions                         |
| Customer numbers                                                                       | None yet              | Pre-launch                                                    |

**Cost of the AI that does it.** Building this app on Fireworks Nexus over 19-21 Dec used about **647M tokens for $7**, against an estimated **$233** for the same work on Claude Opus 5.5, with a **96% cache hit rate**. That is why agents doing real work for £29 a month is viable.

```mermaid
xychart-beta
    title "Same build, same tokens: cost in USD (Nexus Savings page, 19-21 Dec)"
    x-axis ["Fireworks Nexus Auto", "Estimated on Claude Opus 5.5"]
    y-axis "USD" 0 --> 250
    bar [7, 233]
```

**Adoption barriers and how we lower them**

| Barrier                             | What Openapp does                                                                                                             |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| "I don't trust an AI to act for me" | Agents only prepare. Send, spend, post and submit need your yes, and that rule can't be removed                               |
| "AI makes things up"                | Every opportunity keeps its source link; agents cite sources; the Checker tests work against the real criteria                |
| "Another tool to learn"             | Plain-language Goals, and an MCP server so you can use Openapp from Claude Code, Cursor or any MCP client                     |
| "It will cost too much"             | Free plan with 50 credits a month (1,000 welcome credits) and no sign-in needed to try; Fireworks keeps the per-task cost low |

**Unit economics (from the code: [`src/lib/ai/pricing.ts`](src/lib/ai/pricing.ts), [`src/lib/credits.ts`](src/lib/credits.ts))**

- A credit sells for **£0.04** (250 for £10). Agent work is charged at **2x the Fireworks cost** of the tokens it used, metered per call, so AI usage carries a **50% gross margin** by design.
- Marketplace jobs: the worker keeps **100%**, the business pays a **10% fee** on top.
- Plans: Free (50 credits a month), Grow £29 (600), Pro £79 (2,000).

---

## 🎬 Demo

> [!TIP]
> **[Buildathon submission: Openapp, Startup track](https://ultra-fast-buildathon.fireworks.ai/dashboard/submit)**
>
> **[▶ Watch the demo video](https://ultra-fast-buildathon.fireworks.ai/api/project-demos/0acebd34-207e-4f7a-8e1e-41ff729300d0/horizontal)** - recorded by me, in my own voice, for the Buildathon submission. It walks through the problem, a real input in Studio, a Goal with its criteria and plan, the agent team and the Fireworks model menu, real failed runs with retry, the locked "never without my yes" rule, the Get hired marketplace and my Nexus usage.

|                                                                                                                                                                 |                                                                                                                                                     |
| :-------------------------------------------------------------------------------------------------------------------------------------------------------------: | :-------------------------------------------------------------------------------------------------------------------------------------------------: |
| <img src="docs/screenshots/02-explore.jpg" alt="Explore: real opportunities with fit checks" width="440"><br>**Explore** real opportunities, streams and trends |           <img src="docs/screenshots/03-studio.jpg" alt="Studio: ask in plain words" width="440"><br>**Studio**: say what you want to win           |
|    <img src="docs/screenshots/04-goal-overview.jpg" alt="Goal overview with success criteria" width="440"><br>**Goal**: success criteria from the real rules    | <img src="docs/screenshots/05-goal-tasks.jpg" alt="Plan of tasks given to agents" width="440"><br>**Plan**: Tasks tied to criteria, given to agents |
|                    <img src="docs/screenshots/06-agents.jpg" alt="Agent team map" width="440"><br>**Agents**: who is working, who needs you                     | <img src="docs/screenshots/07-model-menu.jpg" alt="Per-agent Fireworks model menu" width="440"><br>**Model menu**: pick a Fireworks model per agent |
|           <img src="docs/screenshots/08-activity.jpg" alt="Activity feed with undo" width="440"><br>**Activity**: every agent run and edit, with Undo           |        <img src="docs/screenshots/09-rules.jpg" alt="Rules for agents" width="440"><br>**Rules**: what agents must never do without your yes        |
|                          <img src="docs/screenshots/10-get-hired.jpg" alt="Get hired" width="440"><br>**Get hired**: matched paid work                          |            <img src="docs/screenshots/11-pricing.jpg" alt="Pricing and credits" width="440"><br>**Pricing**: credits and Stripe checkout            |

---

## 💷 Ways to earn and the marketplace

Winning a hackathon is only one way in. Some people want a steady side income, some want paid work, some need to hire help. So Openapp covers **four ways to earn**, and agents do the busywork on each:

| Way to earn                 | What it is                                                                                                                                                                                                                                                                | What the agents do                                                                                                                                                                      |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Win**                     | 1,871 live hackathons, competitions, grants, startup credits and prizes, each with its source                                                                                                                                                                             | Check fit, draft success criteria from the real rules, plan and build the entry                                                                                                         |
| **Earning streams**         | 30 checked ongoing streams: X Original Content Rewards, YouTube Partner Program, TikTok Creator Rewards, Substack and Patreon memberships, GitHub Sponsors, Algora and HackerOne bounties, Amazon Associates, Gumroad, App Store payouts, Upwork, Contra, Toptal and more | A "qualify then earn" Goal: a pre-built agent team works towards the stream's entry bar, then drafts the recurring work (posts, newsletters, listings) into an inbox for you to publish |
| **Get hired (marketplace)** | Paid work from real businesses and people you can hire, with jobs, offers, messages and earnings                                                                                                                                                                          | Read your links into a Fit profile, match you to jobs, draft applications and replies                                                                                                   |
| **Hire**                    | Post a job, get matched with people, send an offer                                                                                                                                                                                                                        | Shortlist matches and draft the brief                                                                                                                                                   |

**How the marketplace earns money, fairly:** the person doing the work keeps **100% of their price**; the business pays it **plus a 10% Openapp fee** (shown before they pay). On top of that, agent work is paid in **credits** (Free, Grow £29, Pro £79, top-ups). Agents never publish, apply, pay or post for you: every one of those steps waits for your yes.

```mermaid
flowchart LR
    You([You]) --> W[Win<br/>1,871 opportunities]
    You --> S[Earning streams<br/>30 programs]
    You --> G[Get hired<br/>paid jobs]
    Biz([Businesses]) --> H[Hire<br/>post a job]
    H --> G
    W & S & G --> A{{Agent team<br/>on Fireworks}}
    A --> D[Drafts, entries,<br/>applications]
    D --> Y{Your yes}
    Y --> Out([Submitted, published,<br/>applied, paid])
    G -. price + 10% fee .-> Biz
```

---

## 🧭 How it works

```mermaid
flowchart LR
    A([You: 'I want to win X']) --> B[Explore<br/>1,871 real opportunities<br/>30 earning streams]
    B -->|fit check| C[Goal]
    C --> D[Success criteria<br/>from the real rules]
    D --> E[Plan: Tasks<br/>each tied to a criterion]
    E --> F{{Agent team on<br/>Fireworks Nexus}}
    F --> G[Outputs: research,<br/>build notes, drafts]
    G --> H[Checker: test against<br/>criteria and your Rules]
    H -->|fails| F
    H -->|passes| I{Your yes?}
    I -->|approve| J([Submit / send / post])
    I -->|change| F
```

### One Task, end to end

```mermaid
sequenceDiagram
    autonumber
    actor U as You
    participant W as Goal workroom
    participant P as Planner agent
    participant A as Task agent (your chosen model)
    participant FW as Fireworks
    participant C as Checker agent
    U->>W: Start Goal "Win the buildathon"
    W->>FW: Draft success criteria from the rules (GLM 5.3 Flash)
    W->>P: Plan Tasks against the criteria
    P->>FW: DeepSeek V4.1 Flash
    P-->>W: Tasks, owners, due dates
    U->>W: Run "Write the README"
    W->>A: Task brief + agent instructions + model
    A->>FW: Chat completion (model picked in the menu)
    A-->>W: Output + steps + cost
    W->>C: Check output against the criterion
    C->>FW: DeepSeek V4.1 Flash
    C-->>W: Pass, or what is missing
    W-->>U: "Needs you": review and approve
```

### Goal states

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Planned: criteria + plan ready
    Planned --> Running: agents start Tasks
    Running --> NeedsYou: output ready or approval needed
    NeedsYou --> Running: you ask for changes
    NeedsYou --> Done: you approve and submit
    Running --> Stopped: you stop it
    Stopped --> Running: resume from last checkpoint
    Done --> [*]
```

---

## 🤖 The agent team

Each Goal gets its own team. You can rename agents, change their instructions, speed (fast or thorough) and **Fireworks model**, and add your own.

| Agent          | Job                                                                                         | Default model       |
| -------------- | ------------------------------------------------------------------------------------------- | ------------------- |
| **Main agent** | Answers you in chat beside every page and proposes changes; nothing changes without your OK | GLM 5.3 Flash       |
| **Planner**    | Turns what winning takes into a to-do list tied to the criteria                             | DeepSeek V4.1 Flash |
| **Scout**      | Researches the rules, format, judges and past winners, with sources                         | GLM 5.3 Flash       |
| **Ideator**    | Proposes the approach and the angle                                                         | GLM 5.3 Flash       |
| **Creator**    | Builds the deliverable: write-ups, plans, drafts                                            | GLM 5.3 Flash       |
| **Checker**    | Tests each output against its criterion and your Rules before it reaches you                | DeepSeek V4.1 Flash |

Agents are built on **LangChain Deep Agents (JS)** and **LangGraph**, using `ChatOpenAI` pointed at the Fireworks OpenAI-compatible endpoint.

---

## 🔥 How Fireworks Nexus is used

Fireworks is used in two ways: **to build Openapp** and **inside Openapp**.

### 1. Building Openapp on Nexus

I connected Claude Code to **Nexus Auto** and kept a second session running on my Mac. It became the hands-on builder next to my main chat.

The task I'm proudest of is the data behind Explore. I didn't want sample data. So the Nexus session went through the official pages for hackathons, grants, cloud credits and creator programs, checked each one against its rules and deadline, and kept the source link and a short quote as proof. That's where the **1,871 live opportunities, 30 ways to earn and 19 trends from 65 real win posts** come from ([`data/explore/`](data/explore)). A small script ([`scripts/explore/validate.ts`](scripts/explore/validate.ts)) checks every record again, and on the last day it caught 7 events that had just closed.

The same session ran the builds and tests, handled the Neon database migrations (always after a backup branch), and tried every Fireworks model before I let the agents use it. 14 worked. One returned 404, so it's not in the menu.

From my Nexus dashboard (measured, not estimated, except where it says so):

| Nexus metric (19-21 Dec 2026)     | Value                                                   |
| --------------------------------- | ------------------------------------------------------- |
| Tokens                            | **646.98M**                                             |
| Cache hit rate                    | **96%**                                                 |
| Spend                             | **$7**                                                  |
| Estimated cost on Claude Opus 5.5 | **$233** ($226 saved)                                   |
| Models Nexus routed to            | mostly DeepSeek V4.1 Flash, plus GLM 5.3 Flash and Kimi |

> [!NOTE]
> Screenshots of Nexus **Analytics → Usage** and **Savings** with the Account ID visible are in the private part of the submission, as the rules ask (they show account details, so they are not in this public repo). The token, cache and spend numbers above are copied from those screens; the $233 is Nexus's own estimate, not my calculation.

### 2. Inside Openapp: every model call runs on Fireworks

| Step                         | What it does                                       | Model (default)                                  |
| ---------------------------- | -------------------------------------------------- | ------------------------------------------------ |
| `profile`, `resolve`, `idea` | Reads your links into a Fit profile, routes Spaces | `glm-5p3-flash` (fallback router `kimi-k3-fast`) |
| `plan`                       | Writes the plan of Tasks                           | `deepseek-v4p1-flash`                            |
| `task`                       | An agent doing one Task                            | your pick per agent, default `glm-5p3-flash`     |
| `assistant`                  | The Main agent in chat, with read tools            | `glm-5p3-flash`                                  |
| `check`, `match`             | Checks outputs, matches people to work             | `deepseek-v4p1-flash`                            |
| `embed`                      | Search over opportunities and knowledge (768-dim)  | `qwen3-embedding-8b`                             |
| `rerank`                     | Reranks search results                             | `qwen3-reranker-8b`                              |

---

### 3. When people use Openapp

Once Openapp is live, **every user's agents run on Fireworks**. When someone starts a Goal, the plan, each agent's Task run, the Checker, search and reranking all call Fireworks models through `https://api.fireworks.ai/inference/v1` with Openapp's key. Users never need their own AI key: each run's token use (including cached input tokens) is metered by `src/lib/ai/meter.ts` and charged in Openapp credits.

**Nexus Auto for app traffic.** Nexus Auto is reachable from apps, not only coding agents: the same base URL with the model id `auto` routes each call to the cheapest model that can do the turn, and the response reports the model that actually served it. Openapp already lets you point any step at it with no code change, for example `FIREWORKS_MODEL_TASK=auto` (see [`src/lib/ai/models.ts`](src/lib/ai/models.ts)). Tested on 21 Dec 2026: a call with `model: "auto"` returned HTTP 200 and was served by `deepseek-v4p1-flash-1214-ultrafast` for about $0.00002. Adding "Auto (Nexus)" as the default choice in the agent model menu is the first item on the plan below.

### 4. Fireworks features: what we use and what comes next

| Fireworks feature                                                                  | Status in Openapp | Where / how                                                                                                                                                                          |
| ---------------------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Nexus Auto** for building (Claude Code)                                          | ✅ Used           | The whole build: ~647M tokens, 96% cache hits, $7 vs ~$233 estimated on Claude Opus 5.5                                                                                              |
| **Serverless chat models** (GLM, DeepSeek, Kimi, Qwen, MiniMax, Nemotron, Hunyuan) | ✅ Used           | 14 live-tested models in [`catalog.ts`](src/lib/ai/catalog.ts); a model menu per agent                                                                                               |
| **OpenAI-compatible API**                                                          | ✅ Used           | `ChatOpenAI` (LangChain) pointed at Fireworks in [`client.ts`](src/lib/ai/client.ts)                                                                                                 |
| **Tool / function calling**                                                        | ✅ Used           | Deep Agents call tools (search, read, write) through Fireworks models                                                                                                                |
| **Structured output (JSON schema)**                                                | ✅ Used           | `withStructuredOutput` for Fit profiles and agent crews ([`fit/server/read.ts`](src/features/fit/server/read.ts), [`workroom/server/crew.ts`](src/features/workroom/server/crew.ts)) |
| **Embeddings** (`qwen3-embedding-8b`, 768-dim)                                     | ✅ Used           | Vector search over opportunities and knowledge (pgvector)                                                                                                                            |
| **Reranking** (`qwen3-reranker-8b`)                                                | ✅ Used           | Reranks search results ([`playbooks/server/rank.ts`](src/features/playbooks/server/rank.ts))                                                                                         |
| **Routers** (`kimi-k3-fast`)                                                       | ✅ Used           | Fallback for the profile step                                                                                                                                                        |
| **Prompt caching** (cached input tokens)                                           | ✅ Used           | Cached tokens are read from usage and metered separately                                                                                                                             |
| **Streaming with usage**                                                           | ✅ Used           | `streamUsage` on chat calls so every run records its token cost                                                                                                                      |
| **Nexus Auto (`auto`) for app traffic**                                            | 🟡 Config-ready   | Any step can use `FIREWORKS_MODEL_<STEP>=auto` today; next: make "Auto (Nexus)" the default in the model menu                                                                        |
| **Usage-savings API** (`usageSavings:query`)                                       | 🔜 Planned        | Show each user what their agents cost on Fireworks vs a frontier model, per Goal                                                                                                     |
| **Spend limits** (account, group, per-user caps)                                   | 🔜 Planned        | A hard cap behind Openapp credits so no user can overspend                                                                                                                           |
| **Batch inference**                                                                | 🔜 Planned        | Nightly re-check of all 1,871 opportunities and deadlines at batch prices                                                                                                            |
| **Fine-tuning (SFT / RFT)**                                                        | 🔜 Planned        | Train a small "Checker" model on approved vs rejected outputs to judge against rubrics                                                                                               |
| **Vision models**                                                                  | 🔜 Planned        | Read event posters, rule PDFs and screenshots of past winners                                                                                                                        |
| **Speech-to-text**                                                                 | 🔜 Planned        | Voice Goals in Studio on Fireworks instead of the browser's speech API                                                                                                               |
| **Image generation (FLUX)**                                                        | 🔜 Planned        | Cover images and social posts for entries, still behind the owner's yes                                                                                                              |
| **On-demand deployments**                                                          | 🔜 Planned        | Dedicated capacity for the busiest model once traffic is steady                                                                                                                      |
| **US / regional endpoints**                                                        | 🔜 Planned        | `us.api.fireworks.ai` for customers who need US data residency                                                                                                                       |

> [!NOTE]
> ✅ = in the code today. 🟡 = works through configuration, not yet the default. 🔜 = planned, not built yet.

---

## ⚙️ Models and configuration

<details>
<summary><b>The 14 agent models in the model menu (all live-tested on 21 Dec 2026)</b></summary>

| Tier         | Models                                                                                                                            |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| **Fast**     | GLM 5.3 Flash, DeepSeek V4.1 Flash, DeepSeek V4.1 Flash 1214, MiniMax M3.1 Flash, Hunyuan 4 Flash, Nemotron Lightning 3.5 30B A3B |
| **Balanced** | MiniMax M3, Nemotron 3 Ultra (NVFP4), MiniMax M4, GLM 5.3                                                                         |
| **Capable**  | Qwen 4 Max, Qwen 3.8 Max, Kimi K3.1 Pro, Kimi K3                                                                                  |

Source of truth: [`src/lib/ai/catalog.ts`](src/lib/ai/catalog.ts) (ids, maker, tier, cost level) and [`src/lib/ai/pricing.ts`](src/lib/ai/pricing.ts) (per-token prices from the Fireworks pricing page). `gpt-oss-120b` returned 404 in our test and is excluded.

</details>

- **One place for model ids:** [`src/lib/ai/models.ts`](src/lib/ai/models.ts). Override any step with an env var, for example `FIREWORKS_MODEL_PLAN=accounts/fireworks/models/kimi-k3`.
- **Per-agent choice:** the model picked in an agent's menu is validated (`isAgentModel`) and sent with every Task run, so the run really uses it.
- **Every run records** the serving model, steps, time and cost, shown in Activity and Runs.

---

## ✨ Features

- [x] **Explore**: 1,871 opportunities, 30 earning streams, 19 trends, filters, fit checks, source links
- [x] **Studio**: say what you want in plain words; voice input
- [x] **Goals** with success criteria drafted from the real rules, and duplicate-Goal protection
- [x] **Plan of Tasks** tied to criteria, in list, board, lanes, criteria and timeline views
- [x] **Agent team** per Goal: instructions, speed and a **Fireworks model menu** per agent
- [x] **Agent runs** with steps, cost, retry, stop and full trace
- [x] **Checker** tests outputs against criteria and your Rules
- [x] **Activity** feed of agent runs and your edits, with **Undo**
- [x] **Memory**: what agents learned about you and this Goal; edit, pause or forget it
- [x] **Rules**: Do and Don't rules for agents; the safety rule is locked
- [x] **Get hired marketplace**: profile from your links, matched jobs and people, offers, messages and earnings; workers keep 100%, businesses pay a 10% fee
- [x] **Earning streams**: 30 programs with qualify-then-earn agent teams and a drafts inbox
- [x] **Credits and pricing**: Free, Grow and Pro plans, top-ups, **Stripe** checkout and portal
- [x] **Email-code sign-in** (Better Auth + Resend)
- [x] **MCP server** with 14 tools and API keys
- [x] **Light and dark** themes, keyboard-friendly, responsive

---

## 🛡️ Safety: agents prepare, you publish

> [!CAUTION]
> Agents never send, spend, post or submit on their own. This is enforced in code, not only in the prompt.

- **Approvals:** actions that reach other people or money create an Approval you must accept.
- **Locked rule:** "Don't send, spend, post or submit without my yes" is an Openapp safety rule; you can add rules but not remove this one.
- **Sources:** opportunities keep their source URL and evidence quote; agents are told to cite.
- **Link reading is guarded:** fetching your profile links blocks private and local network addresses (`ipaddr.js`) to prevent server-side request forgery.
- **Secrets stay server-side:** API keys live in `.env.local`; the MCP server injects identity server-side and never passes secrets through the model.
- **Security headers:** HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`; no `X-Powered-By`.

## 🧯 Failure cases we handle

| What can go wrong                             | What Openapp does                                                                                                                                              |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A Fireworks model is down or returns an error | The step falls back (profile uses a router fallback; ranking has an offline fallback recorded as `offline-ranking`) and the run shows the error with **Retry** |
| A model id is retired                         | Models are validated against the live-tested catalog; unknown ids fall back to the step default                                                                |
| An agent output misses the brief              | The **Checker** fails it and says what is missing, before it reaches you                                                                                       |
| An agent runs too long or goes wrong          | **Stop** a run; resume from the last checkpoint; gated steps need a fresh Approval                                                                             |
| A deadline is in the past or data is stale    | `scripts/explore/validate.ts` rejects past deadlines, duplicate URLs and missing evidence                                                                      |
| Sign-in email fails to send                   | The error is shown instead of a false "code sent"                                                                                                              |
| You create the same Goal twice                | Duplicate Goals are blocked                                                                                                                                    |
| A page crashes                                | Per-area error screens with **Try again**, a global error screen and a branded 404                                                                             |

---

## 🏗️ Architecture

```mermaid
flowchart TB
    subgraph Client["Browser - Next.js 16 App Router, React 19"]
        UI[Explore · Studio · Goal workroom · Get hired · Pricing]
        Chat[assistant-ui chat beside every page]
    end
    subgraph Server["Next.js server - Route Handlers (contract-first, OpenAPI 3.1)"]
        API[147 API paths<br/>docs/api/openapi.yaml]
        Agents[Deep Agents + LangGraph<br/>Planner · Scout · Ideator · Creator · Checker]
        MCP[MCP server /api/mcp<br/>14 tools, API-key auth]
        Auth[Better Auth<br/>email code]
        Bill[Credits ledger + Stripe]
    end
    subgraph Fireworks["Fireworks AI"]
        Chatm[Chat models<br/>GLM · DeepSeek · Kimi · Qwen · MiniMax · Nemotron · Hunyuan]
        Emb[qwen3-embedding-8b]
        Rr[qwen3-reranker-8b]
    end
    DB[(Neon Postgres 17<br/>+ pgvector, Drizzle)]
    Resend[Resend email]
    Stripe[Stripe]
    UI --> API
    Chat --> API
    API --> Agents --> Chatm
    API --> Emb
    API --> Rr
    API --> DB
    MCP --> API
    Auth --> Resend
    Bill --> Stripe
    Auth --> DB
    Bill --> DB
    Ext([Claude Code · Cursor · any MCP client]) --> MCP
```

| Layer    | Choice                                                                                                     | Why                                               |
| -------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| App      | Next.js 16 (Turbopack), React 19, TypeScript strict                                                        | One app for UI and API; typed routes              |
| Contract | OpenAPI 3.1 in [`docs/api/openapi.yaml`](docs/api/openapi.yaml), types generated with `openapi-typescript` | The API is designed before code                   |
| Agents   | LangChain Deep Agents (JS), LangGraph                                                                      | Planning, sub-agents and tools out of the box     |
| Models   | Fireworks (OpenAI-compatible API)                                                                          | Fast, cheap, many open models to choose per agent |
| Data     | Neon Postgres 17 + pgvector, Drizzle ORM, 17 migrations                                                    | Typed schema, vector search, branchable backups   |
| Auth     | Better Auth + Resend                                                                                       | Passwordless email code                           |
| Payments | Stripe Checkout and Customer Portal, GBP                                                                   | Credits and plans                                 |
| UI       | shadcn/ui on Base UI, Tailwind CSS 4, assistant-ui                                                         | Accessible components, chat UI                    |
| Quality  | Biome, `node --test`, design-token lint                                                                    | Fast checks                                       |

## 🗂️ Data model

```mermaid
erDiagram
    SPACE ||--o{ GOAL : has
    GOAL ||--o{ CRITERION : "success criteria"
    GOAL ||--o{ TASK : plan
    CRITERION ||--o{ TASK : "tested by"
    TASK ||--o{ AGENT_RUN : runs
    AGENT_RUN ||--o{ OUTPUT : produces
    GOAL ||--o{ APPROVAL : "needs your yes"
    USER ||--o{ SPACE : owns
    USER ||--|| FIT_PROFILE : has
    USER ||--o{ CREDIT_ENTRY : ledger
    USER ||--o{ API_KEY : "for MCP"
    OPPORTUNITY }o--o{ GOAL : "started from"
    GOAL ||--o{ KNOWLEDGE_ITEM : "memory and notes"
    USER ||--o| TALENT_PROFILE : "get hired"
    JOB_POST ||--o{ JOB_APPLICATION : receives
    TALENT_PROFILE ||--o{ JOB_APPLICATION : sends
    USER ||--o{ HIRE_OFFER : "hire people"
    USER ||--o{ CONVERSATION : messages
    CONVERSATION ||--o{ MESSAGE : has
```

Rules, agent settings and the to-do views live in each Goal's Workroom. Explore data (opportunities, streams, trends) is versioned JSON in [`data/explore/`](data/explore). Full schema: [`src/db/schema/`](src/db/schema), with 17 migrations in [`drizzle/`](drizzle).

---

## 🔌 Use Openapp from any AI tool (MCP)

Openapp is an MCP server at **`/api/mcp`** (Streamable HTTP, API-key auth). Create a key in the app under _Use Openapp in AI tools_.

```json
{
  "mcpServers": {
    "openapp": {
      "url": "https://openapp.ai/api/mcp",
      "headers": { "Authorization": "Bearer <your Openapp API key>" }
    }
  }
}
```

<details>
<summary><b>The 14 tools</b></summary>

| Tool                                                             | What it does                                    |
| ---------------------------------------------------------------- | ----------------------------------------------- |
| `openapp_whoami`                                                 | Who the key belongs to and credits left         |
| `openapp_search_opportunities`                                   | Search Explore with filters                     |
| `openapp_get_opportunity`                                        | One opportunity with rules and source           |
| `openapp_get_profile` / `openapp_update_profile`                 | Read or update your Fit profile                 |
| `openapp_start_goal` / `openapp_list_goals` / `openapp_get_goal` | Start and read Goals                            |
| `openapp_plan_goal`                                              | Make the plan of Tasks                          |
| `openapp_run_task`                                               | Run one Task with its agent                     |
| `openapp_find_work` / `openapp_apply_job`                        | Find and apply to paid work                     |
| `openapp_messages` / `openapp_send_message`                      | Read and send messages (sending needs your yes) |

</details>

---

## 🚀 Run it locally

**Prerequisites:** Node.js 24+ (see `engines` in package.json), pnpm 10+, and either Docker (local Postgres) or a Neon Postgres 17 database. A Fireworks API key ([fireworks.ai](https://fireworks.ai)).

```sh
git clone https://github.com/Dinesh-Sunny/openapp-nexus.git
cd openapp-nexus
pnpm install
cp .env.example .env           # fill in the values below (Next.js and the db scripts both read .env)
pnpm db:up                     # local Postgres 17 + pgvector in Docker (skip if using Neon)
pnpm db:migrate
pnpm db:seed                   # demo data
pnpm dev                       # http://localhost:3000
```

<details>
<summary><b>Environment variables</b></summary>

| Variable                                     | Required           | What for                                                        |
| -------------------------------------------- | ------------------ | --------------------------------------------------------------- |
| `FIREWORKS_API_KEY`                          | ✅                 | Every model call                                                |
| `DATABASE_URL`                               | ✅                 | Pooled Postgres connection                                      |
| `DATABASE_URL_UNPOOLED`                      | ✅ for migrations  | Direct connection                                               |
| `BETTER_AUTH_SECRET`                         | ✅                 | Session signing                                                 |
| `RESEND_API_KEY`, `AUTH_EMAIL_FROM`          | for sign-in emails | Email codes (in dev the code is also printed to the server log) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | for payments       | Credits checkout                                                |
| `NEXT_PUBLIC_APP_URL`                        | in production      | Your real domain, for links, sitemaps and auth                  |
| `FIREWORKS_PLATFORM_API_KEY`                 | optional           | Fireworks platform calls                                        |
| `FIREWORKS_MODEL_<STEP>`                     | optional           | Override a step's model                                         |

</details>

| Task             | Command                                                                |
| ---------------- | ---------------------------------------------------------------------- |
| Dev server       | `pnpm dev`                                                             |
| Production build | `pnpm build` (or `pnpm build:local` next to a running dev server)      |
| Lint / format    | `pnpm lint` · `pnpm format`                                            |
| Type-check       | `pnpm typecheck`                                                       |
| Tests            | `pnpm test`                                                            |
| Everything       | `pnpm check`                                                           |
| Contract types   | `pnpm api:generate`                                                    |
| Bundle report    | `pnpm analyze`                                                         |
| Database         | `pnpm db:up` · `pnpm db:generate` · `pnpm db:migrate` · `pnpm db:seed` |

---

## 🧪 Testing and evaluation

Reproduce the evidence with these commands:

```sh
pnpm test                               # 167 unit and integration tests (162 pass, 5 skipped need live services)
node scripts/explore/validate.ts        # prints: explore data ok: 19 trends, 65 win posts, 1871 opportunities, 13 candidates, 30 streams
OPENAPP_TEST_LOGIN=1 pnpm dev &        # local only: enables the test sign-in the MCP check uses
node scripts/mcp-e2e.mjs http://localhost:3000   # real MCP SDK client signs in, makes an API key, calls every tool
node --env-file=.env scripts/check-models.mjs     # live-calls all 14 agent models + Nexus Auto, writes docs/evidence/models-live-test.json
pnpm typecheck && pnpm lint             # strict TypeScript + Biome
pnpm build                              # production build
```

| Check                             | Result on 21 Dec 2026                                                                         |
| --------------------------------- | --------------------------------------------------------------------------------------------- |
| Unit and integration tests        | **167 tests: 162 pass, 5 skipped, 0 failing**                                                 |
| TypeScript (strict, typed routes) | **0 errors**                                                                                  |
| Production build                  | **passes, 55 static pages, no warnings**                                                      |
| Explore data                      | **1,871 opportunities · 30 streams · 19 trends · 65 win posts**, all with source links        |
| Fireworks models in the menu      | **15/15 answered** (14 menu models + Nexus `auto`), see `docs/evidence/models-live-test.json` |
| Dead-click scan of every route    | **no buttons without a handler**                                                              |

---

## 📦 Market readiness and business model

> [!TIP]
> Openapp already has what a paying customer needs on day one: real data, sign-in, payments and an API.

- **Ready now:** email sign-in, credits ledger, Stripe checkout and portal, real data, an MCP server, security headers, SEO metadata, sitemap and robots, an install manifest.
- **Deployed:** on Vercel with Neon Postgres (London), at [openapp.ai](https://openapp.ai). On 21 Dec the domain was moved to the new app and is waiting for DNS verification; until that finishes, run it locally with the steps below. Production config is in [`next.config.ts`](next.config.ts); `NEXT_PUBLIC_APP_URL` sets the real domain for links, sitemap and sign-in.
- **Fits existing workflows:** use it in the browser, or from Claude Code, Cursor and other MCP tools.

| Plan   | Price                     | Credits                                            |
| ------ | ------------------------- | -------------------------------------------------- |
| Free   | £0                        | 50 a month + 1,000 welcome credits, up to 10 Goals |
| Grow   | £29 a month (£290 a year) | 600 a month                                        |
| Pro    | £79 a month (£790 a year) | 2,000 a month                                      |
| Top-up | £10                       | 250 credits, never expire                          |

Paid help from real people is priced at their price plus 10%.

```mermaid
pie showData
    title What Explore covers today
    "Opportunities" : 1871
    "Win posts behind trends" : 65
    "Earning streams" : 30
    "Trends" : 19
```

---

## ✅ Rubric map (Startup track)

| Criterion                                                                                                                 | Weight   | Where it is answered                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Business value**: clear user, valuable problem, reason to adopt, quantified benefit with assumptions, adoption barriers | 30%      | [Problem](#-the-problem) · [Who it is for](#-who-it-is-for) · [Numbers](#-why-adopt-it-the-numbers) · [Adoption barriers](#-why-adopt-it-the-numbers)                                              |
| **Market readiness**: fits startup workflows, how soon customers can use it, robustness                                   | 25%      | [Market readiness](#-market-readiness-and-business-model) · [MCP](#-use-openapp-from-any-ai-tool-mcp) · [Failure cases](#-failure-cases-we-handle) · [Safety](#-safety-agents-prepare-you-publish) |
| **Technical execution**: works end to end, fits the task, failure cases and limits, complexity with purpose               | 20%      | [How it works](#-how-it-works) · [Architecture](#-architecture) · [Testing](#-testing-and-evaluation) · [Honest limits](#-honest-limits)                                                           |
| **Presentation and demonstration**                                                                                        | 20%      | [Demo](#-demo) and the video on the submission                                                                                                                                                     |
| **Documentation**: repo, setup, dependencies, model and config details, access, reported outputs                          | 5%       | [Run it](#-run-it-locally) · [Models](#-models-and-configuration) · [Testing](#-testing-and-evaluation) · [Credits](#-credits-and-built-on)                                                        |
| **Proof of Nexus use**                                                                                                    | required | [How Fireworks Nexus is used](#-how-fireworks-nexus-is-used) and the screenshots on the submission                                                                                                 |

---

## 📁 Project structure

<details>
<summary>Show the tree</summary>

```text
openapp-nexus/
├─ data/explore/            # real opportunities, streams, trends, win posts (with sources)
├─ docs/
│  ├─ api/openapi.yaml      # the contract (OpenAPI 3.1), source of truth for the API
│  ├─ architecture/         # structure notes
│  └─ screenshots/          # README images
├─ scripts/
│  ├─ explore/              # ingest + validate the Explore data
│  └─ mcp-e2e.mjs           # end-to-end MCP test
├─ src/
│  ├─ app/                  # Next.js routes: (public) home, (app) product, api/
│  ├─ components/           # shell, brand, shared UI
│  ├─ db/schema/            # Drizzle schema (Postgres + pgvector)
│  ├─ features/
│  │  ├─ explore · trends · opportunities   # Explore
│  │  ├─ goal-plan · workroom               # Goals, criteria, plan, agents, runs
│  │  ├─ assistant                          # Main agent chat
│  │  ├─ get-hired · hire · providers       # paid work and people
│  │  ├─ billing                            # credits, plans, Stripe
│  │  └─ mcp                                # MCP server and tools
│  └─ lib/ai/               # models.ts, catalog.ts, pricing.ts, Fireworks client
└─ next.config.ts           # production config and security headers
```

</details>

---

## 🧱 Honest limits

> [!WARNING]
> What is not done yet, so judges don't have to guess.

- **Just launched, no users yet.** The app is deployed on Vercel; [openapp.ai](https://openapp.ai) points at it once DNS verification completes. There are no customer numbers yet.
- **Payments run in Stripe test mode.** Checkout, top-ups and the customer portal work end to end with test cards; switching to live keys is a config change.
- **Sign-in email domain:** sign-in codes are sent with Resend; until `openapp.ai` is verified there, codes may not arrive and the app shows the error instead of a false "sent".
- **The time-saved numbers are estimates** with stated assumptions, not measured from users.
- **Agents draft and prepare; they do not submit to third-party sites.** Submitting stays with you, by design.
- **React Compiler is off** until a few components that break the rules of hooks are fixed.
- **Client JavaScript is heavy** on app pages (about 2.7 MB uncompressed, mostly the chat library); lazy-loading the chat is next.

## 🗺️ Roadmap

```mermaid
gantt
    title Next steps
    dateFormat YYYY-MM-DD
    section Launch
    Verify openapp.ai email domain in Resend  :2026-12-22, 3d
    Private beta with 20 builders             :2026-12-26, 14d
    section Product
    Lazy-load chat, turn on React Compiler    :2026-12-22, 5d
    Auto-refresh Explore data daily           :2026-12-27, 7d
    Hand-off submit helpers per platform      :2027-01-05, 14d
    section Business
    Measure real hours saved per Goal         :2026-12-26, 21d
```

## ❓ FAQ

<details>
<summary><b>Does Openapp submit things for me?</b></summary>

No. Agents prepare everything up to the last step. Sending, spending, posting and submitting wait for your yes.
</details>

<details>
<summary><b>Where does the opportunity data come from?</b></summary>

From the organisers' official pages. Each record keeps its source URL and a short quote as evidence. `scripts/explore/validate.ts` checks them.
</details>

<details>
<summary><b>Can I choose the model?</b></summary>

Yes. Each agent has a model menu with 14 Fireworks models in three tiers, with a cost level for each. The run uses the model you picked.
</details>

<details>
<summary><b>Can I use it from Claude Code or Cursor?</b></summary>

Yes, through the MCP server at `/api/mcp` with an Openapp API key.
</details>

## 🙏 Credits and built-on

- **Built this week (19-21 Dec 2026)** in this repo: all app code, including Explore, the Goal workroom, agents, approvals, credits, Get hired and the MCP server.
- **From before the event** (see [`CREDITS.md`](CREDITS.md)): my Claude Code workflow kit in `.claude/`, the API contract, the domain model and a goal-loop spike.
- **APIs and services:** Fireworks AI, Neon, Better Auth, Resend, Stripe.
- **Libraries:** Next.js, React, LangChain Deep Agents, LangGraph, assistant-ui, shadcn/ui, Base UI, Tailwind CSS, Drizzle, Zod, Model Context Protocol SDK, Lobe Icons (MIT) for model logos. Some screens follow free AffectUI layouts, rebuilt as our own components.
- **Coding:** Claude Code on Fireworks Nexus Auto.

### How AI was used to build this (disclosure)

- **I decided and designed:** the product idea, the Goal → criteria → plan → agents → approval flow, the safety rule, the data rules for Explore (official source, short quote, future deadline), pricing and credits, and every screen.
- **Claude Code wrote most of the code** from my specs, in small steps. I reviewed each change, ran it in the browser and asked for fixes.
- **The Nexus session** gathered and checked the Explore data, ran builds, tests and migrations, and live-tested the models. Its data only goes in if `scripts/explore/validate.ts` passes.
- **I can explain and change any part of it**, and the tests, type checks and lint run before every push.

### Licence

The code is public so judges and builders can read and run it. It is not open-sourced yet (no licence file), so please ask before reusing it.

---

<div align="center">

AI is changing work. That can feel exciting, and it can feel frightening. We can't promise every idea will work, but we believe more people deserve a clearer path from seeing an opportunity to doing something about it. That's what we're building with Openapp.

**Built by [Dinesh Potluru](https://www.linkedin.com/in/dinesh-potluru-a967866a)** · [X @_dineshsunny](https://x.com/_dineshsunny) · Discord `dinesh.sunny18`

<sub>Fireworks Ultra-fast Buildathon 2026 · Startup track · Source available, all rights reserved.</sub>

</div>
