// Task board registries: which column a status sits in, and how each kind of
// assignee (agent, workflow, hired person, you) is shown on a card.
import type { Schema } from "@/lib/api/index.ts";

type Task = Schema<"Task">;

export type TaskColumn = "todo" | "working" | "needs_you" | "done";

export const TASK_COLUMN_OF = {
  planned: "todo",
  queued: "todo",
  booked: "todo",
  running: "working",
  paused: "working",
  waiting_for_you: "needs_you",
  blocked: "needs_you",
  failed: "needs_you",
  released: "done",
  done: "done",
  skipped: "done",
  cancelled: "done",
} as const satisfies Record<Task["status"], TaskColumn>;

export const TASK_COLUMNS = [
  { key: "todo", label: "To do" },
  { key: "working", label: "Working" },
  { key: "needs_you", label: "Needs you" },
  { key: "done", label: "Done" },
] as const satisfies readonly { key: TaskColumn; label: string }[];

export const ASSIGNEE_LABEL = {
  agent: "Agent",
  workflow: "Automation",
  provider: "Hired person",
  owner: "You",
} as const satisfies Record<Task["assignee"]["type"], string>;

export function groupTasks(tasks: readonly Task[]): Record<TaskColumn, Task[]> {
  const groups: Record<TaskColumn, Task[]> = {
    todo: [],
    working: [],
    needs_you: [],
    done: [],
  };
  for (const task of tasks) groups[TASK_COLUMN_OF[task.status]].push(task);
  return groups;
}

/** Plan while nothing has started yet; Do once any task is under way or done. */
export function goalStage(goal: Schema<"Goal">, tasks: readonly Task[]): 2 | 3 {
  const started = tasks.some((task) => task.status !== "planned");
  return goal.status === "running" || started ? 3 : 2;
}
