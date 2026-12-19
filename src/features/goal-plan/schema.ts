// Planner input, structured plan output and wire mapping for goal-plan.
import { z } from "zod";

export const PLANNER_AGENT_ID = "planner";
export const PLANNER_PROMPT_VERSION = "planner-v1";

export const MIN_TASKS = 3;
export const MAX_TASKS = 6;
export const MAX_TITLE_CHARS = 120;
export const MAX_BRIEF_CHARS = 2000;
export const MAX_CHANNEL_CHARS = 60;
export const MAX_RULE_CHARS = 500;
export const MAX_BODY_CHARS = 8_192;
export const MAX_PAGE_SIZE = 100;
export const PAGE_SIZE_DEFAULT = 25;

/** Budget approval kind from the contract Approval kind enum. */
export const BUDGET_KIND = "pay" as const;

export const dateOnly = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

export const measureSchema = z.object({
  unit: z.string().trim().min(1).max(60),
  value: z.number().positive().max(1_000_000),
});

export const taskDraftSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1)
    .max(MAX_TITLE_CHARS)
    .describe("Short task title, e.g. Film three Saturday brunch clips"),
  brief: z
    .string()
    .trim()
    .min(1)
    .max(MAX_BRIEF_CHARS)
    .describe(
      "What the creator must do: hook, format, deliverable and timing, concrete enough to shoot without asking",
    ),
  channel: z
    .string()
    .trim()
    .min(1)
    .max(MAX_CHANNEL_CHARS)
    .describe("Where it goes, e.g. instagram, google, email, in_store"),
  costCredits: z
    .number()
    .int()
    .nonnegative()
    .describe("Whole credit cost of the task, 0 when free"),
  dueOn: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .describe("Due date, YYYY-MM-DD, on or before the goal's due date"),
  waitsFor: z
    .array(z.number().int().nonnegative())
    .max(5)
    .optional()
    .describe("Zero-based indexes of earlier tasks this one waits for"),
});

export const planSchema = z
  .object({
    tasks: z
      .array(taskDraftSchema)
      .min(MIN_TASKS)
      .max(MAX_TASKS)
      .describe("3 to 6 tasks that together move the goal"),
    nextPlan: z
      .string()
      .trim()
      .min(1)
      .max(1000)
      .describe("What happens next and why, in the owner's words"),
  })
  .meta({ title: "submit_plan" });

export const PLAN_TOOL_NAME = "submit_plan";

export type PlannerTaskDraft = z.infer<typeof taskDraftSchema>;
export type PlannerPlan = z.infer<typeof planSchema>;

/** Drops self/forward waitsFor indexes the model sometimes emits (keeps only earlier tasks). */
export function repairPlan(plan: PlannerPlan): PlannerPlan {
  return {
    ...plan,
    tasks: plan.tasks.map((task, index) => ({
      ...task,
      waitsFor: [
        ...new Set((task.waitsFor ?? []).filter((wait) => wait < index)),
      ],
    })),
  };
}

/** Dependencies may only point at earlier tasks, so the graph is acyclic. */
export function validatePlan(plan: PlannerPlan): PlannerPlan {
  plan.tasks.forEach((task, index) => {
    for (const waitIndex of task.waitsFor ?? []) {
      if (waitIndex >= index) {
        throw new Error(
          `task ${index} cannot wait for ${waitIndex}; dependencies only point at earlier tasks`,
        );
      }
    }
  });
  return plan;
}

export const createGoalInputSchema = z.object({
  title: z.string().trim().min(1).max(MAX_TITLE_CHARS),
  target: measureSchema,
  dueOn: dateOnly,
  maxCreditsPerCheckIn: z.number().int().nonnegative().max(100_000).default(60),
  checkInEvery: z.enum(["daily", "twice_weekly", "weekly"]).default("weekly"),
  isInFocus: z.boolean().default(true),
});
export type CreateGoalInput = z.infer<typeof createGoalInputSchema>;

export const planRequestSchema = z.object({
  templateId: z.string().trim().min(1).max(64),
});

export const steerInputSchema = z
  .object({
    target: measureSchema.optional(),
    rule: z.string().trim().min(1).max(MAX_RULE_CHARS).optional(),
  })
  .refine((value) => value.target !== undefined || value.rule !== undefined, {
    message: "Send a target, a rule or both",
  });
export type SteerInput = z.infer<typeof steerInputSchema>;

export const decideInputSchema = z.object({
  decision: z.enum(["approve", "decline"]),
});
export type DecideInput = z.infer<typeof decideInputSchema>;

export const TASK_STATUSES = [
  "planned",
  "waiting_for_you",
  "queued",
  "booked",
  "running",
  "paused",
  "blocked",
  "released",
  "done",
  "skipped",
  "cancelled",
  "failed",
] as const;

export const APPROVAL_STATUSES = [
  "waiting_for_you",
  "approved",
  "declined",
  "expired",
  "voided",
  "consumed",
] as const;

export const AGENT_RUN_KINDS = ["task", "plan", "sub", "generate"] as const;

export const AGENT_RUN_STATUSES = [
  "running",
  "waiting",
  "done",
  "failed",
  "stopped",
  "interrupted",
] as const;

// spaceId is resolved server-side; the query param is accepted but ignored.
export const listTasksQuerySchema = z.object({
  spaceId: z.string().trim().optional(),
  goalId: z.string().trim().min(1).optional(),
  playbookId: z.string().trim().min(1).optional(),
  status: z.enum(TASK_STATUSES).optional(),
});

export const listApprovalsQuerySchema = z.object({
  spaceId: z.string().trim().optional(),
  status: z.enum(APPROVAL_STATUSES).optional(),
});

export const listAgentRunsQuerySchema = z.object({
  spaceId: z.string().trim().optional(),
  goalId: z.string().trim().min(1).optional(),
  kind: z.enum(AGENT_RUN_KINDS).optional(),
  status: z.enum(AGENT_RUN_STATUSES).optional(),
});

export const NOTHING_SPENDS_IF_DECLINED =
  "Nothing runs and no credits are spent.";
