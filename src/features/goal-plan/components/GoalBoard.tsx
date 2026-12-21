"use client";

// Board 5.4 + 6.0/6.1 approval: goal header, progress, budget summary, task
// data table, agent activity and the fixed budget approval sheet. Approving
// consumes the Approval once and queues tasks; declining leaves them planned.
import { AlertCircleIcon, RotateCcwIcon, TargetIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { StageBar } from "@/components/shell/StageBar";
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
import { Skeleton } from "@/components/ui/skeleton";
import { MatchedCreators } from "@/features/providers/client";
import type { Schema } from "@/lib/api/index.ts";
import { goalStage } from "../lib/board.ts";
import { usePlan } from "../lib/use-plan.ts";
import { unitLabel } from "../schema.ts";
import {
  APPROVAL_STATUS_LABEL,
  ApprovalSheet,
  approvalBadgeVariant,
  creditsLabel,
} from "./ApprovalSheet.tsx";
import { CriteriaCard } from "./CriteriaCard.tsx";
import { PlannerActivity } from "./PlannerActivity.tsx";
import { TaskBoard } from "./TaskBoard.tsx";

type Goal = Schema<"Goal">;

const GOAL_STATUS_LABEL: Record<Goal["status"], string> = {
  idea: "Idea",
  planned: "Planned",
  running: "Running",
  paused: "Paused",
  done: "Done",
  archived: "Archived",
};

export function GoalBoard({ goalId }: { goalId: string }) {
  const {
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
    reload,
  } = usePlan(goalId);
  const [sheetOpen, setSheetOpen] = useState(false);
  const setAttempt = (_: (count: number) => number) => reload();

  useEffect(() => {
    if (pendingApproval) setSheetOpen(true);
  }, [pendingApproval]);

  if (phase === "loading" && !goal) {
    return (
      <main
        className="mx-auto w-full max-w-5xl px-4 py-10 @3xl:px-8"
        role="status"
        aria-live="polite"
      >
        <Skeleton className="h-8 w-72" />
        <Skeleton className="mt-3 h-4 w-96" />
        <div className="motion-stagger mt-6 grid grid-cols-1 gap-4 @workspace:grid-cols-3">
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
      <main className="mx-auto w-full max-w-5xl px-4 py-10 @3xl:px-8">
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
  const _breakdownTotal = latestApproval?.costCredits ?? totalCredits;

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-10 @3xl:px-8">
      <div className="mb-4 flex justify-end">
        <StageBar mode="win" current={goalStage(goal, tasks)} />
      </div>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="label text-muted-foreground">Goal</p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-medium tracking-tight">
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
        className="motion-stagger mt-6 grid grid-cols-1 gap-4 @workspace:grid-cols-3"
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
          <CriteriaCard goalId={goalId} facts={[]} tasks={tasks} />
        ) : (
          <TaskBoard tasks={tasks} />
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

      <ApprovalSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        latestApproval={latestApproval}
        tasks={tasks}
        totalCredits={totalCredits}
        busy={busy}
        actionError={actionError}
        decide={async (approval, decision) => {
          const done = await decide(approval, decision);
          if (done === "approve") setSheetOpen(false);
        }}
      />
    </main>
  );
}
