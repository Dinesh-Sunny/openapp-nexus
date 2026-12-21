"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { openRight } from "@/components/shell/panel-state";
import { EmptyState, ErrorState } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { isPlaybookPick, useCriteria } from "@/features/goal-plan/client";
import { agentModel } from "@/lib/ai/catalog";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { sectionKey } from "../lib/agent-crud.ts";
import { type AgentSettings, findAgent } from "../lib/agent-settings.ts";
import type { Item } from "../lib/kit.ts";
import { agentName, type Run } from "../lib/runs.ts";
import { useApprovedCount } from "./AgentSettingsTabs.tsx";
import { AgentCrew, type CrewNode, type CrewStatus } from "./AgentViews.tsx";
import { AgentWorkspace } from "./AgentWorkspace.tsx";
import { useApprovalDecision } from "./PlanPages.tsx";
import { type TodoAgent, TodoList } from "./TodoList.tsx";
import { useAction } from "./use-action.ts";
import { useWorkroom } from "./WorkroomProvider.tsx";

type Task = Schema<"Task">;
const LIVE = new Set<Run["status"]>(["running", "waiting"]);

// ---------- data ----------

export function useGoalRuns(goalId: string) {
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
      if (problem || !data) setError("We couldn't load this Goal's agents.");
      else {
        setRuns(data.items);
        setError(null);
      }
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

export type Member = {
  key: string;
  name: string;
  item?: Item;
  runs: Run[];
  /** Helper runs started by this agent's runs (sub-agents). */
  subRuns: Run[];
  tasks: Task[];
  tone: number;
  /** A built-in lead agent's job line (Planner). */
  lead?: string;
};

const key = (name: string) => name.trim().toLowerCase();

function assigneeName(task: Task): string | null {
  return task.assignee.type === "agent"
    ? agentName(task.assignee.agentId)
    : null;
}

/** Agents the Workroom planned, plus any agent that ran or owns a Task. */
export function useTeam(runs: Run[] | null, tasks: Task[]): Member[] {
  const room = useWorkroom((s) => s.room);
  return useMemo(() => {
    const items = room?.sections.find((s) => s.kind === "agents")?.items ?? [];
    const byKey = new Map<string, Member>();
    const ensure = (name: string, item?: Item) => {
      const k = key(name);
      const found = byKey.get(k);
      if (found) {
        if (item && !found.item) found.item = item;
        return found;
      }
      const m: Member = {
        key: k,
        name,
        item,
        runs: [],
        subRuns: [],
        tasks: [],
        tone: byKey.size % 5,
      };
      byKey.set(k, m);
      return m;
    };
    // The Planner leads every Goal: it turns what winning takes into Tasks.
    ensure("Planner").lead =
      "Its job: turn what winning takes into a to-do list and a budget, then ask your yes";
    for (const item of items) ensure(item.title, item);
    const all = runs ?? [];
    const ids = new Set(all.map((r) => r.id));
    // Top-level runs make the team; helper runs sit under their parent's agent.
    for (const run of all)
      if (!run.parentRunId || !ids.has(run.parentRunId))
        ensure(agentName(run.agentId)).runs.push(run);
    for (const run of all) {
      if (!run.parentRunId || !ids.has(run.parentRunId)) continue;
      const parent = [...byKey.values()].find((m) =>
        m.runs.some((r) => r.id === run.parentRunId),
      );
      parent?.subRuns.push(run);
    }
    for (const task of tasks) {
      const name = assigneeName(task);
      if (name) ensure(name).tasks.push(task);
    }
    return [...byKey.values()];
  }, [room, runs, tasks]);
}

type Status = "working" | "approval" | "failed" | "idle" | "new";

function memberStatus(m: Member): Status {
  if (
    m.runs.some((r) => r.status === "waiting") ||
    m.tasks.some((t) => t.status === "waiting_for_you")
  )
    return "approval";
  if (
    m.runs.some((r) => r.status === "running") ||
    m.tasks.some((t) => t.status === "running")
  )
    return "working";
  if (m.runs[0]?.status === "failed") return "failed";
  return m.runs.length || m.tasks.length ? "idle" : "new";
}

function nowLine(m: Member): string {
  const live = m.runs.find((r) => LIVE.has(r.status));
  if (live)
    return live.summary ?? live.steps?.at(-1)?.action ?? "Working on a run";
  const task = m.tasks.find(
    (t) => t.status === "running" || t.status === "waiting_for_you",
  );
  if (task) return task.title;
  // Not running: its next Task, else the last one it finished. Live data
  // beats the job text written when the Workroom was made.
  const next = m.tasks.find(
    (t) => t.status === "planned" || t.status === "queued",
  );
  if (next) return `Next: ${next.title}`;
  const done = m.tasks.filter((t) => t.status === "done").at(-1);
  if (done) return `Done: ${done.title}`;
  if (m.lead) return m.lead;
  if (m.item?.detail) return `Its job: ${m.item.detail}`;
  return "Waiting for its first Task";
}

function Loading() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-3">
      {/* the team map card with its agent rows */}
      <Skeleton className="h-96 w-full rounded-2xl" />
    </div>
  );
}

