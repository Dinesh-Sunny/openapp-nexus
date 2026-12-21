// Goal workspace task board: four columns by status, one card per Task that
// shows who does it (agent, automation, hired person or you) and its cost.
import {
  BotIcon,
  UserIcon,
  UserRoundCheckIcon,
  WorkflowIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Schema } from "@/lib/api/index.ts";
import { formatMoney } from "@/lib/money.ts";
import { cn } from "@/lib/utils";
import { ASSIGNEE_LABEL, groupTasks, TASK_COLUMNS } from "../lib/board.ts";

type Task = Schema<"Task">;

const ASSIGNEE_ICON = {
  agent: BotIcon,
  workflow: WorkflowIcon,
  provider: UserRoundCheckIcon,
  owner: UserIcon,
} as const satisfies Record<Task["assignee"]["type"], typeof BotIcon>;

function cost(task: Task): string | null {
  if (task.priceAllIn) {
    return formatMoney(task.priceAllIn);
  }
  if (task.estimatedCredits) {
    return `${task.estimatedCredits} ${task.estimatedCredits === 1 ? "credit" : "credits"}`;
  }
  return null;
}

function TaskCard({ task, label }: { task: Task; label: string }) {
  const Icon = ASSIGNEE_ICON[task.assignee.type];
  const price = cost(task);
  const needsYou =
    task.status === "waiting_for_you" || task.status === "blocked";
  return (
    <li
      className={cn(
        "motion-enter flex flex-col gap-2 rounded-xl border bg-card p-3 text-ui",
        needsYou ? "border-primary" : "border-border",
      )}
    >
      <p className="font-medium text-foreground">{task.title}</p>
      {task.brief ? (
        <p className="line-clamp-2 text-xs text-muted-foreground">
          {task.brief}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Icon className="size-3.5" aria-hidden />
          {ASSIGNEE_LABEL[task.assignee.type]}
        </span>
        {price ? <span className="tabular-nums">{price}</span> : null}
      </div>
      {task.status === "running" ? (
        <Badge variant="default" className="self-start">
          {label}
        </Badge>
      ) : null}
    </li>
  );
}

const STATUS_WORDS: Partial<Record<Task["status"], string>> = {
  running: "Working now",
};

export function TaskBoard({ tasks }: { tasks: readonly Task[] }) {
  const groups = groupTasks(tasks);
  return (
    <div className="grid grid-cols-1 gap-3 @3xl:grid-cols-4">
      {TASK_COLUMNS.map((column) => (
        <section
          key={column.key}
          aria-labelledby={`col-${column.key}`}
          className="flex flex-col gap-2 rounded-2xl bg-muted p-2"
        >
          <h3
            id={`col-${column.key}`}
            className="flex items-center justify-between px-2 pt-1 text-ui font-medium"
          >
            {column.label}
            <span className="text-muted-foreground">
              {groups[column.key].length}
            </span>
          </h3>
          <ul className="motion-stagger flex flex-col gap-2">
            {groups[column.key].map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                label={STATUS_WORDS[task.status] ?? ""}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
