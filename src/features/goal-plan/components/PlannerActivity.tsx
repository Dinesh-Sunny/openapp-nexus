"use client";

// Planner run activity: every step, tool call, because-line, served model and
// waiting-for-you state of the planner's runs for this goal (rule 3: visible).
import {
  AlertCircleIcon,
  CheckIcon,
  LoaderIcon,
  RotateCcwIcon,
  SparklesIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { GOAL_PLAN_EVENT } from "../thread-adapter.ts";

type AgentRun = Schema<"AgentRun">;

const RUN_STATUS_LABEL: Record<AgentRun["status"], string> = {
  running: "Running",
  waiting: "Waiting for you",
  done: "Done",
  failed: "Failed",
  stopped: "Stopped",
  interrupted: "Interrupted",
};

function runStatusVariant(
  status: AgentRun["status"],
): "default" | "secondary" | "destructive" | "outline" {
  if (status === "waiting") return "default";
  if (status === "failed") return "destructive";
  if (status === "done") return "secondary";
  return "outline";
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function RunCard({ run }: { run: AgentRun }) {
  const shortModel = run.modelVersion.split("/").pop() ?? run.modelVersion;
  return (
    <li className="rounded-xl border border-border p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={runStatusVariant(run.status)}>
          {RUN_STATUS_LABEL[run.status]}
        </Badge>
        <span
          className="font-mono text-xs text-muted-foreground"
          title={run.modelVersion}
        >
          {shortModel}
        </span>
        <span className="ml-auto font-mono text-xs text-muted-foreground">
          {formatTime(run.startedAt)}
        </span>
      </div>
      {run.summary ? <p className="mt-2 text-sm">{run.summary}</p> : null}
      {run.nextPlan ? (
        <p className="mt-1 text-sm text-muted-foreground">{run.nextPlan}</p>
      ) : null}
      {run.failureClass ? (
        <p className="mt-2 text-sm text-destructive">
          Failure: {run.failureClass.replaceAll("_", " ")}
        </p>
      ) : null}
      {run.steps && run.steps.length > 0 ? (
        <ol className="mt-3 space-y-2 border-t border-border pt-3">
          {run.steps.map((step) => (
            <li
              key={`${step.occurredAt}-${step.tool ?? "step"}-${step.action}`}
              className="flex items-start gap-2 text-sm"
            >
              {run.status === "failed" ? (
                <AlertCircleIcon
                  className="mt-0.5 size-3.5 shrink-0 text-destructive"
                  aria-hidden
                />
              ) : run.status === "waiting" && step.tool === "submit_plan" ? (
                <LoaderIcon
                  className="mt-0.5 size-3.5 shrink-0 animate-spin text-muted-foreground"
                  aria-hidden
                />
              ) : (
                <CheckIcon
                  className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                  aria-hidden
                />
              )}
              <div className="min-w-0">
                <p>
                  {step.tool ? (
                    <span className="mr-1.5 rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                      {step.tool}
                    </span>
                  ) : null}
                  {step.action}
                </p>
                <p className="text-xs text-muted-foreground">{step.because}</p>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
      {run.waitingFor ? (
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          waiting for {run.waitingFor.type} {run.waitingFor.id}
        </p>
      ) : null}
    </li>
  );
}

export function PlannerActivity({
  goalId,
  spaceId,
  compact = false,
}: {
  goalId: string;
  spaceId?: string;
  compact?: boolean;
}) {
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [phase, setPhase] = useState<"loading" | "done" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [resolvedSpaceId, setResolvedSpaceId] = useState<string | null>(
    spaceId ?? null,
  );

  useEffect(() => {
    if (spaceId) setResolvedSpaceId(spaceId);
  }, [spaceId]);

  useEffect(() => {
    let cancelled = false;
    const token = attempt;
    const load = async () => {
      try {
        let currentSpaceId = resolvedSpaceId;
        if (!currentSpaceId) {
          const { data: goal } = await client.GET("/goals/{goalId}", {
            params: { path: { goalId } },
          });
          if (cancelled) return;
          if (!goal) {
            setPhase("error");
            setError("We could not load this goal.");
            return;
          }
          currentSpaceId = goal.spaceId;
          setResolvedSpaceId(currentSpaceId);
        }
        const { data, error: problem } = await client.GET("/agent-runs", {
          params: {
            query: { spaceId: currentSpaceId, goalId, kind: "plan" },
          },
        });
        if (cancelled) return;
        if (problem || !data) {
          setPhase("error");
          setError(
            (problem as Problem | undefined)?.detail ??
              "We could not load the planner activity.",
          );
          return;
        }
        setRuns(data.items);
        setPhase("done");
        setError(null);
      } catch {
        if (cancelled) return;
        setPhase("error");
        setError("We could not reach Openapp. Try again.");
      }
    };
    void load();
    const refresh = () => void load();
    window.addEventListener(GOAL_PLAN_EVENT, refresh);
    const timer = window.setInterval(refresh, 1500);
    return () => {
      cancelled = true;
      window.removeEventListener(GOAL_PLAN_EVENT, refresh);
      window.clearInterval(timer);
    };
  }, [goalId, resolvedSpaceId, attempt]);

  return (
    <section aria-label="Planner activity" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SparklesIcon className="size-4 text-muted-foreground" aria-hidden />
          <h2
            className={
              compact ? "text-sm font-medium" : "text-base font-medium"
            }
          >
            Agent activity
          </h2>
        </div>
        {runs[0] ? <Badge variant="outline">planner</Badge> : null}
      </div>

      {phase === "loading" && runs.length === 0 ? (
        <div className="space-y-2" role="status" aria-live="polite">
          <Skeleton className="h-20 rounded-xl" />
          {!compact ? <Skeleton className="h-16 rounded-xl" /> : null}
        </div>
      ) : null}

      {phase === "error" && error ? (
        <Alert variant="destructive">
          <AlertCircleIcon aria-hidden />
          <AlertTitle>We couldn&apos;t load planner activity</AlertTitle>
          <AlertDescription>
            <p>{error}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2 rounded-full"
              onClick={() => setAttempt((count) => count + 1)}
            >
              <RotateCcwIcon aria-hidden />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      {phase === "done" && runs.length === 0 ? (
        <p className="text-sm text-muted-foreground">No planner runs yet.</p>
      ) : null}

      {runs.length > 0 ? (
        <ol className="space-y-3">
          {runs.map((run) => (
            <RunCard key={run.id} run={run} />
          ))}
        </ol>
      ) : null}
    </section>
  );
}