/** The agent team page: cards, then the pipeline; ?agent=<name> opens one agent. */
const CREW_STATUS: Record<Status, CrewStatus> = {
  working: "working",
  approval: "waiting",
  failed: "failed",
  idle: "idle",
  new: "new",
};

function crewNode(
  goalId: string,
  m: Member,
  settings: AgentSettings,
): CrewNode {
  const tools = (settings.tools ?? []).filter((t) => t.on).map((t) => t.label);
  return {
    key: m.key,
    name: m.name,
    subtitle: agentModel(settings)?.name ?? "Fast model",
    status: CREW_STATUS[memberStatus(m)],
    activity: nowLine(m),
    meter: m.tasks.length
      ? {
          done: m.tasks.filter((t) => t.status === "done").length,
          total: m.tasks.length,
        }
      : null,
    tools,
    handoff: m.runs[0]?.handoffSummary,
    tone: m.tone,
    href: `/goals/${goalId}/agents?agent=${encodeURIComponent(m.key)}`,
    helpers: [
      ...m.subRuns.map((r) => ({
        key: r.id,
        name: agentName(r.agentId),
        status: (r.status === "running"
          ? "working"
          : r.status === "waiting"
            ? "waiting"
            : r.status === "done"
              ? "done"
              : r.status === "failed"
                ? "failed"
                : "idle") as CrewStatus,
      })),
      ...(settings.subagents ?? [])
        .filter((h) => !m.subRuns.some((r) => agentName(r.agentId) === h.name))
        .map((h) => ({ key: h.id, name: h.name, status: "idle" as const })),
    ],
  };
}

/** The agent team as a crew (lead on top, agents below), or one agent. */
export function TeamPage({ goalId }: { goalId: string }) {
  const { runs, error } = useGoalRuns(goalId);
  const ctl = useApprovalDecision(goalId);
  const team = useTeam(runs, ctl.plan.tasks);
  const room = useWorkroom((s) => s.room);
  const phase = useWorkroom((s) => s.phase);
  const goalTitle = useWorkroom((s) => s.goal?.title ?? "This Goal");
  const selectedKey = useSearchParams().get("agent");
  if (error) return <ErrorState message={error} />;
  if (!runs) return <Loading />;
  const selected = selectedKey
    ? team.find((m) => m.key === selectedKey)
    : undefined;
  if (selected) return <AgentView goalId={goalId} m={selected} />;
  const writing = phase === "writing" || phase === "loading";
  const lead: CrewNode = {
    key: "main",
    name: "Main agent",
    subtitle: "Lead · runs this Workroom",
    status: writing ? "working" : "idle",
    activity: writing
      ? "Writing this Workroom from your setup answers"
      : "Answers you in Chat and proposes changes; nothing changes until you tap Apply",
    meter: null,
    tools: [],
    tone: 0,
    lead: true,
    onOpen: () => openRight("chat"),
    helpers: [],
  };
  return (
    <div className="flex flex-col gap-4">
      <AgentCrew
        title={goalTitle}
        lead={lead}
        agents={team.map((m) =>
          crewNode(goalId, m, findAgent(room, m.name, m.item).settings),
        )}
      />
      <Link
        href={`/goals/${goalId}/flow`}
        className="focus-ring self-start text-sm text-primary underline-offset-4 hover:underline"
      >
        See every Task and who does it in Flow
      </Link>
    </div>
  );
}

