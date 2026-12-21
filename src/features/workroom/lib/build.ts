// Offline Workroom: written from the Goal, its opportunity and the setup
// answers when the model is unavailable, and the guarded base the model's
// version is merged into (money and official facts always come from here).
import type { Schema } from "@/lib/api/index.ts";
import type { Section, Workroom } from "./kit.ts";

type Opportunity = Schema<"Opportunity">;
type Request = Schema<"WorkroomRequest">;

export const OFFLINE_WRITER = "offline-workroom";

function pounds(pence: number): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 0,
  }).format(pence / 100);
}

function answer(req: Request, match: RegExp): string | undefined {
  return req.inputs?.setup?.find((s) => match.test(s.question))?.answer;
}

export function moneySection(req: Request): Section {
  const budget = req.inputs?.budget;
  return {
    id: "money",
    kind: "money",
    title: "Money",
    note: "Every pound with its state and date. Nothing is charged without your yes.",
    items: [
      budget
        ? {
            id: "limit",
            title: "Spending limit for agent runs",
            detail: "Agents stop and ask when they reach it",
            value: pounds(budget.amount),
            status: "planned",
            label: "reported",
          }
        : {
            id: "limit",
            title: "No spending limit set",
            detail: "Every agent run asks you first",
            value: "Ask each time",
            status: "planned",
            label: "reported",
          },
    ],
  };
}

export function officialFacts(opp: Opportunity | undefined): Section | null {
  if (!opp) return null;
  const items: Schema<"WorkroomItem">[] = [];
  if (opp.deadline)
    items.push({
      id: "deadline",
      title: "Deadline",
      value: opp.deadline.slice(0, 10),
      source: opp.sourceUrl,
      label: "reported",
    });
  if (opp.value)
    items.push({
      id: "value",
      title: "Prize or value",
      value: `${opp.value.amount / 100} ${opp.value.currency}`,
      source: opp.sourceUrl,
      label: "reported",
    });
  opp.eligibility.slice(0, 6).forEach((rule, i) => {
    items.push({
      id: `rule_${i}`,
      title: rule,
      source: opp.sourceUrl,
      label: "reported",
    });
  });
  if (items.length === 0)
    items.push({
      id: "page",
      title: "Official page",
      detail: "No conditions listed that we could read",
      source: opp.sourceUrl,
      label: "reported",
    });
  return {
    id: "knowledge",
    kind: "knowledge",
    title: "Knowledge",
    note: "What the official page says. Agents add what they find, with the source.",
    items,
  };
}

export function buildWorkroom(
  goalId: string,
  req: Request,
  opp: Opportunity | undefined,
): Workroom {
  const due = req.dueOn ? ` before ${req.dueOn}` : "";
  const aim = answer(req, /want|matters|aim/i);
  const hours = req.inputs?.hoursPerWeek;
  const knowledge = officialFacts(opp);
  const sections: Section[] = [
    {
      id: "today",
      kind: "decisions",
      title: "Today",
      note: "Agents handle the rest.",
      items: [
        {
          id: "criteria",
          title: "Agree what winning takes",
          because: "The Scout reads the rules and lists it",
          action: "See what winning takes",
          detail: "Takes about a minute · costs nothing",
        },
        {
          id: "connect",
          title: "Connect the tools entries go through",
          because: "Agents need them later",
          action: "Open Connections",
          detail: "Read-only until you approve each submit",
        },
      ],
    },
    {
      id: "progress",
      kind: "progress",
      title: "Progress",
      items: [
        { id: "found", title: "Find this Goal", status: "done" },
        { id: "qualify", title: "Check you qualify", status: "done" },
        {
          id: "criteria",
          title: "Agree what winning takes",
          status: "working",
        },
        { id: "build", title: "Do the work", status: "todo" },
        {
          id: "submit",
          title: `Submit${due}`,
          status: "todo",
          value: req.dueOn,
        },
      ],
    },
    {
      id: "team",
      kind: "agents",
      title: "Your agent team",
      items: [
        {
          id: "scout",
          title: "Scout",
          owner: "Research",
          status: "working",
          detail: "Reading the official rules and past winners",
          because: "So the to-do list matches what judges reward",
        },
        {
          id: "ideator",
          title: "Ideator",
          owner: "Ideas",
          status: "todo",
          detail: "Starts once you approve the to-do list",
          because: "Ideas fit the chosen way to win",
        },
        {
          id: "checker",
          title: "Checker",
          owner: "Rules and submission",
          status: "todo",
          detail: "Checks every entry against the rules",
          because: "Nothing breaks a rule",
        },
      ],
    },
    {
      id: "rules",
      kind: "rules",
      title: "Rules for your agents",
      items: [
        {
          id: "ask",
          title: "Don't: send, spend, post or submit without my yes",
          source: "Openapp safety rule",
        },
        ...(aim
          ? [
              {
                id: "aim",
                title: `Do: aim for ${aim.toLowerCase()}`,
                source: "Your setup",
              },
            ]
          : []),
        ...(hours
          ? [
              {
                id: "hours",
                title: `Do: keep the work to about ${hours} hours a week`,
                source: "Your setup",
              },
            ]
          : []),
      ],
    },
    moneySection(req),
    ...(knowledge ? [knowledge] : []),
  ];
  return {
    goalId,
    title: req.title,
    summary: opp
      ? `${opp.host}${opp.deadline ? ` · closes ${opp.deadline.slice(0, 10)}` : ""}`
      : undefined,
    sections,
    by: OFFLINE_WRITER,
  };
}
