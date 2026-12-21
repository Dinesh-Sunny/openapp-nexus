// Pure helpers for the Agents, Runs and Run trace pages (Vercel Eve style):
// names, durations, the Model/Tools/Other split, token totals and runs per day.
// Nothing here guesses: a value that wasn't recorded comes back undefined.
import type { Schema } from "../../../lib/api/index.ts";

export type Run = Schema<"AgentRun">;
export type Step = NonNullable<Run["steps"]>[number];
export type StepKind = NonNullable<Step["kind"]>;
export type Trigger = NonNullable<Run["trigger"]>;

/** agt_LocalScout -> "Local scout"; agt_Planner -> "Planner". */
export function agentName(agentId: string): string {
  const raw = agentId.replace(/^agt_/, "").replace(/_/g, " ");
  const words = raw.replace(/([a-z])([A-Z])/g, "$1 $2").trim();
  if (!words) return "Agent";
  const lower = words.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

/** Wall time of a run; a running run counts up to `now`. */
export function runDuration(run: Run, now = Date.now()): number | undefined {
  const start = Date.parse(run.startedAt);
  if (Number.isNaN(start)) return undefined;
  const end = run.endedAt ? Date.parse(run.endedAt) : now;
  return Math.max(0, end - start);
}

/** Older steps have no kind: a tool name means a tool call, else other. */
export function stepKind(step: Step): StepKind {
  if (step.kind) return step.kind;
  if (step.receipt?.type === "approval") return "wait";
  return step.tool ? "tool" : "other";
}

/** What started the run. Plan runs are the Goal's Check-ins. */
export function runTrigger(run: Run): Trigger {
  if (run.trigger) return run.trigger;
  if (run.kind === "plan") return "check_in";
  if (run.kind === "generate") return "setup";
  return "owner";
}

export const TRIGGER_LABEL: Record<Trigger, string> = {
  chat: "Chat",
  check_in: "Check-in",
  schedule: "Schedule",
  approval: "After your yes",
  setup: "Setup",
  owner: "You started it",
};

export const KIND_LABEL: Record<StepKind, string> = {
  model: "Model",
  tool: "Tool",
  handoff: "Subagent",
  wait: "Waiting for you",
  other: "Other",
};

export type Split = {
  totalMs: number;
  model: number;
  tools: number;
  other: number;
};

/**
 * Share of measured time per kind (Eve's Model / Tools / Other bar).
 * Undefined when no step has a duration, so the page can say "not timed".
 */
export function traceSplit(
  steps: readonly Step[],
  runMs?: number,
): Split | undefined {
  let model = 0;
  let tools = 0;
  let measured = 0;
  let any = false;
  for (const step of steps) {
    if (step.durationMs === undefined) continue;
    any = true;
    measured += step.durationMs;
    const kind = stepKind(step);
    if (kind === "model") model += step.durationMs;
    else if (kind === "tool" || kind === "handoff") tools += step.durationMs;
  }
  if (!any) return undefined;
  const totalMs = Math.max(runMs ?? 0, measured);
  return { totalMs, model, tools, other: Math.max(0, totalMs - model - tools) };
}

export type Tokens = { input: number; cached: number; output: number };

/** Run usage if recorded, else the sum of step tokens, else undefined. */
export function tokenTotals(run: Run): Tokens | undefined {
  const sum: Tokens = { input: 0, cached: 0, output: 0 };
  let any = false;
  const add = (t?: Schema<"TokenUsage">) => {
    if (!t) return;
    any = true;
    sum.input += t.input ?? 0;
    sum.cached += t.cached ?? 0;
    sum.output += t.output ?? 0;
  };
  if (run.usage) add(run.usage);
  else for (const step of run.steps ?? []) add(step.tokens);
  return any ? sum : undefined;
}

export type Lane = { step: Step; index: number; offsetMs: number };

/**
 * Where each step sits on the waterfall: its start relative to the run
 * start. Steps logged at the same moment are laid end to end.
 */
export function waterfall(run: Run): Lane[] {
  const start = Date.parse(run.startedAt);
  let cursor = 0;
  return (run.steps ?? []).map((step, index) => {
    const at = Date.parse(step.occurredAt) - start;
    // occurredAt is when a step finished for some writers; never go backwards.
    const offsetMs = Math.max(
      cursor,
      Number.isNaN(at) ? cursor : at - (step.durationMs ?? 0),
    );
    cursor = offsetMs + (step.durationMs ?? 0);
    return { step, index, offsetMs };
  });
}

export type Day = { day: string; counts: Partial<Record<Trigger, number>> };

/** Runs per day for the last `days` days, newest last, split by trigger. */
export function runsByDay(
  runs: readonly Run[],
  days: number,
  now = new Date(),
): Day[] {
  const out: Day[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setUTCDate(d.getUTCDate() - i);
    out.push({ day: d.toISOString().slice(0, 10), counts: {} });
  }
  const index = new Map(out.map((d, i) => [d.day, i]));
  for (const run of runs) {
    const i = index.get(run.startedAt.slice(0, 10));
    if (i === undefined) continue;
    const day = out[i];
    if (!day) continue;
    const trigger = runTrigger(run);
    day.counts[trigger] = (day.counts[trigger] ?? 0) + 1;
  }
  return out;
}

export function formatMs(ms?: number): string {
  if (ms === undefined) return "not timed";
  if (ms < 1000) return `${ms} ms`;
  const s = ms / 1000;
  if (s < 60) return `${s < 10 ? s.toFixed(1) : Math.round(s)} s`;
  const m = Math.floor(s / 60);
  return `${m} min ${Math.round(s - m * 60)} s`;
}

export function formatTokens(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);
}

export const STATUS_LABEL: Record<Run["status"], string> = {
  running: "Running",
  waiting: "Waiting for you",
  done: "Done",
  failed: "Failed",
  stopped: "Stopped",
  interrupted: "Interrupted",
};
