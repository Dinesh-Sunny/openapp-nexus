// The block kit: every kind of Workroom section and its rule. The main agent
// reads this list when it writes or changes a Workroom, and checkSection
// enforces it, so every generated part stays inside the approved UX rules.
import type { Schema } from "@/lib/api/index.ts";

export type Workroom = Schema<"Workroom">;
export type Section = Schema<"WorkroomSection">;
export type Item = Schema<"WorkroomItem">;
export type BlockKind = Schema<"WorkroomBlockKind">;

export const BLOCK_KIT: readonly {
  kind: BlockKind;
  useFor: string;
  rules: string;
  max: number;
}[] = [
  {
    kind: "decisions",
    useFor: "what needs the owner today",
    rules:
      "at most 3, ranked, recommended first; each has because (6 words or fewer), action and the cost or what it uses in detail",
    max: 3,
  },
  {
    kind: "progress",
    useFor: "how close the Goal is",
    rules:
      "real milestones or gates only; status done, working or todo; value holds a date or a count",
    max: 8,
  },
  {
    kind: "agents",
    useFor: "the agent team",
    rules:
      "each has owner = role, status working, waiting, done or stuck, detail = what it is doing with a count (verb, count, place), because = why, next = what it does next with a rough time",
    max: 6,
  },
  {
    kind: "playbooks",
    useFor: "ranked ways to win",
    rules: "2 or 3, recommended first, because line, value = number of Tasks",
    max: 3,
  },
  {
    kind: "tasks",
    useFor: "the work in order",
    rules:
      "owner = agent or You; status todo, working, waiting, done; waiting only when it needs the owner's yes",
    max: 12,
  },
  {
    kind: "rules",
    useFor: "Do and Don't rules for agents",
    rules: "title starts with Do: or Don't:; source says where it came from",
    max: 10,
  },
  {
    kind: "ideas",
    useFor: "ideas to react to",
    rules: "short title, because line, owner = agent that suggested it",
    max: 8,
  },
  {
    kind: "money",
    useFor: "every pound for this Goal",
    rules:
      "status spent, planned or needs_yes; value is an amount; never invent prices: use label placeholder and value [PRICE]",
    max: 8,
  },
  {
    kind: "knowledge",
    useFor: "facts agents found",
    rules: "source required; label reported or modelled",
    max: 10,
  },
  {
    kind: "notes",
    useFor: "anything else the owner asked to keep",
    rules: "plain text in detail",
    max: 6,
  },
] as const;

export const KIT_PROMPT = BLOCK_KIT.map(
  (b) => `- ${b.kind}: for ${b.useFor}. ${b.rules}. Max ${b.max} items.`,
).join("\n");

const MONEY_STATES = new Set(["spent", "planned", "needs_yes"]);
const WORK_STATES = new Set(["done", "working", "waiting", "stuck", "todo"]);

/** Problems with one section against the kit; empty means it is fine. */
export function checkSection(section: Section): string[] {
  const rule = BLOCK_KIT.find((b) => b.kind === section.kind);
  if (!rule) return [`${section.id}: unknown kind`];
  const problems: string[] = [];
  if (section.items.length > rule.max)
    problems.push(`${section.id}: at most ${rule.max} items`);
  const ids = new Set<string>();
  for (const item of section.items) {
    if (ids.has(item.id))
      problems.push(`${section.id}/${item.id}: duplicate id`);
    ids.add(item.id);
    if (
      section.kind === "money" &&
      item.status &&
      !MONEY_STATES.has(item.status)
    )
      problems.push(`${item.id}: money needs spent, planned or needs_yes`);
    if (
      section.kind !== "money" &&
      item.status &&
      !WORK_STATES.has(item.status)
    )
      problems.push(`${item.id}: wrong status for ${section.kind}`);
    if (
      section.kind === "money" &&
      item.label !== "placeholder" &&
      item.label !== "reported"
    )
      problems.push(
        `${item.id}: money amounts must be reported or a placeholder`,
      );
    if (section.kind === "knowledge" && !item.source)
      problems.push(`${item.id}: knowledge needs a source`);
    if (section.kind === "rules" && !/^(Do|Don't):/.test(item.title))
      problems.push(`${item.id}: rule must start with Do: or Don't:`);
    if (section.kind === "decisions" && !item.action)
      problems.push(`${item.id}: decision needs an action`);
  }
  return problems;
}

export function checkWorkroom(workroom: Workroom): string[] {
  const ids = new Set<string>();
  const problems = workroom.sections.flatMap((s) => {
    const dupe = ids.has(s.id) ? [`${s.id}: duplicate section id`] : [];
    ids.add(s.id);
    return [...dupe, ...checkSection(s)];
  });
  if (!workroom.sections.some((s) => s.kind === "decisions"))
    problems.push("needs a decisions section");
  return problems;
}
