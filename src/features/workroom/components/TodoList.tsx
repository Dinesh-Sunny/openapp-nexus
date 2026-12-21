"use client";

import {
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  CircleDashedIcon,
  FlagIcon,
  HandIcon,
  KanbanIcon,
  ListIcon,
  ListTreeIcon,
  LoaderIcon,
  MessagesSquareIcon,
  PlayIcon,
  RowsIcon,
  SearchIcon,
  TargetIcon,
  UserIcon,
} from "lucide-react";
import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { openRight } from "@/components/shell/panel-state";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import {
  type Output,
  runnable,
  useTaskActions,
} from "@/features/goal-plan/client";
import { DEFAULT_AGENT_MODEL } from "@/lib/ai/catalog";
import { cn } from "@/lib/utils";
import type { Run } from "../lib/runs.ts";
import {
  byCriterion,
  byDue,
  COLUMNS,
  type Criterion,
  columnOf,
  doneWhen,
  groupBy,
  matches,
  needsYou,
  stats,
  type Task,
  timelineSpan,
  VIEW_LABEL,
  VIEWS,
  type View,
  viewOf,
} from "../lib/todo.ts";
import { TONE_BG } from "./AgentViews.tsx";
// The Goal's to-do list (our own build, after AffectUI's Task Board, Agent
// Task Card, Agent Lanes, Blocked on You, Plan vs Actual and Critical Path):
// a strip of what needs you, a toolbar, four views of the same Tasks and a
// detail panel. Everything comes from the real plan; nothing is invented.
import { DraftActions } from "./DraftActions.tsx";
import { useWorkroom } from "./WorkroomProvider.tsx";

export type TodoAgent = { key: string; name: string; tone: number };

const VIEW_ICON: Record<View, typeof KanbanIcon> = {
  list: ListIcon,
  board: KanbanIcon,
  lanes: RowsIcon,
  criteria: ListTreeIcon,
  timeline: CalendarIcon,
};

const STATUS_WORD: Partial<Record<Task["status"], string>> = {
  planned: "Planned",
  queued: "Queued",
  booked: "Booked",
  running: "Working",
  paused: "Paused",
  blocked: "Blocked",
  waiting_for_you: "Needs you",
  done: "Done",
  released: "Released",
  skipped: "Skipped",
  cancelled: "Cancelled",
  failed: "Failed",
};

const dueText = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      })
    : null;

type Brief = { instructions?: string; skills?: string[]; model?: string };

type Ctx = {
  agentOf: (t: Task) => TodoAgent | null;
  /** The agent's own setup for this Goal, sent with each run. */
  briefOf: (t: Task) => Brief | undefined;
  criterionOf: (t: Task) => Criterion | undefined;
  liveStep: (t: Task) => string | undefined;
  open: (t: Task) => void;
};

function Who({ agent, owner }: { agent: TodoAgent | null; owner: boolean }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      {owner ? (
        <UserIcon className="size-3 shrink-0 text-highlight" aria-hidden />
      ) : (
        <span
          aria-hidden
          className={cn(
            "size-2 shrink-0 rounded-full",
            agent
              ? TONE_BG[agent.tone % TONE_BG.length]
              : "bg-muted-foreground",
          )}
        />
      )}
      <span>{owner ? "You" : (agent?.name ?? "Openapp")}</span>
    </span>
  );
}

function StatusDot({ t }: { t: Task }) {
  const col = columnOf(t);
  if (t.status === "done")
    return (
      <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-chart-3 text-background">
        <CheckIcon className="size-3" aria-hidden />
      </span>
    );
  return (
    <span
      aria-hidden
      className={cn(
        "size-2.5 shrink-0 rounded-full",
        COLUMNS.find((c) => c.id === col)?.dot,
        col === "working" ? "animate-pulse" : undefined,
      )}
    />
  );
}

