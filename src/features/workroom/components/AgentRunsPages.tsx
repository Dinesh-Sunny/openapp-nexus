"use client";

// Agents, Runs and Run trace pages of a Goal Workroom. Layout follows the
// canvas boards Agents, Runs, Trace and V2Agent; the run views follow Vercel
// Eve's Agent Runs: a session list, a step waterfall with durations, the
// Model / Tools / Other split and token totals. Real AgentRun data only.
import {
  ArrowLeftIcon,
  BotIcon,
  CircleIcon,
  CpuIcon,
  HandIcon,
  UsersIcon,
  WrenchIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ModelBadge } from "@/components/ModelBadge";
import { EmptyState, ErrorState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { client } from "@/lib/api/client";
import {
  agentName,
  formatMs,
  formatTokens,
  KIND_LABEL,
  type Run,
  runDuration,
  runsByDay,
  runTrigger,
  STATUS_LABEL,
  type Step,
  type StepKind,
  stepKind,
  TRIGGER_LABEL,
  type Trigger,
  tokenTotals,
  traceSplit,
  waterfall,
} from "../lib/runs.ts";
import { useWorkroom } from "./WorkroomProvider.tsx";

// ---------- data ----------

const LIVE = new Set<Run["status"]>(["running", "waiting"]);

export function useRuns(goalId: string) {
  const spaceId = useWorkroom((s) => s.goal?.spaceId);
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!spaceId) return;
    let cancelled = false;
    let timer = 0;
    const load = async () => {
      const { data, error: problem } = await client.GET("/agent-runs", {
        params: { query: { spaceId, goalId } },
      });
      if (cancelled) return;
      if (problem || !data) setError("We couldn't load this Goal's runs.");
      else {
        setRuns(data.items);
        setError(null);
      }
      // Poll fast only while something is live.
      const live = data?.items.some((r) => LIVE.has(r.status));
      timer = window.setTimeout(load, live ? 2000 : 15000);
    };
    void load();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [spaceId, goalId]);
  return { runs, error };
}

function useRun(runId: string) {
  const [run, setRun] = useState<Run | null>(null);
  const [children, setChildren] = useState<Run[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    void attempt;
    const load = async () => {
      const { data, error: problem } = await client.GET(
        "/agent-runs/{agentRunId}",
        {
          params: {
            path: { agentRunId: runId },
            query: { expand: "steps,citations" },
          },
        },
      );
      if (cancelled) return;
      if (problem || !data) {
        setError("We couldn't load this run.");
        return;
      }
      setRun(data);
      setError(null);
      const kids = await client.GET("/agent-runs", {
        params: { query: { spaceId: data.spaceId, parentRunId: runId } },
      });
      if (!cancelled && kids.data) setChildren(kids.data.items);
      if (LIVE.has(data.status)) timer = window.setTimeout(load, 2000);
    };
    void load();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [runId, attempt]);
  return { run, children, error, retry: () => setAttempt((n) => n + 1) };
}

// ---------- small parts ----------

const STATUS_DOT: Record<Run["status"], string> = {
  running: "text-primary",
  waiting: "text-highlight",
  done: "text-muted-foreground",
  failed: "text-destructive",
  stopped: "text-muted-foreground",
  interrupted: "text-destructive",
};

function StatusDot({ status }: { status: Run["status"] }) {
  return (
    <CircleIcon
      className={`size-2.5 shrink-0 fill-current ${STATUS_DOT[status]} ${
        status === "running" ? "animate-pulse" : ""
      }`}
      aria-hidden
    />
  );
}

export function StatusBadge({ status }: { status: Run["status"] }) {
  return (
    <Badge
      variant={
        status === "failed" || status === "interrupted"
          ? "destructive"
          : status === "running"
            ? "default"
            : "secondary"
      }
    >
      {STATUS_LABEL[status]}
    </Badge>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-medium">
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

const KIND_BAR: Record<StepKind, string> = {
  model: "bg-chart-1",
  tool: "bg-chart-2",
  handoff: "bg-chart-3",
  wait: "bg-highlight",
  other: "bg-muted-foreground",
};

const KIND_ICON: Record<StepKind, typeof CpuIcon> = {
  model: CpuIcon,
  tool: WrenchIcon,
  handoff: UsersIcon,
  wait: HandIcon,
  other: BotIcon,
};

const TRIGGER_BAR: Record<Trigger, string> = {
  check_in: "bg-chart-1",
  chat: "bg-chart-2",
  schedule: "bg-chart-3",
  approval: "bg-chart-4",
  setup: "bg-chart-5",
  owner: "bg-muted-foreground",
};

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-border p-4">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xl font-medium tabular-nums">{value}</span>
    </div>
  );
}

