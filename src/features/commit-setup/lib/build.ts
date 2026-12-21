// Offline setup builder: writes the commit setup questions from the picked
// opportunities and the person's fit facts, with a recommended answer each.
// The model may reword it; this is also the fallback. Pure, no I/O.
import type { Schema } from "@/lib/api/index.ts";

export type Opportunity = Schema<"Opportunity">;
export type SetupQuestion = Schema<"SetupQuestion">;
export type SetupOption = Schema<"SetupOption">;
export type CommitSetup = Schema<"CommitSetup">;
type Facts = Schema<"FitFacts">;

export const OFFLINE_BUILDER = "offline-setup";
const DAY_MS = 86_400_000;

/** Spend limits for agent runs, in pence. The option id carries the amount. */
export const SPEND_OPTIONS = [
  { pence: 1000, hint: "Research and ideas only" },
  { pence: 2500, hint: "Enough for most Goals" },
  { pence: 6000, hint: "Heavy building and testing" },
] as const;

export const HOURS_OPTIONS = [
  {
    id: "h_4",
    hours: 4,
    label: "Under 5 hours",
    hint: "Light: one sharp Task",
  },
  { id: "h_8", hours: 8, label: "5 to 10 hours", hint: "Most solo entries" },
  { id: "h_15", hours: 15, label: "10 to 20 hours", hint: "Room to polish" },
  { id: "h_25", hours: 25, label: "20 hours or more", hint: "A full build" },
] as const;

const COMPETITION =
  /hackathon|competition|challenge|prize|kaggle|devpost|bowl/i;

export function daysLeft(
  deadline: string | undefined,
  now: number,
): number | null {
  if (!deadline) return null;
  return Math.max(0, Math.ceil((Date.parse(deadline) - now) / DAY_MS));
}

function earliestDeadline(items: Opportunity[]): string | undefined {
  return items
    .map((o) => o.deadline)
    .filter((d): d is string => Boolean(d))
    .sort()[0];
}

function isCompetition(items: Opportunity[]): boolean {
  return items.some((o) =>
    COMPETITION.test(`${o.title} ${o.sourceUrl} ${o.subcategory ?? ""}`),
  );
}

function factsQuestion(facts: Facts): SetupQuestion {
  const rows: Schema<"SetupFact">[] = [];
  if (facts.teamSize)
    rows.push({
      key: "teamSize",
      label: "You enter as",
      value: facts.teamSize === 1 ? "Solo" : `Team of ${facts.teamSize}`,
    });
  const where = [facts.city, facts.country].filter(Boolean).join(", ");
  if (where) rows.push({ key: "where", label: "Where", value: where });
  if (facts.age)
    rows.push({
      key: "age",
      label: "Age",
      value: facts.age >= 18 ? "18 or over" : `${facts.age}`,
    });
  if (facts.hasCompany !== undefined)
    rows.push({
      key: "company",
      label: "Company",
      value: facts.hasCompany ? "You run one" : "No company",
    });
  return {
    id: "fit",
    phase: "fit",
    kind: "facts",
    title: "Is this still you?",
    help: "From your Profile. If something is wrong, change it in Profile or tell Scout.",
    options: [],
    facts: rows,
    maps: "none",
  };
}

function teamQuestion(): SetupQuestion {
  return {
    id: "team",
    phase: "fit",
    kind: "single",
    title: "How are you going for this?",
    help: "Scout checks the rules for your answer.",
    maps: "team_size",
    options: [
      { id: "team_1", label: "Solo", hint: "Just you", recommended: true },
      { id: "team_2", label: "With 1 other person", hint: "Team of 2" },
      { id: "team_4", label: "With a small team", hint: "3 to 5 people" },
    ],
  };
}

