"use client";

// Board 5.4 + 6.0/6.1 approval: goal header, progress, budget summary, task
// data table, agent activity and the fixed budget approval sheet. Approving
// consumes the Approval once and queues tasks; declining leaves them planned.
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  ListChecksIcon,
  LoaderIcon,
  RotateCcwIcon,
  TargetIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { MatchedCreators } from "@/features/providers/client";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { approvalKindLabel, unitLabel } from "../schema.ts";
import { GOAL_PLAN_EVENT } from "../thread-adapter.ts";
import { PlannerActivity } from "./PlannerActivity.tsx";

type Goal = Schema<"Goal">;
type Task = Schema<"Task">;
type Approval = Schema<"Approval">;

const GOAL_STATUS_LABEL: Record<Goal["status"], string> = {
  idea: "Idea",
  planned: "Planned",
  running: "Running",
  paused: "Paused",
  done: "Done",
  archived: "Archived",
};

const TASK_STATUS_LABEL: Record<Task["status"], string> = {
  planned: "Planned",
  waiting_for_you: "Waiting for you",
  queued: "Queued",
  booked: "Booked",
  running: "Running",
  paused: "Paused",
  blocked: "Blocked",
  released: "Released",
  done: "Done",
  skipped: "Skipped",
  cancelled: "Cancelled",
  failed: "Failed",
};

const APPROVAL_STATUS_LABEL: Record<Approval["status"], string> = {
  waiting_for_you: "Waiting for you",
  approved: "Approved",
  declined: "Declined",
  expired: "Expired",
  voided: "Voided",
  consumed: "Approved and consumed",
};

function taskBadgeVariant(
  status: Task["status"],
): "default" | "secondary" | "outline" | "destructive" {
  if (status === "queued" || status === "running") return "default";
  if (status === "planned") return "secondary";
  if (status === "failed" || status === "blocked") return "destructive";
  return "outline";
}

