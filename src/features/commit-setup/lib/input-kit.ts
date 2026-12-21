// The input kit: every way a setup question can take an answer, and the rule
// for when to use it. The agent that writes the setup reads this list, and
// checkQuestions enforces it, so a generated flow never uses the wrong control.
import type { Schema } from "@/lib/api/index.ts";

type Question = Schema<"SetupQuestion">;
export type InputKind = Schema<"SetupInputKind">;

export const INPUT_KIT: readonly {
  kind: InputKind;
  useWhen: string;
  rules: string;
}[] = [
  {
    kind: "single",
    useWhen: "one answer from a short known list",
    rules: "2 to 6 options, one recommended, recommended first",
  },
  {
    kind: "multi",
    useWhen: "several answers can be true at once (skills, topics, tools)",
    rules: "2 to 6 options, set maxPicks, no more than 2 recommended",
  },
  {
    kind: "number",
    useWhen: "a quantity (hours, money, people)",
    rules: "set min, max, step, unit and a suggested value inside the range",
  },
  {
    kind: "text",
    useWhen: "only their own words work (an idea, a link, a name)",
    rules: "optional by nature, give a placeholder example; use rarely",
  },
  {
    kind: "date",
    useWhen: "a day they choose (start date, own deadline)",
    rules: "suggested must be an ISO date before the opportunity deadline",
  },
  {
    kind: "facts",
    useWhen: "confirm what your Profile already says",
    rules: "only facts given; never ask again what a fact already answers",
  },
  {
    kind: "connect",
    useWhen: "tools the work needs",
    rules: "only tools the opportunity points to, plus optional Linear",
  },
] as const;

export const KIT_PROMPT = INPUT_KIT.map(
  (k) => `- ${k.kind}: use for ${k.useWhen}. ${k.rules}.`,
).join("\n");

/** Problems with one question against the kit; empty means it is fine. */
export function checkQuestion(q: Question): string[] {
  const problems: string[] = [];
  const n = q.options.length;
  if ((q.kind === "single" || q.kind === "multi") && (n < 2 || n > 6))
    problems.push(`${q.id}: needs 2 to 6 options`);
  if (q.kind === "single" && q.options.filter((o) => o.recommended).length > 1)
    problems.push(`${q.id}: one recommended at most`);
  if (q.kind === "multi" && (!q.maxPicks || q.maxPicks > n))
    problems.push(`${q.id}: maxPicks must be set and fit the options`);
  if (q.kind === "number") {
    const { min, max, step } = q;
    const s = Number(q.suggested);
    if (min === undefined || max === undefined || !step || min >= max)
      problems.push(`${q.id}: number needs min < max and step`);
    else if (!Number.isFinite(s) || s < min || s > max)
      problems.push(`${q.id}: suggested must be inside the range`);
    if (!q.unit) problems.push(`${q.id}: number needs a unit`);
  }
  if (q.kind === "date" && q.suggested && Number.isNaN(Date.parse(q.suggested)))
    problems.push(`${q.id}: suggested date is not a date`);
  if (
    (q.kind === "number" ||
      q.kind === "text" ||
      q.kind === "date" ||
      q.kind === "facts") &&
    n > 0 &&
    q.kind !== "facts"
  )
    problems.push(`${q.id}: ${q.kind} takes no options`);
  return problems;
}

export function checkQuestions(questions: Question[]): string[] {
  const ids = new Set<string>();
  const problems = questions.flatMap((q) => {
    const dupe = ids.has(q.id) ? [`${q.id}: duplicate id`] : [];
    ids.add(q.id);
    return [...dupe, ...checkQuestion(q)];
  });
  if (questions.length === 0 || questions.length > 9)
    problems.push("setup needs 1 to 9 questions");
  return problems;
}
