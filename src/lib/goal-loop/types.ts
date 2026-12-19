import type { Schema } from "../api/index.ts";

export type Goal = Schema<"Goal">;
export type Approval = Schema<"Approval">;
export type AgentRun = Schema<"AgentRun">;
export type RunStep = Schema<"RunStep">;
export type Measure = Schema<"Measure">;
export type StopReason = NonNullable<Goal["stopReason"]>;
export type ApprovalKind = Approval["kind"];

/** Something the planner wants done in this Check-in. Gated kinds need the owner's yes. */
export interface ProposedAction {
  kind: "draft" | ApprovalKind;
  taskId: string;
  what: string;
  because: string;
  costCredits: number;
  amount?: Schema<"Money">;
  /** Per-task credits the budget covers; order never matters for the digest. */
  items?: readonly { taskId: string; costCredits: number }[];
  /** Job accept only: the exact match and creator the approval pins. */
  matchId?: string;
  providerId?: string;
}

/** The non-deterministic half: an agent (LLM) decides what to try next. */
export interface Planner {
  plan(input: PlanInput): Promise<PlanResult>;
}

export interface PlanInput {
  goal: Goal;
  gap: Measure;
  rules: readonly string[];
  checkInNumber: number;
}

export interface PlanResult {
  nextPlan: string;
  actions: ProposedAction[];
}

/** Per-attempt context: GoalLoop's run id changes every Check-in. */
export interface ExecuteContext {
  spaceId: string;
  runId: string;
  now: Date;
}

/** Carries out an allowed action and reports how much it moved the Goal's measure. */
export interface Executor {
  execute(
    action: ProposedAction,
    context: ExecuteContext,
  ): Promise<{ gain: number; outputId?: string }>;
}

export interface Clock {
  now(): Date;
}
