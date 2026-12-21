// Pure data for the agent views (inspired by AffectUI's Agent Monitor,
// Agent Activity Log, Autonomy Dial and Memory Panel, built from our own
// AgentRun and Workroom data). No I/O; tested in agent-views.test.ts.
import type { AgentSettings } from "./agent-settings.ts";
import { agentName, type Run, type Step, stepKind } from "./runs.ts";

// ---------- monitor ----------

export type MonitorView = {
  current: Step | null;
  /** Finished steps, newest first. */
  done: Step[];
  total: number;
  live: boolean;
  /** When the current step started, for its live timer. */
  currentSince: string | null;
};

/** One run seen as "what it's doing now and what it just finished". */
export function monitorView(run: Run): MonitorView {
  const steps = run.steps ?? [];
  const live = run.status === "running" || run.status === "waiting";
  const current = live ? (steps.at(-1) ?? null) : null;
  const finished = live ? steps.slice(0, -1) : steps;
  return {
    current,
    done: [...finished].reverse(),
    total: steps.length,
    live,
    currentSince: current ? (steps.at(-2)?.occurredAt ?? run.startedAt) : null,
  };
}

// ---------- activity log ----------

export type LogEvent = {
  id: string;
  at: string;
  /** Who did it: the agent's name. */
  who: string;
  /** What it did, without the actor. */
  what: string;
  /** Tool or receipt shown as a chip. */
  chip?: string;
  kind: ReturnType<typeof stepKind>;
  /** 0 for the agent itself, 1+ for its helpers (sub-runs). */
  lane: number;
  waiting: boolean;
};

export type LogGroup = { id: string; title: string; events: LogEvent[] };

/**
 * An agent's runs as a readable log: one group per run (newest first), each
 * event "Who did what, in which tool". Helper runs (parentRunId) sit in
 * their own lane inside their parent's group.
 */
export function activityLog(runs: readonly Run[]): LogGroup[] {
  const byId = new Map(runs.map((r) => [r.id, r]));
  const parents = runs.filter(
    (r) => !r.parentRunId || !byId.has(r.parentRunId),
  );
  return [...parents]
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))
    .map((run) => {
      const kids = runs.filter((r) => r.parentRunId === run.id);
      const lanes = [run, ...kids];
      const events = lanes
        .flatMap((r, lane) =>
          (r.steps ?? []).map((s, i) => ({
            id: `${r.id}-${i}`,
            at: s.occurredAt,
            who: agentName(r.agentId),
            what: s.action,
            chip: s.tool ?? (s.receipt ? s.receipt.type : undefined),
            kind: stepKind(s),
            lane,
            waiting: stepKind(s) === "wait",
          })),
        )
        .sort((a, b) => a.at.localeCompare(b.at));
      return {
        id: run.id,
        title:
          run.summary ??
          (run.kind === "plan" ? "Check-in" : `Run ${run.id.slice(-4)}`),
        events,
      };
    })
    .filter((g) => g.events.length > 0);
}

// ---------- autonomy dial ----------

export type DialLevel = "always_ask" | "if_risky" | "full_auto";
export type Risk = "safe" | "risky" | "money";
export type DialTool = { id: string; label: string; risk: Risk };

const MONEY = /pay|spend|buy|book|charge|purchase/i;

export function toolRisk(
  tool: NonNullable<AgentSettings["tools"]>[number],
): Risk {
  if (MONEY.test(tool.id) || MONEY.test(tool.label)) return "money";
  return tool.needsYes ? "risky" : "safe";
}

export function dialLevel(settings: AgentSettings): DialLevel {
  return settings.autonomy === "run_free_tasks" ? "if_risky" : "always_ask";
}

/**
 * Which allowed tools run on their own and which ask first at a level.
 * Money always asks (Openapp rule R25), so "Full auto" is never offered.
 */
export function dialGroups(
  settings: AgentSettings,
  level: DialLevel = dialLevel(settings),
): { alone: DialTool[]; asks: DialTool[] } {
  const tools = (settings.tools ?? [])
    .filter((t) => t.on)
    .map((t) => ({ id: t.id, label: t.label, risk: toolRisk(t) }));
  const alone = tools.filter(
    (t) => t.risk === "safe" && level !== "always_ask",
  );
  const asks = tools.filter((t) => !alone.includes(t));
  return { alone, asks };
}

// ---------- memory ----------

export type MemoryItem = NonNullable<AgentSettings["memory"]>[number];
export type MemoryCategory = NonNullable<MemoryItem["category"]>;

export const MEMORY_LABEL: Record<MemoryCategory, string> = {
  preference: "Preferences",
  work: "Work",
  goal: "This Goal",
};

/** Memory grouped by category, in a fixed order; uncategorised counts as Goal. */
export function memoryGroups(
  memory: readonly MemoryItem[],
  only?: MemoryCategory,
): { category: MemoryCategory; items: MemoryItem[] }[] {
  const order: MemoryCategory[] = ["preference", "work", "goal"];
  return order
    .filter((c) => !only || c === only)
    .map((category) => ({
      category,
      items: memory.filter((m) => (m.category ?? "goal") === category),
    }))
    .filter((g) => g.items.length > 0);
}
