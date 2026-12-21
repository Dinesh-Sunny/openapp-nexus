// The Goal's to-do list in five views (list, board, agent lanes, criteria,
// timeline). Pure helpers: grouping, filtering, stats and timeline maths.
import type { Schema } from "../../../lib/api/index.ts";

export type Task = Schema<"Task">;
export type Criterion = Schema<"Criterion">;

export type ColumnId = "queued" | "working" | "you" | "done";

export const COLUMNS: { id: ColumnId; title: string; dot: string }[] = [
  { id: "queued", title: "Queued", dot: "bg-muted-foreground" },
  { id: "working", title: "Working", dot: "bg-primary" },
  { id: "you", title: "Needs you", dot: "bg-highlight" },
  { id: "done", title: "Done", dot: "bg-chart-3" },
];

export function columnOf(t: Pick<Task, "status">): ColumnId {
  switch (t.status) {
    case "running":
      return "working";
    case "waiting_for_you":
    case "blocked":
    case "failed":
      // A failed Task needs the owner to try again or change it.
      return "you";
    case "done":
    case "released":
    case "skipped":
    case "cancelled":
      return "done";
    default:
      return "queued";
  }
}

export const isFinished = (t: Pick<Task, "status">) => t.status === "done";

/** Needs the owner: waiting on a yes, blocked on them, or assigned to them. */
export function needsYou(t: Pick<Task, "status" | "assignee">): boolean {
  if (columnOf(t) === "done") return false;
  return columnOf(t) === "you" || t.assignee.type === "owner";
}

export const doneWhen = (t: Pick<Task, "checklist">) =>
  t.checklist
    ?.find((c) => c.text.startsWith("Done when "))
    ?.text.replace(/^Done when /, "");

export function matches(t: Task, q: string): boolean {
  const s = q.trim().toLowerCase();
  if (!s) return true;
  return [t.title, t.brief, t.channel, doneWhen(t)]
    .filter(Boolean)
    .some((x) => String(x).toLowerCase().includes(s));
}

/** Soonest due first; undated last, then by title. */
export function byDue(a: Task, b: Task): number {
  const da = a.dueAt ? Date.parse(a.dueAt) : Number.POSITIVE_INFINITY;
  const db = b.dueAt ? Date.parse(b.dueAt) : Number.POSITIVE_INFINITY;
  return da - db || a.title.localeCompare(b.title);
}

export function stats(tasks: readonly Task[]) {
  return {
    total: tasks.length,
    done: tasks.filter(isFinished).length,
    working: tasks.filter((t) => columnOf(t) === "working").length,
    you: tasks.filter(needsYou).length,
    credits: tasks.reduce((n, t) => n + (t.estimatedCredits ?? 0), 0),
  };
}

export function groupBy<K extends string>(
  tasks: readonly Task[],
  keyOf: (t: Task) => K,
): Map<K, Task[]> {
  const out = new Map<K, Task[]>();
  for (const t of [...tasks].sort(byDue)) {
    const k = keyOf(t);
    out.set(k, [...(out.get(k) ?? []), t]);
  }
  return out;
}

export type CriterionGroup = {
  criterion: Criterion | null;
  tasks: Task[];
  done: number;
};

/** Each criterion with its Tasks, in criterion order; unlinked Tasks last. */
export function byCriterion(
  tasks: readonly Task[],
  criteria: readonly Criterion[],
): CriterionGroup[] {
  const groups: CriterionGroup[] = criteria.map((c) => {
    const mine = tasks.filter((t) => t.criterionId === c.id).sort(byDue);
    return {
      criterion: c,
      tasks: mine,
      done: mine.filter(isFinished).length,
    };
  });
  const known = new Set(criteria.map((c) => c.id));
  const loose = tasks
    .filter((t) => !t.criterionId || !known.has(t.criterionId))
    .sort(byDue);
  if (loose.length)
    groups.push({
      criterion: null,
      tasks: loose,
      done: loose.filter(isFinished).length,
    });
  return groups;
}

const DAY = 86_400_000;

export type Span = {
  start: number;
  end: number;
  /** 0..1 along the axis, clamped. */
  at: (ms: number) => number;
  /** Week marks between start and end. */
  ticks: { ms: number; label: string }[];
};

/** From today (or the earliest due date) to the Goal's due date. */
export function timelineSpan(
  tasks: readonly Task[],
  dueOn: string | undefined,
  now = Date.now(),
): Span {
  const dues = tasks
    .map((t) => (t.dueAt ? Date.parse(t.dueAt) : Number.NaN))
    .filter((n) => !Number.isNaN(n));
  const start = Math.min(now, ...dues) - DAY / 2;
  const goalEnd = dueOn ? Date.parse(`${dueOn}T23:59:59`) : Number.NaN;
  const end =
    Math.max(Number.isNaN(goalEnd) ? 0 : goalEnd, ...dues, now + 7 * DAY) +
    DAY / 2;
  const at = (ms: number) =>
    Math.max(0, Math.min(1, (ms - start) / (end - start)));
  const ticks: Span["ticks"] = [];
  const first = new Date(start);
  first.setHours(0, 0, 0, 0);
  const step = end - start > 45 * DAY ? 14 * DAY : 7 * DAY;
  for (let ms = first.getTime() + DAY; ms < end; ms += step)
    ticks.push({
      ms,
      label: new Date(ms).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      }),
    });
  return { start, end, at, ticks };
}

export const VIEWS = [
  "list",
  "board",
  "lanes",
  "criteria",
  "timeline",
] as const;
export type View = (typeof VIEWS)[number];
export const VIEW_LABEL: Record<View, string> = {
  list: "List",
  board: "Board",
  lanes: "By agent",
  criteria: "By criterion",
  timeline: "Timeline",
};
export const viewOf = (v: string | null): View =>
  (VIEWS as readonly string[]).includes(v ?? "") ? (v as View) : "list";