/** Every Task on the Goal as a board (Flow page). */
/** The Goal's to-do list page: real Tasks in four views, plus what needs you. */
export function TaskPipeline({ goalId }: { goalId: string }) {
  const { runs } = useGoalRuns(goalId);
  const ctl = useApprovalDecision(goalId);
  const { plan, decision, openSheet, sheet } = ctl;
  const team = useTeam(runs, plan.tasks);
  const criteria = useCriteria(goalId).items ?? [];
  const dueOn = useWorkroom((s) => s.goal?.dueOn);
  const agents: TodoAgent[] = team.map((m) => ({
    key: m.key,
    name: m.name,
    tone: m.tone,
  }));
  const agentOf = (t: Task) => {
    const n = assigneeName(t);
    return n ? (agents.find((a) => a.key === key(n)) ?? null) : null;
  };
  if (plan.phase === "loading") return <Loading />;
  if (plan.tasks.length === 0)
    return (
      <EmptyState
        title="No Tasks yet"
        description="Agree what winning takes on the Overview and the Planner turns it into a to-do list for your agents."
        action={
          <Button
            nativeButton={false}
            render={<Link href={`/goals/${goalId}`} />}
          >
            See what winning takes
          </Button>
        }
      />
    );
  return (
    <>
      <TodoList
        tasks={plan.tasks}
        agents={agents}
        agentOf={agentOf}
        criteria={criteria}
        runs={runs ?? []}
        dueOn={dueOn}
        approval={
          decision
            ? { title: decision.title, detail: decision.detail ?? "" }
            : null
        }
        onReview={openSheet}
        spaceId={plan.goal?.spaceId}
      />
      {sheet}
    </>
  );
}

// ---------- one agent ----------

