"use client";

// Owner side on the goal board: match queued tasks to verified creators and
// show ranked Recommendation cards (fit reasons, suggested angle, demo and
// model badges) plus the matcher run steps.
import {
  AlertCircleIcon,
  BadgeCheckIcon,
  CheckIcon,
  MapPinIcon,
  SparklesIcon,
  UserRoundIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { ModelBadge } from "@/components/ModelBadge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { GOAL_PLAN_EVENT } from "@/features/goal-plan/client";
import { OFFLINE_MODEL } from "@/lib/ai/models";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { SPACE_CHANGED_EVENT } from "@/lib/workspace-events";

type Task = Schema<"Task">;
type Provider = Schema<"Provider">;
type TaskMatch = Schema<"TaskMatch">;
type AgentRun = Schema<"AgentRun">;

const MATCH_STATUS_LABEL: Record<TaskMatch["status"], string> = {
  proposed: "Proposed",
  offered: "Offered",
  accepted: "Accepted",
  declined: "Declined",
  taken: "Taken",
};

function matchBadgeVariant(
  status: TaskMatch["status"],
): "default" | "secondary" | "outline" | "destructive" {
  if (status === "offered") return "default";
  if (status === "accepted") return "secondary";
  if (status === "declined") return "destructive";
  return "outline";
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function money(amount: number, currency: string): string {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount / 100);
}

function runIsOffline(run: AgentRun): boolean {
  return (run.steps ?? []).some((step) =>
    `${step.action} ${step.because}`.includes("offline-ranking"),
  );
}

export function MatchedCreators({
  spaceId,
  tasks,
}: {
  spaceId: string;
  tasks: Task[];
}) {
  const [providers, setProviders] = useState<Provider[]>([]);
  const [matches, setMatches] = useState<Record<string, TaskMatch[]>>({});
  const [runs, setRuns] = useState<Record<string, AgentRun>>({});
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const matchableTasks = tasks.filter(
    (task) => task.status !== "planned" && task.status !== "waiting_for_you",
  );

  useEffect(() => {
    let cancelled = false;
    const runId = attempt;
    const matchable = tasks.filter(
      (task) => task.status !== "planned" && task.status !== "waiting_for_you",
    );
    const load = async () => {
      try {
        const [providersRes, runsRes] = await Promise.all([
          client.GET("/providers"),
          client.GET("/agent-runs", {
            params: { query: { kind: "task", spaceId } },
          }),
        ]);
        if (cancelled || runId !== attempt) return;
        setProviders(providersRes.data?.items ?? []);
        const matcherRuns: Record<string, AgentRun> = {};
        for (const run of runsRes.data?.items ?? []) {
          if (run.agentId !== "matcher" || run.subject.type !== "task")
            continue;
          const current = matcherRuns[run.subject.id];
          if (!current || run.createdAt > current.createdAt) {
            matcherRuns[run.subject.id] = run;
          }
        }
        setRuns(matcherRuns);
        const entries = await Promise.all(
          matchable.map(async (task) => {
            const res = await client.GET("/tasks/{taskId}/matches", {
              params: { path: { taskId: task.id } },
            });
            return [task.id, res.data?.items ?? []] as const;
          }),
        );
        if (cancelled || runId !== attempt) return;
        setMatches(Object.fromEntries(entries));
        setLoaded(true);
      } catch {
        if (cancelled) return;
        setError(
          "We could not reach Openapp. Check your connection and try again.",
        );
        setLoaded(true);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
    // matchableTasks derives from tasks; attempt re-runs after actions.
  }, [spaceId, tasks, attempt]);

  useEffect(() => {
    const refresh = () => setAttempt((count) => count + 1);
    window.addEventListener(GOAL_PLAN_EVENT, refresh);
    window.addEventListener(SPACE_CHANGED_EVENT, refresh);
    return () => {
      window.removeEventListener(GOAL_PLAN_EVENT, refresh);
      window.removeEventListener(SPACE_CHANGED_EVENT, refresh);
    };
  }, []);

  const providerById = new Map(providers.map((item) => [item.id, item]));

  const matchTask = async (taskId: string) => {
    setBusy(taskId);
    setError(null);
    try {
      const { error: problem } = await client.POST("/tasks/{taskId}/match", {
        params: {
          path: { taskId },
          header: { "Idempotency-Key": crypto.randomUUID() },
        },
      });
      if (problem) {
        setError((problem as Problem).detail ?? "We could not match creators.");
      }
      setAttempt((count) => count + 1);
    } catch {
      setError(
        "We could not reach Openapp. Check your connection and try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const offerMatch = async (matchId: string) => {
    setBusy(matchId);
    setError(null);
    try {
      const { error: problem } = await client.POST("/matches/{matchId}/offer", {
        params: {
          path: { matchId },
          header: { "Idempotency-Key": crypto.randomUUID() },
        },
      });
      if (problem) {
        setError((problem as Problem).detail ?? "We could not offer the job.");
      }
      setAttempt((count) => count + 1);
    } catch {
      setError(
        "We could not reach Openapp. Check your connection and try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  if (matchableTasks.length === 0) return null;

  return (
    <section aria-label="Matched creators" className="mt-6">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-baseline gap-2 text-lg font-medium">
          Matched creators
          <span className="text-sm font-normal text-muted-foreground">
            {matchableTasks.length}
          </span>
        </h2>
      </div>
      <p className="mb-3 text-sm text-muted-foreground">
        Verified local creators, openly labelled. Matching embeds the task,
        ranks creators by vector distance and lets the matcher agent pick the
        top three. The top match gets the offer first.
      </p>

      {error ? (
        <Alert variant="destructive" className="mb-3">
          <AlertCircleIcon aria-hidden />
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="space-y-4">
        {matchableTasks.map((task) => {
          const taskMatches = matches[task.id] ?? [];
          const run = runs[task.id];
          const isBooked = task.status === "booked";
          return (
            <Card key={task.id}>
              <CardHeader>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="label text-muted-foreground">
                      {isBooked ? "Accepted by" : "Task"}
                    </p>
                    <CardTitle className="text-base">{task.title}</CardTitle>
                  </div>
                  {taskMatches.length === 0 && !isBooked ? (
                    <Button
                      type="button"
                      size="sm"
                      className="rounded-full"
                      disabled={busy === task.id}
                      onClick={() => void matchTask(task.id)}
                    >
                      <SparklesIcon aria-hidden />
                      {busy === task.id ? "Matching..." : "Match creators"}
                    </Button>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent>
                {isBooked && task.assignee.type === "provider" ? (
                  <p className="flex items-center gap-2 text-sm">
                    <CheckIcon className="size-4" aria-hidden />
                    {providerById.get(task.assignee.providerId)?.name ??
                      task.assignee.providerId}{" "}
                    accepted this job.
                  </p>
                ) : null}

                {taskMatches.length === 0 && !isBooked ? (
                  <p className="text-sm text-muted-foreground">
                    {loaded
                      ? "No matches yet. Match creators to see the top three for this task."
                      : "Loading matches..."}
                  </p>
                ) : null}

                {taskMatches.length > 0 ? (
                  <ul className="grid gap-3 @workspace:grid-cols-3">
                    {taskMatches.map((match) => {
                      const provider = providerById.get(match.providerId);
                      if (!provider) return null;
                      return (
                        <li
                          key={match.id}
                          className="flex flex-col rounded-xl border border-border p-3"
                        >
                          <div className="flex items-start gap-3">
                            <Avatar>
                              <AvatarFallback>
                                {initials(provider.name) || (
                                  <UserRoundIcon aria-hidden />
                                )}
                              </AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="truncate text-sm font-medium">
                                  {provider.name}
                                </p>
                                {provider.verified ? (
                                  <BadgeCheckIcon
                                    className="size-4 text-muted-foreground"
                                    aria-label="Verified creator"
                                  />
                                ) : null}
                              </div>
                              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                                <MapPinIcon
                                  className="size-3 shrink-0"
                                  aria-hidden
                                />
                                {provider.location}
                              </p>
                            </div>
                            <Badge variant={matchBadgeVariant(match.status)}>
                              {MATCH_STATUS_LABEL[match.status]}
                            </Badge>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-1">
                            {provider.isDemo ? (
                              <Badge variant="outline">Demo creator</Badge>
                            ) : null}
                            {provider.verified ? (
                              <Badge variant="secondary">Verified</Badge>
                            ) : null}
                            {provider.niches.map((niche) => (
                              <Badge key={niche} variant="outline">
                                {niche}
                              </Badge>
                            ))}
                          </div>
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            {provider.platforms.join(", ")} ·{" "}
                            {money(
                              provider.rate.amount,
                              provider.rate.currency,
                            )}{" "}
                            all in
                            {provider.rating !== undefined
                              ? ` · ${provider.rating}★`
                              : ""}
                            {provider.completedJobs !== undefined
                              ? ` · ${provider.completedJobs} jobs`
                              : ""}
                          </p>

                          <ul className="mt-2 space-y-1 text-xs">
                            {match.fitReasons.map((reason) => (
                              <li
                                key={reason}
                                className="flex items-start gap-1.5"
                              >
                                <CheckIcon
                                  className="mt-0.5 size-3 shrink-0 text-muted-foreground"
                                  aria-hidden
                                />
                                <span>{reason}</span>
                              </li>
                            ))}
                          </ul>
                          <p className="mt-2 text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">
                              Angle:{" "}
                            </span>
                            {match.suggestedAngle}
                          </p>

                          {match.status === "proposed" && !isBooked ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              className="mt-3 w-full rounded-full"
                              disabled={busy === match.id}
                              onClick={() => void offerMatch(match.id)}
                            >
                              {busy === match.id
                                ? "Re-offering..."
                                : "Re-offer"}
                            </Button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                {run ? (
                  <div className="mt-4 rounded-xl border border-border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">Matcher run</Badge>
                      <ModelBadge
                        model={
                          runIsOffline(run) ? OFFLINE_MODEL : run.modelVersion
                        }
                      />
                      {run.usedCredits !== undefined ? (
                        <span className="font-mono text-xs text-muted-foreground">
                          {run.usedCredits} credits
                        </span>
                      ) : null}
                      <span className="ml-auto font-mono text-xs text-muted-foreground">
                        {run.status}
                      </span>
                    </div>
                    {run.summary ? (
                      <p className="mt-2 text-sm">{run.summary}</p>
                    ) : null}
                    {run.steps && run.steps.length > 0 ? (
                      <ol className="mt-2 space-y-2 border-t border-border pt-2">
                        {run.steps.map((step) => (
                          <li
                            key={`${step.occurredAt}-${step.tool ?? "step"}-${step.action}`}
                            className="flex items-start gap-2 text-sm"
                          >
                            <CheckIcon
                              className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
                              aria-hidden
                            />
                            <div className="min-w-0">
                              <p>
                                {step.tool ? (
                                  <span className="mr-1.5 rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
                                    {step.tool}
                                  </span>
                                ) : null}
                                {step.action}
                                <ModelBadge
                                  model={
                                    runIsOffline(run)
                                      ? OFFLINE_MODEL
                                      : run.modelVersion
                                  }
                                  className="ml-1.5"
                                />
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {step.because}
                              </p>
                            </div>
                          </li>
                        ))}
                      </ol>
                    ) : null}
                  </div>
                ) : null}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
