"use client";

// One count of a Goal's credits, for every screen that shows money: what the
// plan expects (Task estimates), what you approved (the budget Approval) and
// what agent runs really used. To-do list, Runs and Money all read this, so
// the numbers always match.
import { useEffect, useState } from "react";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { GOAL_PLAN_EVENT } from "../thread-adapter.ts";

type Task = Schema<"Task">;
type Approval = Schema<"Approval">;
type Run = Schema<"AgentRun">;

export type GoalMoney = {
  planned: number;
  /** Credits on the budget Approval, when there is one. */
  approved: number | null;
  approvalStatus: Approval["status"] | null;
  used: number;
  runs: number;
  /** Credits each Task used, by Task id. */
  usedByTask: Map<string, number>;
  tasks: Task[];
};

export type GoalMoneyState =
  { phase: "loading" } | { phase: "error" } | ({ phase: "done" } & GoalMoney);

/** Pure: sums for tests and for the hook. */
export function sumMoney(
  tasks: readonly Task[],
  approvals: readonly Approval[],
  runs: readonly Run[],
): GoalMoney {
  const ids = new Set(tasks.map((t) => t.id));
  const budget = approvals
    .filter((a) => a.subject.type === "task" && ids.has(a.subject.id))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const usedByTask = new Map<string, number>();
  let used = 0;
  for (const run of runs) {
    const credits = run.usedCredits ?? 0;
    used += credits;
    if (run.subject?.type === "task")
      usedByTask.set(
        run.subject.id,
        (usedByTask.get(run.subject.id) ?? 0) + credits,
      );
  }
  return {
    planned: tasks.reduce((n, t) => n + (t.estimatedCredits ?? 0), 0),
    approved: budget?.costCredits ?? null,
    approvalStatus: budget?.status ?? null,
    used,
    runs: runs.length,
    usedByTask,
    tasks: [...tasks],
  };
}

export function useGoalMoney(
  goalId: string,
  spaceId: string | undefined,
): GoalMoneyState {
  const [state, setState] = useState<GoalMoneyState>({ phase: "loading" });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const again = () => setTick((n) => n + 1);
    window.addEventListener(GOAL_PLAN_EVENT, again);
    return () => window.removeEventListener(GOAL_PLAN_EVENT, again);
  }, []);
  useEffect(() => {
    if (!spaceId || tick < 0) return;
    let cancelled = false;
    void (async () => {
      try {
        const [tasks, approvals, runs] = await Promise.all([
          client.GET("/tasks", { params: { query: { spaceId, goalId } } }),
          client.GET("/approvals", { params: { query: { spaceId } } }),
          client.GET("/agent-runs", { params: { query: { spaceId, goalId } } }),
        ]);
        if (cancelled) return;
        setState({
          phase: "done",
          ...sumMoney(
            tasks.data?.items ?? [],
            approvals.data?.items ?? [],
            runs.data?.items ?? [],
          ),
        });
      } catch {
        if (!cancelled) setState({ phase: "error" });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [goalId, spaceId, tick]);
  return state;
}