/** Two quiet lines that open a third on hover (Agent Task Card). */
function TaskCard({ t, ctx }: { t: Task; ctx: Ctx }) {
  const agent = ctx.agentOf(t);
  const crit = ctx.criterionOf(t);
  const now = ctx.liveStep(t);
  const owner = t.assignee.type === "owner";
  return (
    <button
      type="button"
      onClick={() => ctx.open(t)}
      className={cn(
        "group motion-ui focus-ring flex w-full flex-col gap-1.5 rounded-xl border bg-background p-3 text-left hover:border-primary/40 hover:shadow-sm",
        needsYou(t) ? "border-highlight/60" : "border-border",
      )}
    >
      <span className="flex items-start gap-2">
        <span className="mt-1">
          <StatusDot t={t} />
        </span>
        <span
          className={cn(
            "flex-1 text-sm font-medium",
            t.status === "done"
              ? "text-muted-foreground line-through"
              : undefined,
          )}
        >
          {t.title}
        </span>
        {t.dueAt ? (
          <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
            {dueText(t.dueAt)}
          </span>
        ) : null}
      </span>
      <span className="flex items-center gap-2 pl-4.5 text-xs text-muted-foreground">
        <Who agent={agent} owner={owner} />
        {t.estimatedCredits ? (
          <span className="ml-auto shrink-0 tabular-nums">
            {t.estimatedCredits} cr
          </span>
        ) : null}
      </span>
      {now ? (
        <span className="ml-4.5 truncate rounded-md bg-primary/10 px-2 py-1 text-xs text-primary">
          Now: {now}
        </span>
      ) : null}
      {/* third line, only on hover or focus: what it's for and when it's done */}
      {crit || doneWhen(t) || t.brief ? (
        <span className="hidden flex-col gap-1 pl-4.5 text-xs text-muted-foreground group-hover:flex group-focus-visible:flex">
          {crit ? (
            <span className="inline-flex items-start gap-1">
              <TargetIcon className="mt-0.5 size-3 shrink-0" aria-hidden />
              <span className="line-clamp-2">{crit.text}</span>
            </span>
          ) : null}
          <span className="line-clamp-2">
            {doneWhen(t) ? `Done when ${doneWhen(t)}` : t.brief}
          </span>
        </span>
      ) : null}
    </button>
  );
}

// ---------- views ----------

/** Progress ring: where a Task is at a glance (after affectUI Agent Tasks). */
function Ring({ t }: { t: Task }) {
  const col = columnOf(t);
  const part =
    col === "done" ? 1 : col === "working" ? 0.5 : col === "you" ? 0.75 : 0.12;
  const c = 2 * Math.PI * 7;
  return (
    <svg
      viewBox="0 0 18 18"
      aria-hidden
      className={cn(
        "size-4.5 shrink-0 -rotate-90",
        col === "working" && "animate-spin [animation-duration:3s]",
      )}
    >
      <circle
        cx="9"
        cy="9"
        r="7"
        fill="none"
        className="stroke-border"
        strokeWidth="2.5"
      />
      <circle
        cx="9"
        cy="9"
        r="7"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeDasharray={`${c * part} ${c}`}
        className={cn(
          col === "done"
            ? "stroke-chart-3"
            : col === "you"
              ? "stroke-highlight"
              : col === "working"
                ? "stroke-primary"
                : "stroke-muted-foreground",
        )}
      />
    </svg>
  );
}

/** A calm list grouped by what it's for: each row a ring, the Task, where
 * it is in words, who has it, and a click opens what happened and what it made. */
