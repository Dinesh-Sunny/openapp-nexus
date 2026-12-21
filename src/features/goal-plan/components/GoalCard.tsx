"use client";

// One Goal as a card (Recraft-style project cover): title, a live preview of
// its Workroom (what waits for you, the next decision), progress and due date.
import Link from "next/link";
import { useMemo } from "react";
import { Countdown, endOfDay } from "@/components/Countdown";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { goalPulse, isPrizeGoal, prizeLabel } from "../lib/progress.ts";
import { useCriteria } from "../lib/use-criteria.ts";

const STATUS_LABEL = {
  idea: "Idea",
  planned: "Planned",
  running: "Running",
  paused: "Paused",
  done: "Done",
  archived: "Archived",
} as const satisfies Record<Schema<"Goal">["status"], string>;

export function GoalCard({ goal }: { goal: Schema<"Goal"> }) {
  const room = useApi(
    () =>
      client.GET("/goals/{goalId}/workroom", {
        params: { path: { goalId: goal.id } },
      }),
    [goal.id],
    "",
  );
  const plan = useApi(
    () =>
      client.GET("/tasks", {
        params: { query: { spaceId: goal.spaceId, goalId: goal.id } },
      }),
    [goal.id, goal.spaceId],
    "",
  );
  // What needs you, from the live Tasks: an agent waiting on you or a failed
  // run first; else your own next Task.
  const tasks = plan.phase === "done" ? (plan.data.items ?? []) : [];
  const decisions = [
    ...tasks.filter(
      (t) => t.status === "waiting_for_you" || t.status === "failed",
    ),
    ...tasks.filter(
      (t) =>
        t.assignee?.type === "owner" &&
        t.status !== "done" &&
        t.status !== "waiting_for_you",
    ),
  ];
  const crit = useCriteria(goal.id).items ?? [];
  const pulse = goalPulse(
    goal,
    crit.length
      ? {
          done: crit.filter((c) => c.status === "met").length,
          total: crit.length,
          criteria: true,
        }
      : // No criteria yet: the live Tasks, never the Workroom's setup list.
        {
          done: tasks.filter((t) => t.status === "done").length,
          total: tasks.length,
          unit: "Tasks",
        },
  );
  const deadline = useMemo(() => endOfDay(goal.dueOn), [goal.dueOn]);
  const due = new Date(goal.dueOn).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
  return (
    <Link
      href={`/goals/${goal.id}`}
      className="motion-lift flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 focus-ring"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm leading-snug font-medium">{goal.title}</h3>
        <Badge variant="secondary">{STATUS_LABEL[goal.status]}</Badge>
      </div>
      {decisions.length ? (
        <p className="flex min-w-0 items-center gap-2 text-sm">
          <span
            className="size-2 shrink-0 rounded-full bg-highlight"
            aria-hidden
          />
          <span className="truncate">
            <span className="text-muted-foreground">Needs you: </span>
            {decisions[0]?.title}
          </span>
        </p>
      ) : room.phase === "error" ? (
        <span className="text-xs text-muted-foreground">
          Open to set up its Workroom
        </span>
      ) : null}
      <Progress
        value={Math.round(pulse.share * 100)}
        aria-label={pulse.detail}
      />
      <div className="flex items-center justify-between text-ui text-muted-foreground">
        <span title={pulse.detail}>
          {pulse.label}
          {isPrizeGoal(goal) ? ` · ${prizeLabel(goal)}` : ""}
        </span>
        <span className="inline-flex items-center gap-1.5" title={`Due ${due}`}>
          <Countdown target={deadline} />
        </span>
      </div>
    </Link>
  );
}