function time(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function AgentView({ goalId, m }: { goalId: string; m: Member }) {
  const room = useWorkroom((s) => s.room);
  const { settings } = findAgent(room, m.name, m.item);
  const approved = useApprovedCount();
  const section = sectionKey(useSearchParams().get("s"));
  return (
    <AgentWorkspace
      goalId={goalId}
      agent={settings}
      status={CREW_STATUS[memberStatus(m)]}
      job={
        m.lead ??
        (m.item?.detail
          ? `Its job: ${m.item.detail}`
          : "Does the Tasks it is handed")
      }
      tone={m.tone}
      lead={Boolean(m.lead)}
      runs={m.runs}
      subRuns={m.subRuns}
      approved={approved ?? 0}
      section={section}
    />
  );
}

// ---------- review queue ----------

type Waiting = {
  id: string;
  title: string;
  who: string;
  kind: "Decision" | "Approval" | "Run" | "Workroom";
  at?: string;
  body: ReactNode;
  actions: ReactNode;
};

const LABEL: Record<Waiting["kind"], string> = {
  Decision: "Decisions",
  Approval: "Approvals",
  Run: "Agent questions",
  Workroom: "Drafts",
};

/** Everything waiting for the owner, one list (canvas V2Approval; Atrium Review queue). */
export function ReviewPage({ goalId }: { goalId: string }) {
  const { plan, decision, openSheet, sheet } = useApprovalDecision(goalId);
  const { runs } = useGoalRuns(goalId);
  const room = useWorkroom((s) => s.room);
  const onAction = useAction(goalId);
  const [filter, setFilter] = useState<"all" | Waiting["kind"]>("all");
  const [pick, setPick] = useState<string | null>(null);
  const items: Waiting[] = [];
  const approval = plan.pendingApproval;
  if (approval && decision)
    items.push({
      id: decision.id,
      title: approval.what,
      who: "Planner",
      kind: "Approval",
      at: approval.createdAt,
      body: (
        <div className="flex flex-col gap-2">
          <p>{approval.why}</p>
          <p className="text-muted-foreground">{decision.detail}</p>
        </div>
      ),
      actions: (
        <Button className="min-h-11" onClick={openSheet}>
          Review and approve
        </Button>
      ),
    });
  for (const item of (
    room?.sections.find((x) => x.kind === "decisions")?.items ?? []
  ).filter((i) => i.status !== "done" && !isPlaybookPick(i)))
    items.push({
      id: item.id,
      title: item.title,
      who: "Main agent",
      kind: "Decision",
      body: (
        <div className="flex flex-col gap-2">
          {item.because ? (
            <p>
              <span className="font-medium">Because </span>
              {item.because}
            </p>
          ) : null}
          {item.detail ? (
            <p className="text-muted-foreground">{item.detail}</p>
          ) : null}
          <p className="text-xs text-muted-foreground">
            {item.source
              ? `Source: ${item.source}`
              : "Suggested by the main agent from your setup, not from a run"}
          </p>
        </div>
      ),
      actions: item.action ? (
        <Button className="min-h-11" onClick={() => onAction(item)}>
          {item.action.replace(/\s+below$/i, "")}
        </Button>
      ) : null,
    });
  for (const run of (runs ?? []).filter((r) => r.status === "waiting"))
    items.push({
      id: run.id,
      title: run.summary ?? run.steps?.at(-1)?.action ?? "Agent is waiting",
      who: agentName(run.agentId),
      kind: "Run",
      at: run.updatedAt,
      body: (
        <ol className="flex flex-col gap-1">
          {(run.steps ?? []).slice(-4).map((s, _i) => (
            <li key={`${s.occurredAt}-${s.action}`}>
              <span className="font-medium">{s.action}</span>
              <span className="text-muted-foreground"> · {s.because}</span>
            </li>
          ))}
        </ol>
      ),
      actions: (
        <Button
          className="min-h-11"
          nativeButton={false}
          render={<Link href={`/goals/${goalId}/runs/${run.id}`} />}
        >
          Open the run
        </Button>
      ),
    });
  for (const section of room?.sections ?? [])
    for (const item of section.items.filter((i) => i.status === "needs_yes"))
      items.push({
        id: item.id,
        title: item.title,
        who: item.owner ?? section.title,
        kind: "Workroom",
        body: (
          <div className="flex flex-col gap-2">
            {item.detail ? <p>{item.detail}</p> : null}
            {item.because ? (
              <p>
                <span className="font-medium">Because </span>
                {item.because}
              </p>
            ) : null}
          </div>
        ),
        actions: (
          <Button
            variant="outline"
            className="min-h-11"
            nativeButton={false}
            render={<Link href={`/goals/${goalId}`} />}
          >
            Open on Overview
          </Button>
        ),
      });
  const shown =
    filter === "all" ? items : items.filter((i) => i.kind === filter);
  const open = shown.find((i) => i.id === pick) ?? shown[0];
  if (plan.phase === "loading" || !runs) return <Loading />;
  if (items.length === 0)
    return (
      <EmptyState
        title="Nothing is waiting for you"
        description="Approvals, questions from agents and drafts that need your yes land here."
      />
    );
  const count = (k: Waiting["kind"]) =>
    items.filter((i) => i.kind === k).length;
  return (
    <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-5">
      <Card className="@3xl:col-span-2">
        <CardHeader className="gap-3">
          <CardTitle className="text-base">Waiting for you</CardTitle>
          <div role="tablist" className="flex flex-wrap gap-1.5">
            {(["all", "Decision", "Approval", "Run", "Workroom"] as const)
              .filter((k) => k === "all" || count(k) > 0)
              .map((k) => (
                <button
                  key={k}
                  type="button"
                  role="tab"
                  aria-selected={filter === k}
                  onClick={() => setFilter(k)}
                  className={`focus-ring min-h-9 rounded-full px-3 text-xs ${
                    filter === k
                      ? "bg-foreground text-background"
                      : "border border-border hover:bg-muted"
                  }`}
                >
                  {k === "all"
                    ? `All ${items.length}`
                    : `${LABEL[k]} ${count(k)}`}
                </button>
              ))}
          </div>
        </CardHeader>
        <CardContent>
          <ul className="flex flex-col gap-1">
            {shown.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  aria-pressed={open?.id === i.id}
                  onClick={() => setPick(i.id)}
                  className={`motion-colors focus-ring flex min-h-14 w-full flex-col items-start gap-0.5 rounded-xl px-3 py-2 text-left ${
                    open?.id === i.id
                      ? "bg-muted ring-1 ring-highlight"
                      : "hover:bg-muted"
                  }`}
                >
                  <span className="text-sm font-medium">{i.title}</span>
                  <span className="text-xs text-muted-foreground">
                    {i.who} · {LABEL[i.kind].toLowerCase().replace(/s$/, "")}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      {open ? (
        <Card className="@3xl:col-span-3">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <CardTitle className="text-base">{open.title}</CardTitle>
              <span className="text-xs text-muted-foreground">
                From {open.who}
                {open.at ? ` · ${time(open.at)}` : ""}
              </span>
            </div>
            <Badge variant="outline">Needs your review</Badge>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-sm">
            {open.body}
            <div className="flex flex-wrap items-center gap-2">
              {open.actions}
            </div>
            <p className="text-xs text-muted-foreground">
              Nothing is sent, spent, posted or submitted without your yes.
            </p>
          </CardContent>
        </Card>
      ) : null}
      {sheet}
    </div>
  );
}