function ListView({
  tasks,
  ctx,
  criteria,
}: {
  tasks: Task[];
  ctx: Ctx;
  criteria: Criterion[];
}) {
  const groups = [
    ...criteria.map((c) => ({
      key: c.id,
      title: c.text,
      list: tasks.filter((t) => t.criterionId === c.id),
    })),
    {
      key: "other",
      title: "Other Tasks",
      list: tasks.filter((t) => !criteria.some((c) => c.id === t.criterionId)),
    },
  ].filter((g) => g.list.length);
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => {
        const done = g.list.filter((t) => columnOf(t) === "done").length;
        return (
          <section key={g.key} className="flex flex-col">
            <h3 className="flex items-center gap-2 px-2 pb-1 text-xs font-medium text-muted-foreground">
              <TargetIcon className="size-3.5" aria-hidden />
              <span className="line-clamp-1 flex-1">{g.title}</span>
              <span className="tabular-nums">
                {done}/{g.list.length}
              </span>
            </h3>
            <ul className="flex flex-col rounded-xl border border-border bg-card">
              {[...g.list].sort(byDue).map((t) => {
                const agent = ctx.agentOf(t);
                const now = ctx.liveStep(t);
                return (
                  <li
                    key={t.id}
                    className="border-t border-border first:border-t-0"
                  >
                    <button
                      type="button"
                      onClick={() => ctx.open(t)}
                      className="motion-colors focus-ring flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/60"
                    >
                      <Ring t={t} />
                      <span className="flex min-w-0 flex-1 items-baseline gap-2">
                        <span
                          className={cn(
                            "truncate text-sm font-medium",
                            columnOf(t) === "done" &&
                              "text-muted-foreground line-through",
                          )}
                        >
                          {t.title}
                        </span>
                        <span className="hidden truncate text-xs text-muted-foreground @2xl:inline">
                          {now ?? STATUS_WORD[t.status] ?? t.status}
                        </span>
                      </span>
                      {needsYou(t) ? (
                        <span className="shrink-0 rounded-md bg-highlight/15 px-1.5 py-0.5 text-xs font-medium text-highlight">
                          Needs you
                        </span>
                      ) : null}
                      <span className="hidden shrink-0 text-xs @3xl:inline">
                        <Who
                          agent={agent}
                          owner={t.assignee.type === "owner"}
                        />
                      </span>
                      {t.estimatedCredits ? (
                        <span className="w-12 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                          {t.estimatedCredits} cr
                        </span>
                      ) : null}
                      <span className="w-14 shrink-0 text-right text-xs tabular-nums text-muted-foreground">
                        {dueText(t.dueAt) ?? ""}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function BoardView({ tasks, ctx }: { tasks: Task[]; ctx: Ctx }) {
  return (
    <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @4xl:grid-cols-4">
      {COLUMNS.map((col) => {
        const list = tasks.filter((t) => columnOf(t) === col.id).sort(byDue);
        return (
          <section
            key={col.id}
            aria-label={col.title}
            className="flex min-h-40 flex-col gap-2 rounded-xl bg-muted/60 p-2"
          >
            <header className="flex items-center gap-2 px-1 py-1 text-xs">
              <span
                aria-hidden
                className={cn("size-2 rounded-full", col.dot)}
              />
              <span className="font-medium">{col.title}</span>
              <span className="ml-auto text-muted-foreground tabular-nums">
                {list.length}
              </span>
            </header>
            {list.length ? (
              list.map((t) => <TaskCard key={t.id} t={t} ctx={ctx} />)
            ) : (
              <span className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border p-4 text-xs text-muted-foreground">
                Nothing here
              </span>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** One row per agent, its Tasks in order with handoff wires (Agent Lanes). */
function LanesView({
  tasks,
  ctx,
  agents,
}: {
  tasks: Task[];
  ctx: Ctx;
  agents: TodoAgent[];
}) {
  const lanes = groupBy(tasks, (t) =>
    t.assignee.type === "owner" ? "__you" : (ctx.agentOf(t)?.key ?? "__other"),
  );
  const order = ["__you", ...agents.map((a) => a.key), "__other"].filter((k) =>
    lanes.has(k),
  );
  return (
    <div className="flex flex-col gap-2">
      {order.map((k) => {
        const list = lanes.get(k) ?? [];
        const agent = agents.find((a) => a.key === k) ?? null;
        const done = list.filter((t) => t.status === "done").length;
        return (
          <section
            key={k}
            aria-label={agent?.name ?? (k === "__you" ? "You" : "Openapp")}
            className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3 @3xl:flex-row @3xl:items-center"
          >
            <span className="flex w-40 shrink-0 items-center gap-2 text-sm font-medium">
              <Who agent={agent} owner={k === "__you"} />
              <span className="ml-auto text-xs font-normal text-muted-foreground tabular-nums @3xl:ml-0">
                {done}/{list.length}
              </span>
            </span>
            <ol className="flex min-w-0 flex-1 items-center gap-0 overflow-x-auto pb-1">
              {list.map((t, i) => (
                <li key={t.id} className="flex shrink-0 items-center">
                  {i > 0 ? (
                    <span
                      aria-hidden
                      className={cn(
                        "h-0.5 w-5",
                        list[i - 1]?.status === "done"
                          ? "bg-chart-3"
                          : columnOf(t) === "working"
                            ? "flow-h text-primary"
                            : "bg-border",
                      )}
                    />
                  ) : null}
                  <button
                    type="button"
                    onClick={() => ctx.open(t)}
                    className={cn(
                      "motion-ui focus-ring flex min-h-11 max-w-56 items-center gap-2 rounded-lg border bg-background px-2.5 text-left text-sm hover:border-primary/40",
                      needsYou(t) ? "border-highlight/60" : "border-border",
                    )}
                  >
                    <StatusDot t={t} />
                    <span className="truncate">{t.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

/** Each criterion with the Tasks that serve it (Plan vs Actual). */
function CriteriaView({
  tasks,
  ctx,
  criteria,
}: {
  tasks: Task[];
  ctx: Ctx;
  criteria: Criterion[];
}) {
  const groups = byCriterion(tasks, criteria);
  return (
    <div className="flex flex-col gap-3">
      {groups.map((g) => {
        const met = g.criterion?.status === "met";
        const share = g.tasks.length ? g.done / g.tasks.length : 0;
        return (
          <section
            key={g.criterion?.id ?? "loose"}
            aria-label={g.criterion?.text ?? "Not tied to a criterion"}
            className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3"
          >
            <header className="flex flex-wrap items-center gap-2">
              <span
                aria-hidden
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border",
                  met
                    ? "border-chart-3 bg-chart-3 text-background"
                    : "border-border",
                )}
              >
                {met ? <CheckIcon className="size-3" /> : null}
              </span>
              <span className="min-w-0 flex-1 text-sm font-medium">
                {g.criterion?.text ?? "Not tied to a criterion"}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {g.done} of {g.tasks.length} done
                {met ? " · met" : ""}
              </span>
              <span className="h-1.5 w-24 overflow-hidden rounded-full bg-muted">
                <span
                  className={cn(
                    "block h-full rounded-full",
                    met ? "bg-chart-3" : "bg-primary",
                  )}
                  style={{ width: `${Math.round(share * 100)}%` }}
                />
              </span>
            </header>
            {g.tasks.length ? (
              <div className="grid grid-cols-1 gap-2 @3xl:grid-cols-2">
                {g.tasks.map((t) => (
                  <TaskCard key={t.id} t={t} ctx={ctx} />
                ))}
              </div>
            ) : (
              <span className="flex items-center gap-2 rounded-lg border border-dashed border-highlight/60 p-3 text-xs text-highlight">
                <CircleDashedIcon className="size-4" aria-hidden />
                No Task works toward this yet. Ask the main agent to add one.
              </span>
            )}
          </section>
        );
      })}
    </div>
  );
}

/** Every agent on one clock, today to the deadline (Critical Path). */
function TimelineView({
  tasks,
  ctx,
  agents,
  dueOn,
}: {
  tasks: Task[];
  ctx: Ctx;
  agents: TodoAgent[];
  dueOn?: string;
}) {
  const span = timelineSpan(tasks, dueOn);
  const now = Date.now();
  const deadline = dueOn ? Date.parse(`${dueOn}T23:59:59`) : null;
  const lanes = groupBy(tasks, (t) =>
    t.assignee.type === "owner" ? "__you" : (ctx.agentOf(t)?.key ?? "__other"),
  );
  const order = ["__you", ...agents.map((a) => a.key), "__other"].filter((k) =>
    lanes.has(k),
  );
  const pct = (ms: number) => `${(span.at(ms) * 100).toFixed(2)}%`;
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card p-3">
      <div className="flex min-w-160 flex-col">
        {/* axis */}
        <div className="flex">
          <span className="w-36 shrink-0" />
          <div className="relative h-6 flex-1 text-xs text-muted-foreground">
            {span.ticks.map((tk) => (
              <span
                key={tk.ms}
                className="absolute -translate-x-1/2 tabular-nums"
                style={{ left: pct(tk.ms) }}
              >
                {tk.label}
              </span>
            ))}
          </div>
        </div>
        {order.map((k) => {
          const agent = agents.find((a) => a.key === k) ?? null;
          const list = lanes.get(k) ?? [];
          const undated = list.filter((t) => !t.dueAt);
          // Greedy rows so pills close in time never sit on each other:
          // each pill takes the first of three rows with room for it.
          const placed: { t: Task; x: number; row: number }[] = [];
          for (const t of list
            .filter((x) => x.dueAt)
            .sort((a, b) => (a.dueAt ?? "").localeCompare(b.dueAt ?? ""))) {
            const x = span.at(Date.parse(t.dueAt as string));
            let row = 0;
            while (
              row < 2 &&
              placed.some((p) => p.row === row && Math.abs(p.x - x) < 0.22)
            )
              row += 1;
            placed.push({ t, x, row });
          }
          const rows = Math.max(1, ...placed.map((p) => p.row + 1));
          const twoRows = rows > 1;
          return (
            <div
              key={k}
              className="flex min-h-12 items-center border-t border-border"
            >
              <span className="flex w-36 shrink-0 items-center text-xs">
                <Who agent={agent} owner={k === "__you"} />
              </span>
              <div
                className={cn(
                  "relative flex-1",
                  rows === 3 ? "h-28" : twoRows ? "h-20" : "h-12",
                )}
              >
                {span.ticks.map((tk) => (
                  <span
                    key={tk.ms}
                    aria-hidden
                    className="absolute top-0 bottom-0 w-px bg-border/60"
                    style={{ left: pct(tk.ms) }}
                  />
                ))}
                {placed.map(({ t, x, row }) => (
                  <button
                    key={t.id}
                    type="button"
                    title={`${t.title} · due ${dueText(t.dueAt)}`}
                    onClick={() => ctx.open(t)}
                    className={cn(
                      "motion-ui focus-ring absolute flex max-w-40 -translate-y-1/2 items-center gap-1.5 rounded-full border bg-background px-2 py-1 text-xs hover:z-10 hover:max-w-none hover:border-primary",
                      rows === 3
                        ? ["top-1/6", "top-1/2", "top-5/6"][row]
                        : twoRows
                          ? row
                            ? "top-3/4"
                            : "top-1/4"
                          : "top-1/2",
                      // keep pills inside the track near either end
                      x > 0.8
                        ? "-translate-x-full"
                        : x < 0.15
                          ? "translate-x-0"
                          : "-translate-x-1/2",
                      needsYou(t) ? "border-highlight" : "border-border",
                    )}
                    style={{ left: `${(x * 100).toFixed(2)}%` }}
                  >
                    <StatusDot t={t} />
                    <span className="truncate">{t.title}</span>
                  </button>
                ))}
                {undated.length ? (
                  <span className="absolute top-1/2 right-0 -translate-y-1/2 text-xs text-muted-foreground">
                    +{undated.length} undated
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
        {/* today and deadline markers */}
        <div className="pointer-events-none relative -mt-px flex">
          <span className="w-36 shrink-0" />
          <div className="relative h-10 flex-1 text-xs">
            <span
              className="absolute top-0 -translate-x-1/2 text-primary"
              style={{ left: pct(now) }}
            >
              Today
            </span>
            {deadline ? (
              <span
                className={cn(
                  "absolute inline-flex -translate-x-full items-center gap-1 text-highlight",
                  // drop to a second line when it would sit on "Today"
                  Math.abs(span.at(deadline) - span.at(now)) < 0.12
                    ? "top-5"
                    : "top-0",
                )}
                style={{ left: pct(deadline) }}
              >
                <FlagIcon className="size-3" aria-hidden />
                Deadline
              </span>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- detail ----------

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border py-3 last:border-b-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="text-sm">{children}</div>
    </div>
  );
}

function TaskSheet({
  task,
  ctx,
  onClose,
  onReview,
  actions,
  spaceId,
}: {
  task: Task | null;
  ctx: Ctx;
  onClose: () => void;
  onReview: () => void;
  actions: ReturnType<typeof useTaskActions>;
  spaceId?: string;
}) {
  const t = task;
  const [outs, setOuts] = useState<Output[] | null>(null);
  const status = t?.status;
  const taskId = t?.id;
  const { outputs } = actions;
  useEffect(() => {
    setOuts(null);
    if (!taskId || !spaceId || !status) return;
    let live = true;
    void outputs(spaceId, taskId).then((o) => live && setOuts(o));
    return () => {
      live = false;
    };
  }, [taskId, status, spaceId, outputs]);
  const busy = t ? actions.busy === t.id : false;
  const [reply, setReply] = useState("");
  // biome-ignore lint/correctness/useExhaustiveDependencies: clear the reply when another Task opens
  useEffect(() => setReply(""), [taskId]);
  const asksYou =
    t?.status === "waiting_for_you" && t.assignee.type === "agent";
  return (
    <Sheet open={Boolean(t)} onOpenChange={(o) => (o ? null : onClose())}>
      <SheetContent className="flex w-full flex-col gap-0 overflow-y-auto sm:max-w-md">
        {t ? (
          <>
            <SheetHeader className="gap-2 border-b border-border">
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <StatusDot t={t} />
                {STATUS_WORD[t.status] ?? t.status}
                {t.estimatedCredits ? ` · ${t.estimatedCredits} credits` : ""}
              </span>
              <SheetTitle className="text-lg">{t.title}</SheetTitle>
              <SheetDescription>
                {t.dueAt ? `Due ${dueText(t.dueAt)}` : "No due date"}
              </SheetDescription>
            </SheetHeader>
            <div className="flex flex-col px-4">
              {ctx.liveStep(t) ? (
                <Field label="Working on now">{ctx.liveStep(t)}</Field>
              ) : null}
              <Field label="Who does it">
                <Who
                  agent={ctx.agentOf(t)}
                  owner={t.assignee.type === "owner"}
                />
              </Field>
              {ctx.criterionOf(t) ? (
                <Field label="Works toward">
                  <span className="inline-flex items-center gap-1.5">
                    <TargetIcon className="size-4 text-primary" aria-hidden />
                    {ctx.criterionOf(t)?.text}
                  </span>
                </Field>
              ) : null}
              {doneWhen(t) ? (
                <Field label="Done when">{doneWhen(t)}</Field>
              ) : null}
              {t.brief ? (
                <Field label="Brief">
                  <p className="whitespace-pre-line">{t.brief}</p>
                </Field>
              ) : null}
              {t.channel ? <Field label="Where">{t.channel}</Field> : null}
              {outs?.length ? (
                <Field label="What it delivered">
                  <div className="flex flex-col gap-3">
                    {outs.map((o) => (
                      <div
                        key={o.id}
                        className="flex flex-col gap-2 rounded-lg bg-muted/50 p-3"
                      >
                        <p className="whitespace-pre-line text-sm">{o.text}</p>
                        {o.citations?.length ? (
                          <ul className="flex flex-col gap-0.5 text-xs">
                            {o.citations.map((c) => (
                              <li key={c.id}>
                                <a
                                  href={c.id}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="focus-ring text-primary underline-offset-4 hover:underline"
                                >
                                  {c.title ?? c.id}
                                </a>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        {o.text ? <DraftActions text={o.text} /> : null}
                        <span className="text-xs text-muted-foreground">
                          Draft by the agent. Check it before you use it.
                        </span>
                      </div>
                    ))}
                  </div>
                </Field>
              ) : null}
              {t.blockedReason ? (
                <Field label="Why it's stopped">
                  {t.blockedReason.type?.replaceAll("_", " ") ?? "Blocked"}
                  {t.blockedReason.resumesWhen
                    ? `. Goes on when ${t.blockedReason.resumesWhen}`
                    : ""}
                </Field>
              ) : null}
            </div>
            <div className="mt-auto flex flex-col gap-2 border-t border-border p-4">
              {actions.error && !busy ? (
                <p role="alert" className="text-sm text-destructive">
                  {actions.error}
                </p>
              ) : null}
              {asksYou ? (
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!reply.trim()) return;
                    void actions
                      .run(t, reply.trim(), ctx.briefOf(t))
                      .then((r) => r === "ok" && setReply(""));
                  }}
                >
                  <label
                    htmlFor="task-reply"
                    className="text-xs text-muted-foreground"
                  >
                    Answer {ctx.agentOf(t)?.name ?? "the agent"} and it picks
                    the Task up again
                  </label>
                  <Textarea
                    id="task-reply"
                    rows={3}
                    maxLength={1000}
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="e.g. The official page is https://..."
                  />
                  <Button
                    type="submit"
                    className="min-h-11"
                    disabled={busy || !reply.trim()}
                  >
                    {busy ? (
                      <LoaderIcon className="animate-spin" aria-hidden />
                    ) : (
                      <PlayIcon aria-hidden />
                    )}
                    {busy
                      ? `${ctx.agentOf(t)?.name ?? "The agent"} is working…`
                      : "Send and continue"}
                  </Button>
                </form>
              ) : null}
              {runnable(t) ? (
                <Button
                  className="min-h-11"
                  disabled={busy || Boolean(actions.progress)}
                  onClick={() => actions.run(t, undefined, ctx.briefOf(t))}
                >
                  {busy ? (
                    <LoaderIcon className="animate-spin" aria-hidden />
                  ) : (
                    <PlayIcon aria-hidden />
                  )}
                  {busy
                    ? `${ctx.agentOf(t)?.name ?? "The agent"} is working…`
                    : t.status === "failed"
                      ? "Try again"
                      : "Run now"}
                </Button>
              ) : null}
              {(t.assignee.type === "owner" ||
                t.status === "waiting_for_you") &&
              t.status !== "done" &&
              t.status !== "planned" ? (
                <Button
                  variant={asksYou ? "ghost" : "default"}
                  className="min-h-11"
                  disabled={busy}
                  onClick={() => actions.complete(t)}
                >
                  <CheckIcon aria-hidden />
                  {asksYou
                    ? "Mark it done without the agent"
                    : "I've done this"}
                </Button>
              ) : null}
              {t.status === "planned" ? (
                <p className="text-xs text-muted-foreground">
                  Starts once you approve the to-do list's budget.
                </p>
              ) : null}
              {needsYou(t) &&
              t.assignee.type !== "owner" &&
              t.status !== "waiting_for_you" ? (
                <Button className="min-h-11" onClick={onReview}>
                  <HandIcon aria-hidden />
                  Review and approve
                </Button>
              ) : null}
              <Button
                variant="outline"
                className="min-h-11"
                onClick={() => {
                  onClose();
                  openRight("chat");
                }}
              >
                <MessagesSquareIcon aria-hidden />
                Ask the main agent about this Task
              </Button>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

// ---------- the page ----------

export function TodoList({
  tasks,
  agents,
  agentOf,
  criteria,
  runs,
  dueOn,
  approval,
  onReview,
  spaceId,
}: {
  spaceId?: string;
  tasks: Task[];
  agents: TodoAgent[];
  agentOf: (t: Task) => TodoAgent | null;
  criteria: Criterion[];
  runs: Run[];
  dueOn?: string;
  /** The plan's budget waiting for a yes, if any. */
  approval: { title: string; detail: string } | null;
  onReview: () => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const view = viewOf(params.get("view"));
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const actions = useTaskActions();
  const ready = tasks.filter(runnable);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(el.tagName)) {
        e.preventDefault();
        search.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const setView = (v: View) => {
    const next = new URLSearchParams(params);
    if (v === "list") next.delete("view");
    else next.set("view", v);
    const qs = next.toString();
    router.replace((qs ? `${pathname}?${qs}` : pathname) as Route, {
      scroll: false,
    });
  };

  const room = useWorkroom((s) => s.room);
  const briefOf = (t: Task): Brief | undefined => {
    const agent = agentOf(t);
    const set = agent
      ? room?.agentSettings?.find(
          (a) => a.key === agent.name.trim().toLowerCase(),
        )
      : undefined;
    // The agent's own model, else its speed default (Fireworks Nexus).
    return set
      ? {
          instructions: set.instructions,
          skills: set.skills,
          model:
            set.model ??
            DEFAULT_AGENT_MODEL[set.speed === "thorough" ? "thorough" : "fast"],
        }
      : undefined;
  };
  const ctx: Ctx = {
    agentOf,
    briefOf,
    criterionOf: (t) => criteria.find((c) => c.id === t.criterionId),
    liveStep: (t) => {
      const run = runs.find(
        (r) =>
          r.subject.type === "task" &&
          r.subject.id === t.id &&
          (r.status === "running" || r.status === "waiting"),
      );
      return run ? (run.steps?.at(-1)?.action ?? "Starting") : undefined;
    },
    open: (t) => setOpenId(t.id),
  };

  const shown = tasks.filter(
    (t) =>
      matches(t, query) &&
      (!only ||
        (only === "__you"
          ? t.assignee.type === "owner"
          : agentOf(t)?.key === only)),
  );
  const s = stats(tasks);
  const yours = tasks.filter(needsYou).sort(byDue);
  const present = agents.filter((a) =>
    tasks.some((t) => agentOf(t)?.key === a.key),
  );
  const hasOwner = tasks.some((t) => t.assignee.type === "owner");
  const open = tasks.find((t) => t.id === openId) ?? null;

  return (
    <div className="flex flex-col gap-4">
      {/* what needs you (Blocked on You) */}
      {approval || yours.length ? (
        <section
          aria-label="Needs you"
          className="flex flex-col gap-2 rounded-xl border border-highlight/50 bg-highlight/5 p-3"
        >
          <span className="flex items-center gap-2 text-sm font-medium">
            <HandIcon className="size-4 text-highlight" aria-hidden />
            Needs you
            <span className="text-xs font-normal text-muted-foreground tabular-nums">
              {(approval ? 1 : 0) + yours.length}
            </span>
          </span>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {approval ? (
              <button
                type="button"
                onClick={onReview}
                className="motion-ui focus-ring flex min-h-14 w-72 shrink-0 flex-col items-start justify-center gap-0.5 rounded-lg border border-highlight bg-background px-3 text-left hover:shadow-sm"
              >
                <span className="text-sm font-medium">{approval.title}</span>
                <span className="inline-flex items-center gap-1 text-xs text-primary">
                  Review and approve <ArrowRightIcon className="size-3" />
                </span>
              </button>
            ) : null}
            {yours.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setOpenId(t.id)}
                className="motion-ui focus-ring flex min-h-14 w-64 shrink-0 flex-col items-start justify-center gap-0.5 rounded-lg border border-border bg-background px-3 text-left hover:border-highlight"
              >
                <span className="w-full truncate text-sm">{t.title}</span>
                <span className="text-xs text-muted-foreground">
                  {t.assignee.type === "owner"
                    ? "Only you can do this"
                    : (STATUS_WORD[t.status] ?? "")}
                  {t.dueAt ? ` · due ${dueText(t.dueAt)}` : ""}
                </span>
              </button>
            ))}
          </div>
        </section>
      ) : null}

      {/* run the list: every ready Task, one after another */}
      {ready.length || actions.progress ? (
        <section
          aria-label="Run the to-do list"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/40 bg-primary/5 p-3"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-medium">
              {actions.progress
                ? `Agents working: ${actions.progress.done} of ${actions.progress.total} done`
                : `${ready.length} ${ready.length === 1 ? "Task is" : "Tasks are"} ready for your agents`}
            </span>
            <span className="text-xs text-muted-foreground">
              They read public pages and write drafts. Nothing is sent, posted,
              paid or submitted.
            </span>
          </span>
          <Button
            className="min-h-11"
            disabled={Boolean(actions.progress) || Boolean(actions.busy)}
            onClick={() => actions.runAll(tasks, briefOf)}
          >
            {actions.progress ? (
              <LoaderIcon className="animate-spin" aria-hidden />
            ) : (
              <PlayIcon aria-hidden />
            )}
            {actions.progress ? "Working…" : "Start the agents"}
          </Button>
          {actions.error && !actions.progress ? (
            <p role="alert" className="w-full text-sm text-destructive">
              {actions.error}
            </p>
          ) : actions.note && !actions.progress ? (
            <p className="w-full text-sm text-muted-foreground">
              {actions.note} Press Start the agents again once it is done.
            </p>
          ) : null}
        </section>
      ) : null}

      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          role="tablist"
          aria-label="View"
          className="inline-flex rounded-lg bg-muted p-0.5"
        >
          {VIEWS.map((v) => {
            const Icon = VIEW_ICON[v];
            return (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={cn(
                  "motion-colors focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm",
                  view === v
                    ? "bg-background font-medium shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden />
                <span className="hidden @3xl:inline">{VIEW_LABEL[v]}</span>
              </button>
            );
          })}
        </div>
        <div className="relative min-w-40 flex-1">
          <label htmlFor="find-task" className="sr-only">
            Find a Task
          </label>
          <SearchIcon
            className="pointer-events-none absolute top-3.5 left-3 size-4 text-muted-foreground"
            aria-hidden
          />
          <Input
            id="find-task"
            ref={search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("");
            }}
            placeholder="Find a Task"
            className="min-h-11 pl-9"
          />
          <kbd className="pointer-events-none absolute top-3 right-3 rounded border border-border px-1.5 text-xs text-muted-foreground">
            /
          </kbd>
        </div>
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground tabular-nums">
          <span>
            <b className="font-medium text-foreground">{s.done}</b>/{s.total}{" "}
            done
          </span>
          <span>
            <b className="font-medium text-foreground">{s.working}</b> working
          </span>
          {s.credits ? (
            <span title="Credits used by agent runs, of what the plan expects">
              <b className="font-medium text-foreground">
                {runs.reduce((n, r) => n + (r.usedCredits ?? 0), 0)}
              </b>{" "}
              of {s.credits} credits used
            </span>
          ) : null}
        </span>
      </div>

      {/* agent filter */}
      {present.length + (hasOwner ? 1 : 0) > 1 ? (
        <div className="flex flex-wrap gap-1.5">
          {[
            { key: null as string | null, label: "Everyone" },
            ...(hasOwner ? [{ key: "__you", label: "You" }] : []),
            ...present.map((a) => ({ key: a.key, label: a.name })),
          ].map((f) => {
            const agent = present.find((a) => a.key === f.key) ?? null;
            return (
              <button
                key={f.key ?? "all"}
                type="button"
                aria-pressed={only === f.key}
                onClick={() => setOnly(f.key)}
                className={cn(
                  "motion-colors focus-ring inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs",
                  only === f.key
                    ? "bg-foreground text-background"
                    : "border border-border hover:bg-muted",
                )}
              >
                {agent ? (
                  <span
                    aria-hidden
                    className={cn(
                      "size-2 rounded-full",
                      TONE_BG[agent.tone % TONE_BG.length],
                    )}
                  />
                ) : null}
                {f.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {shown.length === 0 ? (
        <EmptyState
          title="No Task matches"
          description="Clear the search or pick Everyone."
        />
      ) : view === "lanes" ? (
        <LanesView tasks={shown} ctx={ctx} agents={agents} />
      ) : view === "criteria" ? (
        <CriteriaView tasks={shown} ctx={ctx} criteria={criteria} />
      ) : view === "timeline" ? (
        <TimelineView tasks={shown} ctx={ctx} agents={agents} dueOn={dueOn} />
      ) : view === "board" ? (
        <BoardView tasks={shown} ctx={ctx} />
      ) : (
        <ListView tasks={shown} ctx={ctx} criteria={criteria} />
      )}

      <TaskSheet
        task={open}
        actions={actions}
        spaceId={spaceId}
        ctx={ctx}
        onClose={() => setOpenId(null)}
        onReview={() => {
          setOpenId(null);
          onReview();
        }}
      />
    </div>
  );
}