function aimQuestion(competition: boolean): SetupQuestion {
  const options: SetupOption[] = competition
    ? [
        {
          id: "aim_win",
          label: "Win the prize",
          hint: "Go for the top places",
          recommended: true,
        },
        {
          id: "aim_noticed",
          label: "Get noticed",
          hint: "A demo people will see",
        },
        {
          id: "aim_learn",
          label: "Learn by building",
          hint: "Finish something real",
        },
        {
          id: "aim_unsure",
          label: "Not sure yet",
          hint: "Scout shows all the ways",
        },
      ]
    : [
        {
          id: "aim_get",
          label: "Get it",
          hint: "A strong application",
          recommended: true,
        },
        {
          id: "aim_fast",
          label: "Apply quickly",
          hint: "Good enough, sent on time",
        },
        {
          id: "aim_unsure",
          label: "Not sure yet",
          hint: "Scout shows the options",
        },
      ];
  return {
    id: "aim",
    phase: "fit",
    kind: "single",
    title: "What do you want from this?",
    help: "It shapes which Playbooks Scout ranks first.",
    maps: "none",
    options,
  };
}

function hoursQuestion(days: number | null): SetupQuestion {
  return {
    id: "hours",
    phase: "limits",
    kind: "number",
    title: "How many hours can you give each week?",
    help:
      days === null
        ? "Scout sizes the Playbooks to fit."
        : `${days} days are left. Scout sizes the Playbooks to fit.`,
    maps: "hours_per_week",
    options: [],
    min: 1,
    max: 60,
    step: 1,
    unit: "hours a week",
    suggested: days !== null && days <= 7 ? "15" : "8",
  };
}

function skillsQuestion(): SetupQuestion {
  return {
    id: "skills",
    phase: "fit",
    kind: "multi",
    title: "Which of your skills will you use?",
    help: "Pick up to 3. Scout matches Playbooks to them.",
    maps: "none",
    maxPicks: 3,
    options: [
      {
        id: "sk_code",
        label: "Coding",
        hint: "Build the agent",
        recommended: true,
      },
      {
        id: "sk_research",
        label: "Research",
        hint: "Read papers and past winners",
      },
      { id: "sk_design", label: "Design", hint: "Make it look and feel good" },
      {
        id: "sk_video",
        label: "Video and storytelling",
        hint: "The demo judges watch",
      },
      {
        id: "sk_maths",
        label: "Maths and engineering",
        hint: "Solve the hard tasks",
      },
    ],
  };
}

function spendQuestion(): SetupQuestion {
  return {
    id: "spend",
    phase: "limits",
    kind: "single",
    title: "Set a spending limit for agent runs",
    help: "Agents stop and ask you when they reach it. Anything that costs money beyond runs always asks first.",
    maps: "budget",
    options: [
      ...SPEND_OPTIONS.map((o, i) => ({
        id: `gbp_${o.pence}`,
        label: `£${o.pence / 100}`,
        hint: o.hint,
        recommended: i === 1,
      })),
      {
        id: "gbp_0",
        label: "Ask me every time",
        hint: "No limit set; every run asks",
      },
    ],
  };
}

function trustQuestion(): SetupQuestion {
  return {
    id: "trust",
    phase: "limits",
    kind: "single",
    title: "What may agents do without asking?",
    help: "Start careful. More freedom is offered only after you approve the same kind of action 3 times.",
    maps: "none",
    options: [
      {
        id: "trust_gated",
        label: "Ask before anything that sends, spends, posts or submits",
        hint: "Research, drafts and code on a branch run on their own",
        recommended: true,
      },
      {
        id: "trust_all",
        label: "Ask before everything",
        hint: "Slower: you approve each Task",
      },
    ],
  };
}

const TOOLS: { test: RegExp; id: string; label: string; hint: string }[] = [
  {
    test: /kaggle\.com/i,
    id: "tool_kaggle",
    label: "Kaggle",
    hint: "Read the rules and your entry; submit only after your yes",
  },
  {
    test: /devpost\.com/i,
    id: "tool_devpost",
    label: "Devpost",
    hint: "Read the rules; submit only after your yes",
  },
];

