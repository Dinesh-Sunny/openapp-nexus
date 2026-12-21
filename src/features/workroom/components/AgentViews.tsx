"use client";

// Our own agent views, built from AffectUI's Pro designs as inspiration
// (never their code): Agent Crew, Agent Monitor, Activity Log, Autonomy Dial
// and Memory Panel. Everything comes from real AgentRuns, Tasks and the
// Workroom; edits save through the Workroom store with Undo.
import {
  BotIcon,
  BrainIcon,
  BriefcaseIcon,
  CheckIcon,
  ChevronDownIcon,
  CircleIcon,
  CpuIcon,
  ExternalLinkIcon,
  HandIcon,
  HeartIcon,
  LockIcon,
  PlusIcon,
  SearchIcon,
  SparklesIcon,
  SquareIcon,
  TargetIcon,
  TriangleAlertIcon,
  UsersIcon,
  WalletIcon,
  WrenchIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { type FormEvent, type ReactNode, useEffect, useState } from "react";
import { openRight } from "@/components/shell/panel-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { client } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { type AgentSettings, newId } from "../lib/agent-settings.ts";
import {
  activityLog,
  type DialLevel,
  dialGroups,
  dialLevel,
  MEMORY_LABEL,
  type MemoryCategory,
  type MemoryItem,
  memoryGroups,
  monitorView,
  type Risk,
} from "../lib/agent-views.ts";
import { formatMs, type Run, stepKind } from "../lib/runs.ts";
import { useWorkroom, useWorkroomStore } from "./WorkroomProvider.tsx";

// ---------- shared bits ----------

export type CrewStatus =
  "working" | "waiting" | "done" | "failed" | "idle" | "new";

const STATUS: Record<CrewStatus, { label: string; cls: string }> = {
  working: { label: "Working", cls: "border-primary text-primary" },
  waiting: { label: "Needs you", cls: "border-highlight text-highlight" },
  done: { label: "Done", cls: "border-chart-3 text-chart-3" },
  failed: { label: "Stuck", cls: "border-destructive text-destructive" },
  idle: { label: "Idle", cls: "border-border text-muted-foreground" },
  new: { label: "Not started", cls: "border-border text-muted-foreground" },
};

export function StatusChip({ status }: { status: CrewStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-1.5 py-0.5 text-xs",
        STATUS[status].cls,
      )}
    >
      {status === "working" ? (
        <CircleIcon className="size-2 animate-pulse fill-current" aria-hidden />
      ) : status === "done" ? (
        <CheckIcon className="size-3" aria-hidden />
      ) : (
        <CircleIcon className="size-2 fill-current" aria-hidden />
      )}
      {STATUS[status].label}
    </span>
  );
}

const TONE = [
  "text-chart-1",
  "text-chart-2",
  "text-chart-3",
  "text-chart-4",
  "text-chart-5",
];
export const TONE_BG = [
  "bg-chart-1",
  "bg-chart-2",
  "bg-chart-3",
  "bg-chart-4",
  "bg-chart-5",
];

/** The agent mark: a 3x3 dot grid in the agent's colour (no stock avatars). */
export function AgentMark({ tone, lead }: { tone: number; lead?: boolean }) {
  if (lead)
    return (
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <SparklesIcon className="size-4" aria-hidden />
      </span>
    );
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-8 shrink-0 grid-cols-3 place-items-center rounded-lg bg-muted p-1.5",
        TONE[tone % TONE.length],
      )}
    >
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <span
          key={i}
          className={cn(
            "size-1 rounded-full bg-current",
            i % 2 ? "opacity-40" : "opacity-100",
          )}
        />
      ))}
    </span>
  );
}

function Meter({ value, tone }: { value: number; tone: number }) {
  return (
    <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
      <div
        className={cn(
          "motion-ui h-full rounded-full",
          TONE_BG[tone % TONE_BG.length],
        )}
        style={{ width: `${Math.round(Math.min(1, value) * 100)}%` }}
      />
    </div>
  );
}