function approvalBadgeVariant(
  status: Approval["status"],
): "default" | "secondary" | "outline" | "destructive" {
  if (status === "waiting_for_you") return "default";
  if (status === "consumed" || status === "approved") return "secondary";
  if (status === "voided" || status === "expired") return "destructive";
  return "outline";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function creditsLabel(credits: number): string {
  return `${credits} ${credits === 1 ? "credit" : "credits"}`;
}

export function GoalBoard({ goalId }: { goalId: string }) {
  const [goal, setGoal] = useState<Goal | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [phase, setPhase] = useState<"loading" | "done" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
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

  useEffect(() => {
    if (pendingApproval) setSheetOpen(true);
  }, [pendingApproval]);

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
      if (decision === "approve") setSheetOpen(false);
    } catch {
      setActionError(
        "We could not reach Openapp. Check your connection and try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  if (phase === "loading" && !goal) {
    return (
      <main
        className="mx-auto w-full max-w-5xl px-6 py-6"
        role="status"
        aria-live="polite"
      >
        <Skeleton className="h-8 w-72" />
        <Skeleton className="mt-3 h-4 w-96" />
        <div className="motion-stagger mt-6 grid gap-4 @workspace:grid-cols-3">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="mt-6 h-64 rounded-xl" />
      </main>
    );
  }

  if (phase === "error" || !goal) {
    return (
      <main className="mx-auto w-full max-w-5xl px-6 py-6">
        <Alert variant="destructive" className="max-w-2xl">
          <AlertCircleIcon aria-hidden />
          <AlertTitle>We couldn&apos;t load this goal</AlertTitle>
          <AlertDescription>
            <p>{error ?? "The goal was not found."}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-3 rounded-full"
              onClick={() => setAttempt((count) => count + 1)}
            >
              <RotateCcwIcon aria-hidden />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      </main>
    );
  }

  const progressValue = goal.progress?.value ?? 0;
  const percent = Math.min(
    100,
    Math.round((progressValue / goal.target.value) * 100),
  );
  const breakdownTotal = latestApproval?.costCredits ?? totalCredits;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="label text-muted-foreground">Goal</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {goal.title}
            </h1>
            <Badge
              variant={goal.status === "running" ? "default" : "secondary"}
            >
              {GOAL_STATUS_LABEL[goal.status]}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Target +{goal.target.value} {unitLabel(goal.target.unit)} by{" "}
            {goal.dueOn} · budget cap {creditsLabel(goal.maxCreditsPerCheckIn)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {pendingApproval ? (
            <Button
              type="button"
              className="rounded-full px-4"
              onClick={() => setSheetOpen(true)}
            >
              Review budget
            </Button>
          ) : latestApproval ? (
            <Button
              type="button"
              variant="secondary"
              className="rounded-full"
              onClick={() => setSheetOpen(true)}
            >
              View approval
            </Button>
          ) : (
            <Button
              render={<Link href="/goals/new" />}
              nativeButton={false}
              variant="secondary"
              className="rounded-full"
            >
              New goal
            </Button>
          )}
        </div>
      </header>

      <section
        aria-label="Goal progress and budget"
        className="motion-stagger mt-6 grid gap-4 @workspace:grid-cols-3"
      >
        <Card>
          <CardHeader>
            <p className="label text-muted-foreground">Progress</p>
            <CardTitle className="flex items-center gap-2">
              <TargetIcon
                className="size-4 text-muted-foreground"
                aria-hidden
              />
              {progressValue} of {goal.target.value}{" "}
              {unitLabel(goal.target.unit)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Progress value={percent} aria-label="Goal progress">
              <div className="flex w-full items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono">{percent}%</span>
                <span>due {goal.dueOn}</span>
              </div>
            </Progress>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <p className="label text-muted-foreground">Budget</p>
            <CardTitle>{creditsLabel(totalCredits)} planned</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Cap {creditsLabel(goal.maxCreditsPerCheckIn)} per check-in ·{" "}
              {tasks.length} {tasks.length === 1 ? "task" : "tasks"}. Nothing
              runs or spends before you approve.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <p className="label text-muted-foreground">Approval</p>
            <CardTitle>
              {latestApproval ? (
                <Badge variant={approvalBadgeVariant(latestApproval.status)}>
                  {APPROVAL_STATUS_LABEL[latestApproval.status]}
                </Badge>
              ) : (
                <span className="text-muted-foreground">None yet</span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              {latestApproval
                ? latestApproval.what
                : "Planning creates one budget approval for the whole plan."}
            </p>
          </CardContent>
        </Card>
      </section>

      <section aria-label="Tasks" className="mt-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="flex items-baseline gap-2 text-lg font-medium">
            Tasks
            <span className="text-sm font-normal text-muted-foreground">
              {tasks.length}
            </span>
          </h2>
        </div>
        {tasks.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-border py-12 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
              <ListChecksIcon
                className="size-5 text-muted-foreground"
                aria-hidden
              />
            </div>
            <h3 className="text-base font-medium">No tasks yet</h3>
            <p className="max-w-sm text-sm text-muted-foreground">
              Plan this goal with a playbook and the planner will write the
              briefs here.
            </p>
            <Button
              render={<Link href="/goals/new" />}
              nativeButton={false}
              variant="secondary"
              className="mt-1 rounded-full"
            >
              Start a goal
            </Button>
          </div>
        ) : (
          <Card>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title and brief</TableHead>
                    <TableHead>Channel</TableHead>
                    <TableHead>Cost credits</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {tasks.map((task) => (
                    <TableRow key={task.id}>
                      <TableCell className="max-w-md whitespace-normal">
                        <p className="font-medium">{task.title}</p>
                        {task.brief ? (
                          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                            {task.brief}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        {task.channel ? (
                          <Badge variant="outline">{task.channel}</Badge>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono">
                        {task.estimatedCredits ?? 0}
                      </TableCell>
                      <TableCell>
                        <Badge variant={taskBadgeVariant(task.status)}>
                          {TASK_STATUS_LABEL[task.status]}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </section>

      <MatchedCreators spaceId={goal.spaceId} tasks={tasks} />

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Agent activity</CardTitle>
          <CardDescription>
            Every planner step, tool call, reasoning line and served model.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PlannerActivity goalId={goalId} spaceId={goal.spaceId} />
        </CardContent>
      </Card>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent
          side="right"
          className="w-full gap-0 overflow-y-auto sm:max-w-md"
        >
          <SheetHeader>
            <p className="label text-muted-foreground">Budget approval</p>
            <SheetTitle>
              {latestApproval ? latestApproval.what : "Approve this budget?"}
            </SheetTitle>
            <SheetDescription>
              {latestApproval?.why ??
                "Nothing runs or spends until you approve this budget."}
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-4 px-4">
            {latestApproval ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={approvalBadgeVariant(latestApproval.status)}>
                    {APPROVAL_STATUS_LABEL[latestApproval.status]}
                  </Badge>
                  <span className="font-mono text-xs text-muted-foreground">
                    {approvalKindLabel(latestApproval.kind)} · expires{" "}
                    {formatDate(latestApproval.expiresAt)}
                  </span>
                </div>

                <div>
                  <p className="label text-muted-foreground">Cost breakdown</p>
                  <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
                    {tasks.map((task) => (
                      <li
                        key={task.id}
                        className="flex items-start justify-between gap-3 px-3 py-2 text-sm"
                      >
                        <span className="min-w-0">{task.title}</span>
                        <span className="font-mono text-muted-foreground">
                          {task.estimatedCredits ?? 0}
                        </span>
                      </li>
                    ))}
                    <li className="flex items-center justify-between gap-3 px-3 py-2 text-sm font-medium">
                      <span>Total</span>
                      <span className="font-mono">
                        {creditsLabel(breakdownTotal)}
                      </span>
                    </li>
                  </ul>
                </div>

                {latestApproval.ifDeclined ? (
                  <p className="text-sm text-muted-foreground">
                    If declined: {latestApproval.ifDeclined}
                  </p>
                ) : null}

                {actionError ? (
                  <Alert variant="destructive">
                    <AlertCircleIcon aria-hidden />
                    <AlertTitle>We couldn&apos;t record that</AlertTitle>
                    <AlertDescription>{actionError}</AlertDescription>
                  </Alert>
                ) : null}

                {latestApproval.status === "consumed" ? (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <CheckIcon className="size-4" aria-hidden />
                    Budget approved and consumed once. Tasks are queued and no
                    further approval is needed.
                  </p>
                ) : null}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                There is no budget waiting for you right now.
              </p>
            )}
          </div>

          <SheetFooter>
            {latestApproval ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  className="rounded-full"
                  disabled={
                    busy !== null || latestApproval.status !== "waiting_for_you"
                  }
                  onClick={() => void decide(latestApproval, "decline")}
                >
                  {busy === "decline" ? (
                    <LoaderIcon className="animate-spin" aria-hidden />
                  ) : null}
                  Decline
                </Button>
                <Button
                  type="button"
                  className="rounded-full px-4"
                  disabled={
                    busy !== null || latestApproval.status !== "waiting_for_you"
                  }
                  onClick={() => void decide(latestApproval, "approve")}
                >
                  {busy === "approve" ? (
                    <LoaderIcon className="animate-spin" aria-hidden />
                  ) : latestApproval.status === "consumed" ? (
                    <CheckIcon aria-hidden />
                  ) : (
                    <ArrowRightIcon aria-hidden />
                  )}
                  {latestApproval.status === "consumed"
                    ? "Budget approved"
                    : `Approve budget · ${creditsLabel(breakdownFor(latestApproval, totalCredits))}`}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                variant="secondary"
                className="rounded-full"
                onClick={() => setSheetOpen(false)}
              >
                Close
              </Button>
            )}
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </main>
  );
}

function breakdownFor(approval: Approval, fallback: number): number {
  return approval.costCredits ?? fallback;
}