function connectQuestion(
  items: Opportunity[],
  competition: boolean,
): SetupQuestion {
  const urls = items.map((o) => o.sourceUrl).join(" ");
  const options: SetupOption[] = TOOLS.filter((t) => t.test.test(urls)).map(
    ({ id, label, hint }) => ({ id, label, hint }),
  );
  if (competition)
    options.push({
      id: "tool_github",
      label: "GitHub",
      hint: "Builder keeps code on a branch",
    });
  options.push({
    id: "tool_linear",
    label: "Linear",
    hint: "Optional: keep Tasks in your Linear",
  });
  return {
    id: "tools",
    phase: "team",
    kind: "connect",
    title: "Connect the tools this Goal needs",
    help: "Picked from where entries go. Skip any; agents ask when they need one.",
    maps: "none",
    options,
  };
}

function hasFacts(facts: Facts): boolean {
  return Boolean(
    facts.teamSize ||
      facts.city ||
      facts.country ||
      facts.age ||
      facts.hasCompany !== undefined,
  );
}

export function buildSetup(
  items: Opportunity[],
  facts: Facts,
  qualify: Schema<"SetupQualify">,
  now = Date.now(),
): CommitSetup {
  const competition = isCompetition(items);
  const days = daysLeft(earliestDeadline(items), now);
  const questions: SetupQuestion[] = [
    ...(hasFacts(facts) ? [factsQuestion(facts)] : []),
    ...(facts.teamSize ? [] : [teamQuestion()]),
    aimQuestion(competition),
    ...(competition ? [skillsQuestion()] : []),
    hoursQuestion(days),
    spendQuestion(),
    trustQuestion(),
    connectQuestion(items, competition),
  ];
  const single = items.length === 1 ? items[0] : undefined;
  return {
    goalTitle: single ? `Win ${single.title}` : `Win ${items.length} picks`,
    minutes: 1,
    questions,
    qualify,
    by: OFFLINE_BUILDER,
  };
}

export type Answer = { optionIds?: string[]; value?: string };
export type Answers = Record<string, Answer>;

/** Starting answers: the recommended options, or the suggested value. */
export function startingAnswers(questions: SetupQuestion[]): Answers {
  const answers: Answers = {};
  for (const q of questions) {
    if (q.kind === "single") {
      const pick = q.options.find((o) => o.recommended) ?? q.options[0];
      if (pick) answers[q.id] = { optionIds: [pick.id] };
    } else if (q.kind === "multi") {
      answers[q.id] = {
        optionIds: q.options
          .filter((o) => o.recommended)
          .map((o) => o.id)
          .slice(0, q.maxPicks ?? 6),
      };
    } else if ((q.kind === "number" || q.kind === "date") && q.suggested) {
      answers[q.id] = { value: q.suggested };
    }
  }
  return answers;
}

/** The answer in plain words, for Review and the Goal record. */
export function answerText(q: SetupQuestion, a: Answer | undefined): string {
  if (!a) return "";
  if (q.kind === "single" || q.kind === "multi")
    return q.options
      .filter((o) => a.optionIds?.includes(o.id))
      .map((o) => o.label)
      .join(", ");
  if (q.kind === "number" && a.value)
    return `${a.value} ${q.unit ?? ""}`.trim();
  return a.value ?? "";
}

/** Goal inputs from the answers: numbers come from number answers or option ids. */
export function goalInputs(questions: SetupQuestion[], answers: Answers) {
  const inputs: {
    hoursPerWeek?: number;
    budgetPence?: number;
    teamSize?: number;
    skills: string[];
    setup: { question: string; answer: string }[];
  } = { skills: [], setup: [] };
  for (const q of questions) {
    const a = answers[q.id];
    const text = answerText(q, a);
    if (!text) continue;
    inputs.setup.push({
      question: q.title.slice(0, 90),
      answer: text.slice(0, 80),
    });
    if (q.id === "skills") inputs.skills = text.split(", ");
    const raw =
      q.kind === "number"
        ? Number(a?.value)
        : Number(a?.optionIds?.[0]?.split("_")[1]);
    if (!Number.isFinite(raw) || raw <= 0) continue;
    if (q.maps === "hours_per_week") inputs.hoursPerWeek = Math.round(raw);
    if (q.maps === "budget")
      inputs.budgetPence =
        q.kind === "number" ? Math.round(raw * 100) : Math.round(raw);
    if (q.maps === "team_size") inputs.teamSize = Math.round(raw);
  }
  return inputs;
}
