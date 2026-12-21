"use client";

import { useCallback, useState } from "react";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
// Running the to-do list from the browser: run one Task, run every ready
// Task in turn, mark the owner's Tasks done, and read a Task's Outputs.
import { refreshCredits } from "@/lib/auth/use-credits";
import { GOAL_PLAN_EVENT } from "../thread-adapter.ts";
import { runnable } from "./task-state.ts";

export { runnable };

type Task = Schema<"Task">;
export type Output = Schema<"Output">;

const key = () => ({ "Idempotency-Key": crypto.randomUUID() });
const changed = () => window.dispatchEvent(new Event(GOAL_PLAN_EVENT));

export function useTaskActions() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Not an error: a Task waiting for an earlier one, said calmly.
  const [note, setNote] = useState<string | null>(null);
  const [progress, setProgress] = useState<{
    done: number;
    total: number;
  } | null>(null);

  const run = useCallback(
    async (
      t: Task,
      ownerNote?: string,
      agentBrief?: { instructions?: string; skills?: string[]; model?: string },
    ) => {
      setBusy(t.id);
      setError(null);
      setNote(null);
      // The server marks the Task running at once: show it while the agent works.
      const early = window.setTimeout(changed, 1500);
      try {
        const { data, error: problem } = await client.POST(
          "/tasks/{taskId}/run",
          {
            params: { path: { taskId: t.id }, header: key() },
            ...(ownerNote || agentBrief
              ? {
                  body: {
                    ...(ownerNote ? { ownerNote } : {}),
                    ...(agentBrief ? { agentBrief } : {}),
                  },
                }
              : {}),
          },
        );
        if (data?.status === "failed") {
          setError(
            `"${t.title}" didn't finish (${data.summary ?? "agent error"}). Try it again from the Task.`,
          );
          return "failed";
        }
        if (problem) {
          const p = problem as Problem | undefined;
          if (p?.code === "waits_for_task")
            setNote(
              `${t.title} waits: ${p.detail ?? "an earlier Task comes first."}`,
            );
          else setError(p?.detail ?? "The agent could not start.");
          return p?.code ?? "error";
        }
        return "ok";
      } catch {
        setError("We could not reach Openapp. Check your connection.");
        return "error";
      } finally {
        window.clearTimeout(early);
        setBusy(null);
        changed();
        refreshCredits();
      }
    },
    [],
  );

  /**
   * Runs every ready Task, one at a time, until nothing more can start
   * (the rest wait for the owner or for an earlier Task).
   */
  const runAll = useCallback(
    async (
      tasks: Task[],
      briefOf?: (
        t: Task,
      ) =>
        | { instructions?: string; skills?: string[]; model?: string }
        | undefined,
    ) => {
      const queue = tasks
        .filter(runnable)
        .sort((a, b) => (a.dueAt ?? "").localeCompare(b.dueAt ?? ""));
      setProgress({ done: 0, total: queue.length });
      let pending = queue;
      let done = 0;
      // Passes: Tasks waiting for an earlier one go round again.
      for (let pass = 0; pass < 4 && pending.length; pass++) {
        const next: Task[] = [];
        for (const t of pending) {
          const res = await run(t, undefined, briefOf?.(t));
          if (res === "ok") {
            done += 1;
            setProgress({ done, total: queue.length });
          } else if (res === "waits_for_task") next.push(t);
          else if (res !== "conflict") {
            setProgress(null);
            return;
          }
        }
        if (next.length === pending.length) break;
        pending = next;
      }
      setProgress(null);
      setError((e) => (pending.length ? e : null));
    },
    [run],
  );

  const complete = useCallback(async (t: Task) => {
    setBusy(t.id);
    setError(null);
    try {
      const { error: problem } = await client.POST("/tasks/{taskId}/complete", {
        params: { path: { taskId: t.id }, header: key() },
      });
      if (problem)
        setError(
          (problem as Problem | undefined)?.detail ?? "We could not save that.",
        );
    } catch {
      setError("We could not reach Openapp. Check your connection.");
    } finally {
      setBusy(null);
      changed();
    }
  }, []);

  const outputs = useCallback(
    async (spaceId: string, taskId: string): Promise<Output[]> => {
      const { data } = await client.GET("/outputs", {
        params: { query: { spaceId, taskId } },
      });
      return (data?.items ?? []) as Output[];
    },
    [],
  );

  return { run, runAll, complete, outputs, busy, error, note, progress };
}