function Tick({ since }: { since: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const s = Math.max(0, Math.floor((now - Date.parse(since)) / 1000));
  return (
    <span className="font-mono text-xs tabular-nums text-muted-foreground">
      {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
    </span>
  );
}

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });

// ---------- Agent Crew ----------

export type CrewNode = {
  key: string;
  name: string;
  subtitle: string;
  status: CrewStatus;
  activity: string;
  /** Done / total, or null when there is nothing to measure yet. */
  meter: { done: number; total: number } | null;
  tools: string[];
  handoff?: string;
  tone: number;
  href?: string;
  onOpen?: () => void;
  lead?: boolean;
  helpers: { key: string; name: string; status: CrewStatus }[];
};

/** Minimal card: mark, name, state and one line. Details wait in a quiet hover card. */
function CrewCard({ node }: { node: CrewNode }) {
  const quiet = node.status === "idle" || node.status === "new";
  const body = (
    <>
      <div className="flex items-center gap-2">
        <AgentMark tone={node.tone} lead={node.lead} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {node.name}
        </span>
        {quiet ? (
          <span
            className="size-2 shrink-0 rounded-full bg-muted-foreground/40"
            title={STATUS[node.status].label}
          />
        ) : (
          <StatusChip status={node.status} />
        )}
      </div>
      <p className="truncate text-xs text-muted-foreground">{node.activity}</p>
      {node.meter ? (
        <Meter
          value={node.meter.done / Math.max(1, node.meter.total)}
          tone={node.tone}
        />
      ) : null}
    </>
  );
  const cls = cn(
    "motion-ui focus-ring flex w-full flex-col gap-2 rounded-xl border bg-card px-3 py-2.5 text-left hover:bg-muted",
    node.status === "working" ? "shadow-sm ring-1 ring-primary/40" : undefined,
    node.lead ? "border-primary" : "border-border",
    node.status === "waiting" ? "border-highlight" : undefined,
  );
  const trigger = node.href ? (
    <Link href={node.href as Route} className={cls} />
  ) : (
    <button type="button" onClick={node.onOpen} className={cls} />
  );
  return (
    <Tooltip>
      <TooltipTrigger delay={450} render={trigger}>
        {body}
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        className="max-w-72 flex-col items-start gap-1.5 bg-popover p-3 text-popover-foreground shadow-md ring-1 ring-border"
      >
        <span className="font-medium">{node.name}</span>
        <span className="text-muted-foreground">{node.subtitle}</span>
        <span>{node.activity}</span>
        {node.meter ? (
          <span className="text-muted-foreground tabular-nums">
            {node.meter.done} of {node.meter.total} Tasks done
          </span>
        ) : null}
        {node.tools.length ? (
          <span className="text-muted-foreground">
            Uses {node.tools.join(", ")}
          </span>
        ) : null}
        {node.handoff ? (
          <span className="text-muted-foreground">Asked: {node.handoff}</span>
        ) : null}
        <span className="text-muted-foreground">
          {node.href ? "Click to open" : "Click to chat"}
        </span>
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * A connector that shows how work moves between agents: dashes travel along
 * it while work flows (working, needs you), and it settles when done or idle.
 */
function Wire({
  dir,
  status,
  className,
}: {
  dir: "v" | "h";
  status: CrewStatus;
  className?: string;
}) {
  const flowing = status === "working" || status === "waiting";
  return (
    <span
      aria-hidden
      className={cn(
        "motion-colors block",
        dir === "v" ? "w-0.5" : "h-0.5",
        flowing
          ? cn(
              dir === "v" ? "flow-v" : "flow-h",
              status === "working" ? "text-primary" : "text-highlight",
            )
          : status === "done"
            ? "bg-chart-3"
            : status === "failed"
              ? "bg-destructive"
              : "bg-border",
        className,
      )}
    />
  );
}

/** Strongest state among agents, for the shared rail. */
function railStatus(nodes: CrewNode[]): CrewStatus {
  const order: CrewStatus[] = [
    "waiting",
    "working",
    "failed",
    "done",
    "idle",
    "new",
  ];
  return order.find((s) => nodes.some((n) => n.status === s)) ?? "idle";
}

const LEGEND: { status: CrewStatus; label: string }[] = [
  { status: "working", label: "Work flowing" },
  { status: "waiting", label: "Waiting on you" },
  { status: "done", label: "Handed back" },
  { status: "idle", label: "Idle" },
];

/** Lead on top, its agents below as a connected row, helpers under each. */
export function AgentCrew({
  title,
  lead,
  agents,
}: {
  title: string;
  lead: CrewNode;
  agents: CrewNode[];
}) {
  const working = [lead, ...agents].filter(
    (n) => n.status === "working",
  ).length;
  const total =
    1 + agents.length + agents.reduce((n, a) => n + a.helpers.length, 0);
  return (
    <section
      aria-label="Agent crew"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4"
    >
      <header className="flex items-center justify-between gap-3 text-sm">
        <span className="truncate font-medium">{title}</span>
        <span className="shrink-0 text-muted-foreground">
          {working ? (
            <span className="text-primary">{working} working · </span>
          ) : null}
          {total} agents
        </span>
      </header>
      <div className="mx-auto w-full max-w-sm">
        <CrewCard node={lead} />
      </div>
      {agents.length ? (
        <div className="relative">
          {/* the lead hands work down; the rail carries it to every agent */}
          <Wire dir="v" status={railStatus(agents)} className="mx-auto h-5" />
          <Wire
            dir="h"
            status={railStatus(agents)}
            className="mx-8 @2xl:mx-16"
          />
          <ul className="grid grid-cols-1 gap-x-3 @2xl:grid-cols-2 @4xl:grid-cols-3">
            {agents.map((a, i) => (
              <li key={a.key} className="flex flex-col pb-3">
                {/* only the first row hangs off the rail */}
                <Wire
                  dir="v"
                  status={a.status}
                  className={cn(
                    "mx-auto h-5",
                    i === 1 && "invisible @2xl:visible",
                    i === 2 && "invisible @4xl:visible",
                    i > 2 && "invisible",
                  )}
                />
                <CrewCard node={a} />
                {a.helpers.length ? (
                  <ul className="ml-5 flex flex-col">
                    {a.helpers.map((h) => (
                      <li key={h.key} className="flex items-stretch">
                        <span className="flex w-4 flex-col">
                          <Wire dir="v" status={h.status} className="h-5" />
                          <Wire dir="h" status={h.status} className="w-4" />
                        </span>
                        <span className="mt-2 flex flex-1 items-center gap-2 rounded-lg border border-border bg-background px-2 py-1.5 text-xs">
                          <UsersIcon
                            className="size-3 text-muted-foreground"
                            aria-hidden
                          />
                          <span className="flex-1 truncate">{h.name}</span>
                          <StatusChip status={h.status} />
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-muted-foreground">
            {LEGEND.map((l) => (
              <span key={l.status} className="inline-flex items-center gap-2">
                <Wire dir="h" status={l.status} className="w-6" />
                {l.label}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}

// ---------- Agent Monitor ----------

const KIND_ICON = {
  model: CpuIcon,
  tool: WrenchIcon,
  handoff: UsersIcon,
  wait: HandIcon,
  other: BotIcon,
} as const;

/** One agent at work: current step with a live clock, what it just did, controls. */
export function AgentMonitor({
  goalId,
  name,
  model,
  run,
  tone,
}: {
  goalId: string;
  name: string;
  model: string;
  run?: Run;
  tone: number;
}) {
  const [stopping, setStopping] = useState<string | null>(null);
  const v = run ? monitorView(run) : null;
  const status: CrewStatus = !run
    ? "new"
    : run.status === "running"
      ? "working"
      : run.status === "waiting"
        ? "waiting"
        : run.status === "done"
          ? "done"
          : run.status === "failed" || run.status === "interrupted"
            ? "failed"
            : "idle";
  const stop = async () => {
    if (!run) return;
    setStopping("Stopping…");
    const { error } = await client.POST("/agent-runs/{agentRunId}/stop", {
      params: { path: { agentRunId: run.id } },
      body: { scope: "run_and_children" },
    });
    setStopping(
      error
        ? "Couldn't stop it. Try again."
        : "Stopped. Nothing else will run.",
    );
  };
  return (
    <section
      aria-label={`${name} now`}
      className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4"
    >
      <header className="flex items-center gap-3">
        <AgentMark tone={tone} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium">{name}</span>
          <span className="truncate text-xs text-muted-foreground">
            {model}
          </span>
        </span>
        {run?.usedCredits ? (
          <span className="font-mono text-xs tabular-nums text-muted-foreground">
            {run.usedCredits} credits
          </span>
        ) : null}
        <StatusChip status={status} />
      </header>
      {!run || !v ? (
        <p className="text-sm text-muted-foreground">
          Nothing running. Its first run starts when the Planner hands it a
          Task.
        </p>
      ) : (
        <>
          {v.current ? (
            <div className="flex items-center gap-3 rounded-xl bg-muted px-3 py-2.5">
              {(() => {
                const Icon = KIND_ICON[stepKind(v.current)];
                return <Icon className="size-4 shrink-0" aria-hidden />;
              })()}
              <span className="flex-1 truncate text-sm font-medium">
                {v.current.action}
              </span>
              {v.currentSince ? <Tick since={v.currentSince} /> : null}
            </div>
          ) : (
            <p className="text-sm">{run.summary ?? "Last run finished."}</p>
          )}
          <div className="flex gap-1" aria-hidden>
            {Array.from({ length: Math.max(1, v.total) }, (_, i) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: segments are positions, not items
                key={i}
                className={cn(
                  "h-1 flex-1 rounded-full",
                  i < v.done.length
                    ? TONE_BG[tone % TONE_BG.length]
                    : i === v.done.length && v.live
                      ? "animate-pulse bg-primary"
                      : "bg-muted",
                )}
              />
            ))}
          </div>
          <ol className="flex flex-col gap-1.5">
            {v.done.slice(0, 3).map((s) => {
              const Icon = KIND_ICON[stepKind(s)];
              return (
                <li
                  key={`${s.occurredAt}-${s.action}`}
                  className="flex items-center gap-3 text-sm text-muted-foreground"
                >
                  <Icon className="size-3.5 shrink-0" aria-hidden />
                  <span className="flex-1 truncate">{s.action}</span>
                  <span className="font-mono text-xs tabular-nums">
                    {formatMs(s.durationMs)}
                  </span>
                </li>
              );
            })}
          </ol>
          <footer className="flex flex-wrap items-center gap-2">
            {v.live ? (
              <Button
                variant="outline"
                size="sm"
                className="min-h-11"
                onClick={() => void stop()}
              >
                <SquareIcon aria-hidden />
                Stop
              </Button>
            ) : null}
            {stopping ? (
              <span role="status" className="text-xs text-muted-foreground">
                {stopping}
              </span>
            ) : null}
            <span className="ml-auto font-mono text-xs tabular-nums text-muted-foreground">
              {v.done.length}/{v.total}
            </span>
            <Link
              href={`/goals/${goalId}/runs/${run.id}`}
              className="focus-ring inline-flex min-h-11 items-center gap-1 rounded px-1 text-sm hover:underline"
            >
              Log
              <ExternalLinkIcon className="size-3.5" aria-hidden />
            </Link>
          </footer>
        </>
      )}
    </section>
  );
}

// ---------- Activity Log ----------

const LANE_X = ["left-1", "left-3", "left-5"];

export function ActivityLog({ runs }: { runs: Run[] }) {
  const groups = activityLog(runs);
  const count = groups.reduce((n, g) => n + g.events.length, 0);
  return (
    <section
      aria-label="Activity log"
      className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4"
    >
      <header className="flex items-center justify-between text-sm">
        <span className="font-medium">What it did</span>
        <span className="text-muted-foreground">{count} events</span>
      </header>
      {groups.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nothing yet. Every step it takes shows here, with the tool it used.
        </p>
      ) : (
        groups.slice(0, 4).map((g) => (
          <div key={g.id} className="flex flex-col gap-1">
            <span className="pl-8 text-xs text-muted-foreground">
              {g.title}
            </span>
            <ol className="relative flex flex-col">
              {[0, 1, 2]
                .filter((lane) => g.events.some((e) => e.lane === lane))
                .map((lane) => (
                  <span
                    key={`rail-${lane}`}
                    aria-hidden
                    className={cn(
                      "absolute top-2 bottom-2 w-px bg-primary/50",
                      LANE_X[lane],
                    )}
                  />
                ))}
              {g.events.map((e) => (
                <li
                  key={e.id}
                  className="relative flex min-h-9 items-center gap-2 pl-8 text-sm"
                >
                  <span
                    aria-hidden
                    className={cn(
                      "absolute size-2 -translate-x-1/2 rounded-full",
                      LANE_X[Math.min(2, e.lane)],
                      e.waiting ? "bg-highlight" : "bg-primary",
                    )}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{e.who}</span>{" "}
                    <span className="text-muted-foreground">{e.what}</span>
                    {e.chip ? (
                      <span className="ml-1.5 rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs">
                        {e.chip}
                      </span>
                    ) : null}
                  </span>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {time(e.at)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))
      )}
    </section>
  );
}

// ---------- Autonomy Dial ----------

function useSaveAgent(agent: AgentSettings) {
  const store = useWorkroomStore();
  return (patch: Partial<AgentSettings>, label: string) =>
    store
      ?.getState()
      .saveAgent({ ...agent, ...patch }, `${agent.name}: ${label}`);
}

const RISK: Record<Risk, ReactNode> = {
  safe: null,
  risky: (
    <Badge variant="outline" className="gap-1 border-chart-4 text-chart-4">
      <TriangleAlertIcon className="size-3" aria-hidden />
      Risky
    </Badge>
  ),
  money: (
    <Badge
      variant="outline"
      className="gap-1 border-destructive text-destructive"
    >
      <WalletIcon className="size-3" aria-hidden />
      Money
    </Badge>
  ),
};

/** What it may do without asking: Always ask / If risky; money always asks. */
export function AutonomyDial({
  agent,
  approved,
  earnAfter,
}: {
  agent: AgentSettings;
  approved: number;
  earnAfter: number;
}) {
  const save = useSaveAgent(agent);
  const level = dialLevel(agent);
  const { alone, asks } = dialGroups(agent, level);
  const earned = approved >= earnAfter;
  const levels: {
    id: DialLevel;
    label: string;
    locked: boolean;
    why: string;
  }[] = [
    { id: "always_ask", label: "Always ask", locked: false, why: "" },
    {
      id: "if_risky",
      label: "If risky",
      locked: !earned,
      why: `Unlocks after ${earnAfter} approvals (${approved} so far)`,
    },
    {
      id: "full_auto",
      label: "Full auto",
      locked: true,
      why: "Not offered: money, posting and submitting always ask you",
    },
  ];
  return (
    <section
      aria-label="Autonomy"
      className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4"
    >
      <header className="flex flex-col">
        <span className="font-medium">How much {agent.name} does alone</span>
        <span className="text-xs text-muted-foreground">
          You can switch back any time. Never more than your Space allows.
        </span>
      </header>
      <div
        role="radiogroup"
        aria-label="Autonomy level"
        className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
      >
        {levels.map((l) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={level === l.id}
            disabled={l.locked}
            title={l.locked ? l.why : undefined}
            onClick={() =>
              save(
                {
                  autonomy:
                    l.id === "if_risky" ? "run_free_tasks" : "ask_first",
                },
                l.id === "if_risky"
                  ? "does safe steps alone"
                  : "always asks first",
              )
            }
            className={cn(
              "motion-colors focus-ring inline-flex min-h-11 items-center justify-center gap-1 rounded-lg text-sm disabled:cursor-not-allowed disabled:opacity-50",
              level === l.id
                ? "bg-background font-medium shadow-sm"
                : "hover:bg-background/60",
            )}
          >
            {l.locked ? <LockIcon className="size-3" aria-hidden /> : null}
            {l.label}
          </button>
        ))}
      </div>
      {!earned ? (
        <p className="text-xs text-muted-foreground">{levels[1]?.why}</p>
      ) : null}
      <div className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground">
          Runs on its own <span className="tabular-nums">{alone.length}</span>
        </span>
        {alone.length ? (
          alone.map((t) => (
            <span
              key={t.id}
              className="flex min-h-9 items-center gap-2 text-sm"
            >
              <CheckIcon className="size-4 text-chart-3" aria-hidden />
              {t.label}
            </span>
          ))
        ) : (
          <span className="text-sm text-muted-foreground">
            Nothing, it asks first.
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground">
          Asks you first <span className="tabular-nums">{asks.length}</span>
        </span>
        {asks.map((t) => (
          <span key={t.id} className="flex min-h-9 items-center gap-2 text-sm">
            <HandIcon className="size-4 text-highlight" aria-hidden />
            <span className="flex-1">{t.label}</span>
            {RISK[t.risk]}
            {t.risk === "money" ? (
              <LockIcon
                className="size-3.5 text-muted-foreground"
                aria-hidden
              />
            ) : null}
          </span>
        ))}
      </div>
    </section>
  );
}

// ---------- Memory Panel ----------

const MEMORY_ICON = {
  preference: HeartIcon,
  work: BriefcaseIcon,
  goal: TargetIcon,
} as const;

function ago(iso?: string) {
  if (!iso) return "";
  const d = Math.max(0, Date.now() - Date.parse(iso));
  const m = Math.round(d / 60000);
  if (m < 60) return `${Math.max(1, m)}m`;
  const h = Math.round(m / 60);
  if (h < 48) return `${h}h`;
  return `${Math.round(h / 24)}d`;
}

/** Agent memory (after affectUI Agent / Memory): what this agent knows,
 * grouped by where it applies, with where each came from; pick one to see
 * the details and edit, pause or forget it. */
export function MemoryPanel({ agent }: { agent: AgentSettings }) {
  const save = useSaveAgent(agent);
  const undo = useWorkroom((s) => s.undo);
  const activity = useWorkroom((s) => s.activity);
  const memory = agent.memory ?? [];
  const [tab, setTab] = useState<"saved" | "paused">("saved");
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const [category, setCategory] = useState<MemoryCategory>("goal");
  const [forgot, setForgot] = useState<{ text: string } | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [closed, setClosed] = useState<Set<MemoryCategory>>(new Set());
  const on = agent.useMemory !== false;
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const pool = memory.filter(
    (m) =>
      (tab === "paused" ? m.paused : !m.paused) &&
      (!q || m.text.toLowerCase().includes(q)),
  );
  const groups = memoryGroups(pool);
  const current = memory.find((m) => m.id === open) ?? null;
  const set = (id: string, patch: Partial<MemoryItem>, label: string) =>
    save(
      { memory: memory.map((x) => (x.id === id ? { ...x, ...patch } : x)) },
      label,
    );
  const add = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    save(
      {
        memory: [
          ...memory,
          {
            id: newId("mem"),
            text: text.trim(),
            source: "You added",
            at: new Date().toISOString(),
            category,
          },
        ],
      },
      `will remember "${text.trim().slice(0, 40)}"`,
    );
    setText("");
    setAdding(false);
  };
  const forget = (id: string, t: string) => {
    save(
      { memory: memory.filter((m) => m.id !== id) },
      `forgot "${t.slice(0, 40)}"`,
    );
    setForgot({ text: t });
    setOpen(null);
  };
  const saved = memory.filter((m) => !m.paused).length;
  return (
    <section aria-label="Memory" className="flex flex-col gap-3">
      <header className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1">
          {(
            [
              ["saved", `Saved ${saved}`],
              ["paused", `Paused ${memory.length - saved}`],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              aria-pressed={tab === k}
              onClick={() => setTab(k)}
              className={cn(
                "motion-colors focus-ring min-h-9 rounded-full px-3 text-xs",
                tab === k
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="relative ml-auto min-w-40 flex-1 @2xl:max-w-64">
          <SearchIcon
            className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            aria-label="Search memory"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search memory"
            className="focus-ring min-h-9 w-full rounded-full border border-border bg-background pr-3 pl-8 text-sm"
          />
        </label>
        <Button
          size="sm"
          className="rounded-full"
          onClick={() => setAdding(true)}
        >
          <PlusIcon aria-hidden />
          Remember
        </Button>
        <label className="inline-flex min-h-9 items-center gap-2 text-xs text-muted-foreground">
          <input
            type="checkbox"
            checked={on}
            onChange={(e) =>
              save(
                { useMemory: e.target.checked },
                e.target.checked
                  ? "uses its memory"
                  : "stopped using its memory",
              )
            }
            className="focus-ring size-4 accent-primary"
          />
          Use memory
        </label>
      </header>

      {adding ? (
        <form
          onSubmit={add}
          className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-3"
        >
          <input
            aria-label="What should it remember"
            // biome-ignore lint/a11y/noAutofocus: opened by the user's own click
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g. I enter solo, online only"
            className="focus-ring min-h-10 min-w-48 flex-1 rounded-lg border border-border bg-background px-3 text-sm"
          />
          <select
            aria-label="Applies to"
            value={category}
            onChange={(e) => setCategory(e.target.value as MemoryCategory)}
            className="focus-ring min-h-10 rounded-lg border border-border bg-background px-2 text-sm"
          >
            <option value="goal">This Goal</option>
            <option value="preference">About you</option>
            <option value="work">Your work</option>
          </select>
          <Button type="submit" disabled={!text.trim()}>
            Remember
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setAdding(false)}
          >
            Cancel
          </Button>
        </form>
      ) : null}

      <div className="memory-layout grid gap-3">
        <div
          className={cn(
            "flex min-w-0 flex-col gap-2 rounded-2xl border border-border bg-card p-2",
            on ? undefined : "opacity-60",
          )}
        >
          {groups.length === 0 ? (
            <p className="p-3 text-sm text-muted-foreground">
              {tab === "paused"
                ? "Nothing paused."
                : "Nothing remembered yet. Add what it should always keep in mind."}
            </p>
          ) : (
            groups.map((g) => {
              const Icon = MEMORY_ICON[g.category];
              const shut = closed.has(g.category);
              return (
                <div key={g.category} className="flex flex-col">
                  <button
                    type="button"
                    aria-expanded={!shut}
                    onClick={() =>
                      setClosed((s) => {
                        const n = new Set(s);
                        if (n.has(g.category)) n.delete(g.category);
                        else n.add(g.category);
                        return n;
                      })
                    }
                    className="motion-colors focus-ring flex items-center gap-2 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium"
                  >
                    <Icon className="size-3.5 text-highlight" aria-hidden />
                    {MEMORY_LABEL[g.category]}
                    <span className="tabular-nums text-muted-foreground">
                      {g.items.length}
                    </span>
                    <ChevronDownIcon
                      className={cn(
                        "ml-auto size-3.5 transition-transform",
                        shut && "-rotate-90",
                      )}
                      aria-hidden
                    />
                  </button>
                  {shut
                    ? null
                    : g.items.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setOpen(open === m.id ? null : m.id)}
                          className={cn(
                            "motion-colors focus-ring flex items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-muted/60",
                            open === m.id && "bg-muted",
                          )}
                        >
                          <BrainIcon
                            className="size-3.5 shrink-0 text-muted-foreground"
                            aria-hidden
                          />
                          <span className="min-w-0 flex-1 truncate text-sm">
                            {m.text}
                          </span>
                          <span className="hidden max-w-28 truncate text-xs text-muted-foreground @2xl:inline">
                            {m.source}
                          </span>
                          <span className="w-8 text-right text-xs tabular-nums text-muted-foreground">
                            {ago(m.at)}
                          </span>
                        </button>
                      ))}
                </div>
              );
            })
          )}
        </div>

        {current ? (
          <aside className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
            {editing === current.id ? (
              <textarea
                aria-label="Edit memory"
                // biome-ignore lint/a11y/noAutofocus: opened by the user's own click
                autoFocus
                defaultValue={current.text}
                maxLength={200}
                onBlur={(e) => {
                  const t = e.target.value.trim();
                  if (t && t !== current.text)
                    set(
                      current.id,
                      { text: t },
                      `now remembers "${t.slice(0, 40)}"`,
                    );
                  setEditing(null);
                }}
                className="focus-ring min-h-20 rounded-lg border border-primary bg-background p-2 text-sm"
              />
            ) : (
              <p className="text-sm font-semibold">{current.text}</p>
            )}
            <dl className="memory-facts grid gap-x-3 gap-y-2 text-sm">
              <dt className="text-muted-foreground">Applies to</dt>
              <dd>{MEMORY_LABEL[current.category ?? "goal"]}</dd>
              <dt className="text-muted-foreground">Learned</dt>
              <dd>
                {current.source}
                {current.at ? (
                  <span className="text-muted-foreground">
                    {" "}
                    · {ago(current.at)} ago
                  </span>
                ) : null}
              </dd>
              <dt className="text-muted-foreground">Status</dt>
              <dd>{current.paused ? "Paused, not used" : "In use"}</dd>
            </dl>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setEditing(current.id)}
              >
                Edit
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  set(
                    current.id,
                    { paused: !current.paused },
                    `${current.paused ? "uses again" : "paused"} "${current.text.slice(0, 40)}"`,
                  )
                }
              >
                {current.paused ? "Resume" : "Pause"}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-destructive"
                onClick={() => forget(current.id, current.text)}
              >
                Forget
              </Button>
            </div>
          </aside>
        ) : (
          <aside className="hidden rounded-2xl border border-dashed border-border p-4 text-sm text-muted-foreground @3xl:block">
            Pick a memory to see where it came from and to edit, pause or forget
            it. Paused memories are kept but not used.
          </aside>
        )}
      </div>

      {forgot ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm"
        >
          <span className="min-w-0 flex-1 truncate">
            Forgot "{forgot.text}"
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              const entry = activity.find((a) =>
                a.label.endsWith(`forgot "${forgot.text.slice(0, 40)}"`),
              );
              if (entry) undo(entry.at);
              setForgot(null);
            }}
          >
            Undo
          </Button>
        </div>
      ) : null}
    </section>
  );
}

/** Small button that opens the main agent's chat. */
export function AskLeadButton({ children }: { children: ReactNode }) {
  return (
    <Button
      variant="outline"
      className="min-h-11"
      onClick={() => openRight("chat")}
    >
      {children}
    </Button>
  );
}
