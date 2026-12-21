"use client";

// A Goal's success criteria for any screen: load, let the Scout draft them,
// confirm, edit, check, and plan from them. Every change reloads the plan too.
import { useCallback, useEffect, useState } from "react";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { GOAL_PLAN_EVENT } from "../thread-adapter.ts";

export type Criterion = Schema<"Criterion">;

const problemText = (p: unknown, fallback: string) =>
  (p as Problem | undefined)?.detail ?? fallback;

const key = () => ({ "Idempotency-Key": crypto.randomUUID() });

export function useCriteria(goalId: string) {
  const [items, setItems] = useState<Criterion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { data, error: problem } = await client.GET(
        "/goals/{goalId}/criteria",
        { params: { path: { goalId } } },
      );
      if (problem || !data) {
        setError(problemText(problem, "We could not load what winning takes."));
        return;
      }
      setItems(data.items);
      setError(null);
    } catch {
      setError("We could not reach Openapp. Check your connection.");
    }
  }, [goalId]);

  useEffect(() => {
    void load();
    const reload = () => void load();
    window.addEventListener(GOAL_PLAN_EVENT, reload);
    return () => window.removeEventListener(GOAL_PLAN_EVENT, reload);
  }, [load]);

  /** Runs one change, then reloads criteria and the plan everywhere. */
  const act = async (
    label: string,
    run: () => Promise<{ error?: unknown }>,
    fallback: string,
  ) => {
    setBusy(label);
    setError(null);
    try {
      const { error: problem } = await run();
      if (problem) {
        setError(problemText(problem, fallback));
        return false;
      }
      window.dispatchEvent(new Event(GOAL_PLAN_EVENT));
      return true;
    } catch {
      setError("We could not reach Openapp. Check your connection.");
      return false;
    } finally {
      setBusy(null);
    }
  };

  const path = { goalId };
  return {
    items,
    error,
    busy,
    reload: load,
    draft: (facts: string[]) =>
      act(
        "draft",
        () =>
          client.POST("/goals/{goalId}/criteria/draft", {
            params: { path, header: key() },
            body: { facts: facts.slice(0, 20).map((f) => f.slice(0, 500)) },
          }),
        "The Scout could not draft them right now.",
      ),
    add: (text: string) =>
      act(
        "add",
        () =>
          client.POST("/goals/{goalId}/criteria", {
            params: { path, header: key() },
            body: { text },
          }),
        "We could not add that.",
      ),
    update: (
      c: Criterion,
      patch: Schema<"CriterionPatch">,
      label = `update:${c.id}`,
    ) =>
      act(
        label,
        () =>
          client.PATCH("/criteria/{criterionId}", {
            params: {
              path: { criterionId: c.id },
              header: { "If-Match": c.etag },
            },
            body: patch,
          }),
        "We could not save that.",
      ),
    remove: (c: Criterion) =>
      act(
        `remove:${c.id}`,
        () =>
          client.DELETE("/criteria/{criterionId}", {
            params: { path: { criterionId: c.id } },
          }),
        "We could not remove that.",
      ),
    check: (c: Criterion) =>
      act(
        `check:${c.id}`,
        () =>
          client.POST("/criteria/{criterionId}/check", {
            params: { path: { criterionId: c.id }, header: key() },
          }),
        "The Checker could not check it right now.",
      ),
    /** Confirms the list, then asks the Planner for the to-do list. */
    confirmAndPlan: () =>
      act(
        "plan",
        async () => {
          const confirmed = await client.POST(
            "/goals/{goalId}/criteria/confirm",
            { params: { path, header: key() } },
          );
          if (confirmed.error) return confirmed;
          return client.POST("/goals/{goalId}/plan", {
            params: { path, header: key() },
            body: {},
          });
        },
        "The Planner could not start.",
      ),
  };
}