function time(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const FAILURE: Record<NonNullable<Run["failureClass"]>, string> = {
  retryable: "Failed on a temporary problem. Retry is safe.",
  needs_steering: "Stopped: it needs your direction to go on.",
  needs_approval: "Stopped: it needs your yes before the next step.",
  failed_closed: "Stopped to stay safe, before anything was spent.",
};

/** Why a run ended badly, and whether anything left Openapp. */
export function whyStopped(run: Run): string {
  const reason = run.failureClass
    ? FAILURE[run.failureClass]
    : run.status === "stopped"
      ? "Stopped by you."
      : (run.steps?.at(-1)?.because ?? "It stopped without a reason.");
  const sent = (run.steps ?? []).some(
    (s) => s.receipt?.type === "payment" || s.receipt?.type === "post",
  );
  return `${reason} ${sent ? "Some steps already went out: see the trace." : "Nothing was sent or spent."}`;
}

export function runTitle(run: Run) {
  if (run.summary) return run.summary;
  if (run.kind === "plan") return "Check-in: plan the next steps";
  if (run.kind === "sub") return run.spec?.role ?? "Subagent run";
  return "Agent run";
}

function Loading() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-20 w-full" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

// ---------- run list ----------

function RunList({ goalId, runs }: { goalId: string; runs: Run[] }) {
  if (runs.length === 0)
    return (
      <EmptyState
        title="No runs here yet"
        description="Runs appear the moment an agent starts working on this Goal."
      />
    );
  return (
    <ul className="flex flex-col divide-y divide-border rounded-xl border border-border">
      {runs.map((run) => {
        const tokens = tokenTotals(run);
        const name = agentName(run.agentId);
        return (
          <li key={run.id}>
            <Link
              href={`/goals/${goalId}/runs/${run.id}`}
              className="motion-colors focus-ring flex min-h-14 items-center gap-3 px-4 py-3 hover:bg-muted"
            >
              <StatusDot status={run.status} />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm font-medium">
                  {runTitle(run)}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {name} · {TRIGGER_LABEL[runTrigger(run)]} ·{" "}
                  {time(run.startedAt)}
                </span>
                {run.status === "failed" ||
                run.status === "stopped" ||
                run.status === "interrupted" ? (
                  <span className="text-xs">{whyStopped(run)}</span>
                ) : null}
              </div>
              <span className="hidden text-xs text-muted-foreground tabular-nums @2xl:inline">
                {run.steps?.length ?? 0} steps
              </span>
              <span className="hidden w-16 text-right text-xs text-muted-foreground tabular-nums @2xl:inline">
                {tokens
                  ? formatTokens(tokens.input + tokens.output)
                  : "no tokens"}
              </span>
              <span className="w-20 text-right text-xs tabular-nums">
                {formatMs(runDuration(run))}
              </span>
              <StatusBadge status={run.status} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function RunsOverTime({ runs }: { runs: Run[] }) {
  const days = runsByDay(runs, 14);
  const max = Math.max(
    1,
    ...days.map((d) => Object.values(d.counts).reduce((a, b) => a + b, 0)),
  );
  const used = new Set(
    days.flatMap((d) => Object.keys(d.counts)),
  ) as Set<Trigger>;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Runs over the last 14 days</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div
          className="flex h-28 items-end gap-1"
          role="img"
          aria-label={`Runs per day: ${days
            .map((d) => Object.values(d.counts).reduce((a, b) => a + b, 0))
            .join(", ")}`}
        >
          {days.map((d) => {
            const total = Object.values(d.counts).reduce((a, b) => a + b, 0);
            return (
              <div
                key={d.day}
                title={`${d.day}: ${total} ${total === 1 ? "run" : "runs"}`}
                className="flex h-full flex-1 flex-col justify-end"
              >
                <div
                  className="flex flex-col-reverse overflow-hidden rounded-sm"
                  style={{ height: `${(total / max) * 100}%` }}
                >
                  {(Object.keys(d.counts) as Trigger[]).map((t) => (
                    <div
                      key={t}
                      className={TRIGGER_BAR[t]}
                      style={{
                        height: `${((d.counts[t] ?? 0) / total) * 100}%`,
                      }}
                    />
                  ))}
                </div>
                {total === 0 ? <div className="h-px w-full bg-border" /> : null}
              </div>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          {[...used].map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5">
              <span className={`size-2 rounded-full ${TRIGGER_BAR[t]}`} />
              {TRIGGER_LABEL[t]}
            </span>
          ))}
          {used.size === 0 ? <span>No runs in this window</span> : null}
        </div>
      </CardContent>
    </Card>
  );
}

function totals(runs: Run[]) {
  let ms = 0;
  let tokens = 0;
  let credits = 0;
  for (const run of runs) {
    ms += runDuration(run) ?? 0;
    const t = tokenTotals(run);
    if (t) tokens += t.input + t.output;
    credits += run.usedCredits ?? 0;
  }
  return { ms, tokens, credits };
}

// ---------- pages ----------

type Filter = "all" | "running" | "waiting" | "failed";

/** Every run on this Goal (canvas Runs; Eve's runs list). */
export function RunsPage({ goalId }: { goalId: string }) {
  const { runs, error } = useRuns(goalId);
  const agent = useSearchParams().get("agent");
  const [filter, setFilter] = useState<Filter>("all");
  if (error) return <ErrorState message={error} />;
  if (!runs) return <Loading />;
  const mine = agent ? runs.filter((r) => r.agentId === agent) : runs;
  const shown = mine.filter((r) =>
    filter === "all"
      ? true
      : filter === "failed"
        ? r.status === "failed" || r.status === "interrupted"
        : r.status === filter,
  );
  const count = (f: Filter) =>
    mine.filter((r) =>
      f === "failed"
        ? r.status === "failed" || r.status === "interrupted"
        : r.status === f,
    ).length;
  const sum = totals(mine);
  if (mine.length === 0)
    return (
      <EmptyState
        title={
          agent ? `${agentName(agent)} hasn't run yet` : "No agent runs yet"
        }
        description="Every run shows up here live: each step, how long it took, the tokens it used and why it did it. Runs start once you agree what winning takes and approve the to-do list."
        action={
          <Link
            href={`/goals/${goalId}`}
            className="motion-colors focus-ring inline-flex min-h-11 items-center rounded-full bg-primary px-4 text-sm text-primary-foreground hover:bg-primary/90"
          >
            See what winning takes
          </Link>
        }
      />
    );
  return (
    <div className="flex flex-col gap-6">
      {agent ? (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Showing runs by</span>
          <Badge variant="outline">{agentName(agent)}</Badge>
          <Link
            href={`/goals/${goalId}/runs`}
            className="focus-ring text-primary underline-offset-4 hover:underline"
          >
            Show all
          </Link>
        </div>
      ) : null}
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4">
        <Stat label="Runs" value={String(mine.length)} />
        <Stat label="Agent time" value={sum.ms ? formatMs(sum.ms) : "-"} />
        <Stat
          label="Tokens"
          value={sum.tokens ? formatTokens(sum.tokens) : "none recorded"}
        />
        <Stat label="Credits used" value={String(sum.credits)} />
      </div>
      <RunsOverTime runs={mine} />
      <Tabs value={filter} onValueChange={(v) => setFilter(v as Filter)}>
        <TabsList>
          <TabsTrigger value="all">All {mine.length}</TabsTrigger>
          <TabsTrigger value="running">Running {count("running")}</TabsTrigger>
          <TabsTrigger value="waiting">Waiting {count("waiting")}</TabsTrigger>
          <TabsTrigger value="failed">Failed {count("failed")}</TabsTrigger>
        </TabsList>
      </Tabs>
      <RunList goalId={goalId} runs={shown} />
    </div>
  );
}

// ---------- trace ----------

function SplitBar({ steps, runMs }: { steps: Step[]; runMs?: number }) {
  const split = traceSplit(steps, runMs);
  if (!split || split.totalMs === 0)
    return (
      <p className="text-sm text-muted-foreground">
        This run's steps weren't timed.
      </p>
    );
  const parts = [
    { label: "Model", ms: split.model, cls: KIND_BAR.model },
    { label: "Tools", ms: split.tools, cls: KIND_BAR.tool },
    { label: "Other", ms: split.other, cls: KIND_BAR.other },
  ];
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-2 overflow-hidden rounded-full bg-muted">
        {parts.map((p) => (
          <div
            key={p.label}
            className={p.cls}
            style={{ width: `${(p.ms / split.totalMs) * 100}%` }}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {parts.map((p) => (
          <span key={p.label} className="inline-flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${p.cls}`} />
            {p.label} {Math.round((p.ms / split.totalMs) * 100)}%
          </span>
        ))}
      </div>
    </div>
  );
}

function Waterfall({
  run,
  selected,
  onSelect,
}: {
  run: Run;
  selected: number;
  onSelect: (i: number) => void;
}) {
  const lanes = waterfall(run);
  const runMs = runDuration(run) ?? 0;
  const span = Math.max(
    runMs,
    ...lanes.map((l) => l.offsetMs + (l.step.durationMs ?? 0)),
    1,
  );
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-5 gap-3 px-2 pb-1 text-xs text-muted-foreground">
        <span className="col-span-2">Step</span>
        <span className="col-span-3 flex justify-between tabular-nums">
          {ticks.map((t) => (
            <span key={t}>{formatMs(Math.round(span * t))}</span>
          ))}
        </span>
      </div>
      <ol className="flex flex-col gap-0.5">
        {lanes.map(({ step, index, offsetMs }) => {
          const kind = stepKind(step);
          const Icon = KIND_ICON[kind];
          const active = index === selected;
          const width =
            step.durationMs !== undefined
              ? Math.max(0.6, (step.durationMs / span) * 100)
              : 0;
          return (
            <li key={`${index}-${step.occurredAt}`}>
              <button
                type="button"
                aria-pressed={active}
                onClick={() => onSelect(index)}
                className={`motion-colors focus-ring grid min-h-11 w-full grid-cols-5 items-center gap-3 rounded-lg px-2 text-left ${
                  active ? "bg-muted" : "hover:bg-muted"
                }`}
              >
                <span className="col-span-2 flex min-w-0 items-center gap-2">
                  <Icon
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-label={KIND_LABEL[kind]}
                  />
                  <span className="truncate text-sm">{step.action}</span>
                </span>
                <span className="relative col-span-3 flex h-5 items-center">
                  <span className="absolute inset-x-0 h-px bg-border" />
                  {width ? (
                    <span
                      className={`absolute h-3 rounded-sm ${KIND_BAR[kind]}`}
                      style={{
                        left: `${(offsetMs / span) * 100}%`,
                        width: `${width}%`,
                      }}
                    />
                  ) : (
                    <span
                      className={`absolute size-2 rounded-full ${KIND_BAR[kind]}`}
                      style={{ left: `${(offsetMs / span) * 100}%` }}
                    />
                  )}
                  <span className="relative ml-auto rounded bg-background px-1 text-xs text-muted-foreground tabular-nums">
                    {kind === "wait" ? "waiting" : formatMs(step.durationMs)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap gap-4 px-2 pt-3 text-xs text-muted-foreground">
        {(Object.keys(KIND_LABEL) as StepKind[]).map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${KIND_BAR[k]}`} />
            {KIND_LABEL[k]}
          </span>
        ))}
      </div>
    </div>
  );
}

function receiptHref(goalId: string, step: Step) {
  const r = step.receipt;
  if (!r) return null;
  if (r.type === "approval")
    return { href: `/goals/${goalId}`, label: "Open the approval" };
  if (r.type === "output")
    return { href: `/goals/${goalId}/flow`, label: "See the output" };
  return null;
}

/** One run, step by step (canvas Trace; Eve's trace view). */
export function TracePage({
  goalId,
  runId,
}: {
  goalId: string;
  runId: string;
}) {
  const { run, children, error, retry } = useRun(runId);
  const [selected, setSelected] = useState(0);
  const [acting, setActing] = useState<string | null>(null);
  const act = async (op: "stop" | "retry") => {
    setActing(op === "stop" ? "Stopping…" : "Retrying…");
    const path = { agentRunId: runId };
    const { data, error: problem } =
      op === "stop"
        ? await client.POST("/agent-runs/{agentRunId}/stop", {
            params: { path },
            body: { scope: "run_and_children" },
          })
        : await client.POST("/agent-runs/{agentRunId}/retry", {
            params: {
              path,
              header: {
                "If-Match": run?.etag ?? "",
                "Idempotency-Key": crypto.randomUUID(),
              },
            },
          });
    if (problem || !data) {
      setActing(
        (problem as { detail?: string } | undefined)?.detail ??
          "That didn't work. Try again.",
      );
      return;
    }
    setActing(null);
    if (op === "retry")
      window.location.assign(`/goals/${goalId}/runs/${data.id}`);
    else retry();
  };
  if (error)
    return (
      <div className="flex flex-col gap-4">
        <Link
          href={`/goals/${goalId}/runs`}
          className="focus-ring inline-flex min-h-11 items-center gap-2 self-start text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" aria-hidden />
          All runs
        </Link>
        <ErrorState message={error} onRetry={retry} />
      </div>
    );
  if (!run) return <Loading />;
  const steps = run.steps ?? [];
  const step = steps[selected];
  const runMs = runDuration(run);
  const tokens = tokenTotals(run);
  const name = agentName(run.agentId);
  const receipt = step ? receiptHref(goalId, step) : null;
  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/goals/${goalId}/runs`}
        className="focus-ring inline-flex min-h-11 items-center gap-2 self-start text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeftIcon className="size-4" aria-hidden />
        All runs
      </Link>
      <div className="flex items-start gap-3">
        <Avatar name={name} />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-medium tracking-tight">
              {runTitle(run)}
            </h1>
            <StatusBadge status={run.status} />
          </div>
          {run.status === "failed" ||
          run.status === "stopped" ||
          run.status === "interrupted" ? (
            <p className="text-sm">{whyStopped(run)}</p>
          ) : null}
          <p className="text-sm text-muted-foreground">
            {name} · {TRIGGER_LABEL[runTrigger(run)]} · started{" "}
            {time(run.startedAt)} · {formatMs(runMs)}
            {LIVE.has(run.status) ? " · live" : ""}
          </p>
          {acting ? (
            <p role="status" className="text-xs text-muted-foreground">
              {acting}
            </p>
          ) : null}
        </div>
        {LIVE.has(run.status) ? (
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => void act("stop")}
          >
            Stop
          </Button>
        ) : run.status === "failed" || run.status === "stopped" ? (
          <Button
            variant="outline"
            className="min-h-11"
            onClick={() => void act("retry")}
          >
            Retry
          </Button>
        ) : null}
      </div>

      <div className="grid gap-6 @3xl:grid-cols-3">
        <Card className="@3xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-sm">
              {steps.length} {steps.length === 1 ? "step" : "steps"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {steps.length ? (
              <Waterfall run={run} selected={selected} onSelect={setSelected} />
            ) : (
              <p className="text-sm text-muted-foreground">
                No steps logged yet.
              </p>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          {step ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Step {selected + 1} · {KIND_LABEL[stepKind(step)]}
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                <p className="font-medium">{step.action}</p>
                <p>
                  <span className="font-medium">Because </span>
                  {step.because}
                </p>
                {step.tool ? (
                  <p className="font-mono text-xs text-muted-foreground">
                    {step.tool}
                  </p>
                ) : null}
                {step.model ? <ModelBadge model={step.model} /> : null}
                <p className="text-xs text-muted-foreground tabular-nums">
                  {formatMs(step.durationMs)}
                  {step.tokens
                    ? ` · ${formatTokens((step.tokens.input ?? 0) + (step.tokens.output ?? 0))} tokens`
                    : ""}
                </p>
                {receipt ? (
                  <Link
                    href={receipt.href as Route}
                    className="focus-ring text-primary underline-offset-4 hover:underline"
                  >
                    {receipt.label}
                  </Link>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                Time · {formatMs(runMs)}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <SplitBar steps={steps} runMs={runMs} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">
                Tokens
                {tokens
                  ? ` · ${formatTokens(tokens.input + tokens.output)}`
                  : ""}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1 text-sm tabular-nums">
              {tokens ? (
                <>
                  <p>Input {formatTokens(tokens.input)}</p>
                  <p>Cached {formatTokens(tokens.cached)}</p>
                  <p>Output {formatTokens(tokens.output)}</p>
                </>
              ) : (
                <p className="text-muted-foreground">
                  The model didn't report tokens for this run.
                </p>
              )}
              <p className="pt-2 text-xs text-muted-foreground">
                {run.usedCredits ?? 0} credits from your Space budget
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Runs on</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-1 text-sm">
              <ModelBadge model={run.modelVersion} />
              <p className="font-mono text-xs text-muted-foreground">
                prompt {run.promptVersion}
              </p>
            </CardContent>
          </Card>
          {run.handoffSummary ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">What it was asked</CardTitle>
              </CardHeader>
              <CardContent className="text-sm">
                {run.handoffSummary}
              </CardContent>
            </Card>
          ) : null}
          {run.nextPlan ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">What changes next</CardTitle>
              </CardHeader>
              <CardContent className="text-sm">{run.nextPlan}</CardContent>
            </Card>
          ) : null}
          {children.length ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Subagents</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-2 text-sm">
                {children.map((c) => (
                  <Link
                    key={c.id}
                    href={`/goals/${goalId}/runs/${c.id}`}
                    className="focus-ring flex items-center gap-2 underline-offset-4 hover:underline"
                  >
                    <StatusDot status={c.status} />
                    <span className="truncate">{runTitle(c)}</span>
                  </Link>
                ))}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
