"use client";

// The Goal's plan (Tasks and their Approvals) for any screen: loads it,
// reloads when the planner changes it, and records an approval decision.
// Shared by the Workroom pages and the Plan and budget board.
import { useEffect, useState } from "react";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { GOAL_PLAN_EVENT } from "../thread-adapter.ts";

type Goal = Schema<"Goal">;
type Task = Schema<"Task">;
type Approval = Schema<"Approval">;

export function usePlan(goalId: string) {
  const [goal, setGoal] = useState<Goal | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [phase, setPhase] = useState<"loading" | "done" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState<"approve" | "decline" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const runId = attempt;
    const load = async () => {
      try {
        const { data: goalData, error: goalError } = await client.GET(
          "/goals/{goalId}",
          { params: { path: { goalId } } },
        );
        if (cancelled || runId !== attempt) return;
        if (goalError || !goalData) {
          setPhase("error");
          setError(
            (goalError as Problem | undefined)?.detail ??
              "We could not load this goal.",
          );
          return;
        }
        const [tasksRes, approvalsRes] = await Promise.all([
          client.GET("/tasks", {
            params: { query: { spaceId: goalData.spaceId, goalId } },
          }),
          client.GET("/approvals", {
            params: { query: { spaceId: goalData.spaceId } },
          }),
        ]);
        if (cancelled) return;
        setGoal(goalData);
        setTasks(tasksRes.data?.items ?? []);
        setApprovals(approvalsRes.data?.items ?? []);
        setPhase("done");
        setError(null);
      } catch {
        if (cancelled) return;
        setPhase("error");
        setError(
          "We could not reach Openapp. Check your connection and try again.",
        );
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [goalId, attempt]);

  const taskIds = new Set(tasks.map((task) => task.id));
  const goalApprovals = approvals
    .filter(
      (approval) =>
        approval.subject.type === "task" && taskIds.has(approval.subject.id),
    )
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  const latestApproval = goalApprovals[0] ?? null;
  const pendingApproval =
    goalApprovals.find((approval) => approval.status === "waiting_for_you") ??
    null;
  const totalCredits = tasks.reduce(
    (sum, task) => sum + (task.estimatedCredits ?? 0),
    0,
  );

  const decide = async (
    approval: Approval,
    decision: "approve" | "decline",
  ) => {
    setBusy(decision);
    setActionError(null);
    try {
      const { data, error: problem } = await client.POST(
        "/approvals/{approvalId}/decide",
        {
          params: {
            path: { approvalId: approval.id },
            header: {
              "If-Match": approval.etag,
              "Idempotency-Key": crypto.randomUUID(),
            },
          },
          body: { decision },
        },
      );
      if (problem || !data) {
        setActionError(
          (problem as Problem | undefined)?.detail ??
            "We could not record that decision.",
        );
        setAttempt((count) => count + 1);
        return;
      }
      window.dispatchEvent(new Event(GOAL_PLAN_EVENT));
      setAttempt((count) => count + 1);
      return decision;
    } catch {
      setActionError(
        "We could not reach Openapp. Check your connection and try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  useEffect(() => {
    const reload = () => setAttempt((count) => count + 1);
    window.addEventListener(GOAL_PLAN_EVENT, reload);
    return () => window.removeEventListener(GOAL_PLAN_EVENT, reload);
  }, []);

  return {
    goal,
    tasks,
    phase,
    error,
    busy,
    actionError,
    latestApproval,
    pendingApproval,
    totalCredits,
    decide,
    reload: () => setAttempt((count) => count + 1),
  };
}
