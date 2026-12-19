// Goal-plan database logic: create goal, run the planner, persist the playbook,
// tasks, dependencies and one budget Approval, then gate spending on the
// Approval's single consumption (ApprovalStore rules + shared harness gate).
import { randomUUID } from "node:crypto";
import { and, asc, count, desc, eq, sql } from "drizzle-orm";
import type { Db } from "../../../db/index.ts";
import {
  agentRuns,
  approvals,
  dependencies,
  events,
  goals,
  knowledgeItems,
  playbooks,
  playbookTemplates,
  spaces,
  tasks,
} from "../../../db/schema/index.ts";
import { assertConsumedApproval } from "../../../lib/agents/gated.ts";
import { modelFor } from "../../../lib/ai/models.ts";
import type { Schema } from "../../../lib/api/index.ts";
import {
  ApprovalError,
  ApprovalStore,
  actionDigest,
} from "../../../lib/goal-loop/approvals.ts";
import { APPROVAL_TTL_MS, ID_PREFIX } from "../../../lib/goal-loop/config.ts";
import {
  gapOf,
  isValidCost,
  overCreditCap,
  stopBeforeCheckIn,
} from "../../../lib/goal-loop/rails.ts";
import type { Goal, ProposedAction } from "../../../lib/goal-loop/types.ts";
import { getPlaybookTemplate } from "../../playbooks/index.ts";
import {
  type PlannerInput,
  PlannerModelError,
  type PlannerRunResult,
  runPlannerAgent,
} from "../agent.ts";
import {
  BUDGET_KIND,
  type CreateGoalInput,
  NOTHING_SPENDS_IF_DECLINED,
  PLANNER_AGENT_ID,
  PLANNER_PROMPT_VERSION,
  type PlannerPlan,
  type SteerInput,
} from "../schema.ts";

export class PlanError extends Error {
  readonly status: number;
  readonly code: string;
  readonly title: string;

  constructor(status: number, code: string, title: string, detail: string) {
    super(detail);
    this.name = "PlanError";
    this.status = status;
    this.code = code;
    this.title = title;
  }
}

function newId(prefix: string): string {
  return `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
}

type GoalRow = typeof goals.$inferSelect;
type TaskRow = typeof tasks.$inferSelect;
type ApprovalRow = typeof approvals.$inferSelect;
type AgentRunRow = typeof agentRuns.$inferSelect;

export function toGoal(row: GoalRow): Schema<"Goal"> {
  return {
    id: row.id,
    spaceId: row.spaceId,
    title: row.title,
    target: { unit: row.targetUnit, value: row.targetValue },
    dueOn: row.dueOn,
    isInFocus: row.isInFocus,
    status: row.status,
    checkInEvery: row.checkInEvery ?? "weekly",
    maxCheckIns: row.maxCheckIns ?? 12,
    noProgressCheckIns: row.noProgressCheckIns ?? 3,
    maxCreditsPerCheckIn: row.maxCreditsPerCheckIn ?? 60,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    etag: row.etag,
    ...(row.baselineUnit && row.baselineValue !== null
      ? { baseline: { unit: row.baselineUnit, value: row.baselineValue } }
      : {}),
    ...(row.progressUnit && row.progressValue !== null
      ? { progress: { unit: row.progressUnit, value: row.progressValue } }
      : {}),
    ...(row.lastCheckInAt
      ? { lastCheckInAt: row.lastCheckInAt.toISOString() }
      : {}),
    ...(row.stopReason ? { stopReason: row.stopReason } : {}),
  };
}

export function toTask(row: TaskRow): Schema<"Task"> {
  return {
    id: row.id,
    spaceId: row.spaceId,
    playbookId: row.playbookId,
    title: row.title,
    type: row.type,
    assignee: row.assignee,
    status: row.status,
    isPaid: row.isPaid,
    requiresApproval: row.requiresApproval,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    etag: row.etag,
    ...(row.brief ? { brief: row.brief } : {}),
    ...(row.channel ? { channel: row.channel } : {}),
    ...(row.checklist ? { checklist: row.checklist } : {}),
    ...(row.dueAt ? { dueAt: row.dueAt.toISOString() } : {}),
    ...(row.priceAllIn ? { priceAllIn: row.priceAllIn } : {}),
    ...(row.estimatedCredits !== null
      ? { estimatedCredits: row.estimatedCredits }
      : {}),
    ...(row.blockedReason ? { blockedReason: row.blockedReason } : {}),
  };
}

export function toApproval(row: ApprovalRow): Schema<"Approval"> {
  return {
    id: row.id,
    spaceId: row.spaceId,
    subject: row.subject,
    kind: row.kind,
    what: row.what,
    status: row.status,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    etag: row.etag,
    ...(row.why ? { why: row.why } : {}),
    ...(row.amount ? { amount: row.amount } : {}),
    ...(row.costCredits !== null ? { costCredits: row.costCredits } : {}),
    ...(row.alternatives ? { alternatives: row.alternatives } : {}),
    ...(row.ifDeclined ? { ifDeclined: row.ifDeclined } : {}),
    ...(row.actionDigest ? { actionDigest: row.actionDigest } : {}),
    ...(row.decidedAt ? { decidedAt: row.decidedAt.toISOString() } : {}),
    ...(row.decidedBy ? { decidedBy: row.decidedBy } : {}),
    ...(row.consumedAt ? { consumedAt: row.consumedAt.toISOString() } : {}),
    ...(row.consumedByRunId ? { consumedByRunId: row.consumedByRunId } : {}),
    ...(row.requestedByRunId ? { requestedByRunId: row.requestedByRunId } : {}),
  };
}

export function toAgentRun(row: AgentRunRow): Schema<"AgentRun"> {
  return {
    id: row.id,
    spaceId: row.spaceId,
    agentId: row.agentId,
    kind: row.kind,
    subject: row.subject,
    modelVersion: row.modelVersion,
    promptVersion: row.promptVersion,
    status: row.status,
    startedAt: row.startedAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    etag: row.etag,
    ...(row.spec ? { spec: row.spec } : {}),
    ...(row.skillsUsed ? { skillsUsed: row.skillsUsed } : {}),
    ...(row.toolsUsed ? { toolsUsed: row.toolsUsed } : {}),
    ...(row.parentRunId ? { parentRunId: row.parentRunId } : {}),
    ...(row.handoffSummary ? { handoffSummary: row.handoffSummary } : {}),
    ...(row.templateVersion !== null
      ? { templateVersion: row.templateVersion }
      : {}),
    ...(row.summary ? { summary: row.summary } : {}),
    ...(row.steps ? { steps: row.steps } : {}),
    ...(row.citations ? { citations: row.citations } : {}),
    ...(row.usedCredits !== null ? { usedCredits: row.usedCredits } : {}),
    ...(row.outputIds ? { outputIds: row.outputIds } : {}),
    ...(row.gapAtStart ? { gapAtStart: row.gapAtStart } : {}),
    ...(row.nextPlan ? { nextPlan: row.nextPlan } : {}),
    ...(row.waitingFor ? { waitingFor: row.waitingFor } : {}),
    ...(row.failureClass ? { failureClass: row.failureClass } : {}),
    ...(row.stopState ? { stopState: row.stopState } : {}),
    ...(row.checkpointRef ? { checkpointRef: row.checkpointRef } : {}),
    ...(row.resumedFromRunId ? { resumedFromRunId: row.resumedFromRunId } : {}),
    ...(row.endedAt ? { endedAt: row.endedAt.toISOString() } : {}),
  };
}

function approvalAction(row: ApprovalRow): ProposedAction {
  const action: ProposedAction = {
    kind: row.kind,
    taskId: row.subject.id,
    what: row.what,
    because: row.why ?? "",
    costCredits: row.costCredits ?? 0,
  };
  if (row.amount) action.amount = row.amount;
  return action;
}

export async function getApprovalEtag(
  db: Db,
  approvalId: string,
): Promise<string | null> {
  const [row] = await db
    .select({ etag: approvals.etag })
    .from(approvals)
    .where(eq(approvals.id, approvalId))
    .limit(1);
  return row?.etag ?? null;
}

export async function getGoal(db: Db, goalId: string): Promise<Schema<"Goal">> {
  const [row] = await db
    .select()
    .from(goals)
    .where(eq(goals.id, goalId))
    .limit(1);
  if (!row)
    throw new PlanError(
      404,
      "not_found",
      "Goal not found",
      "No goal with that id.",
    );
  return toGoal(row);
}

export async function createGoal(
  db: Db,
  input: CreateGoalInput,
): Promise<Schema<"Goal">> {
  const [space] = await db
    .select({ id: spaces.id })
    .from(spaces)
    .where(eq(spaces.id, input.spaceId))
    .limit(1);
  if (!space) {
    throw new PlanError(
      404,
      "not_found",
      "Space not found",
      "No Space with that id.",
    );
  }
  const [row] = await db
    .insert(goals)
    .values({
      id: newId("gol"),
      spaceId: input.spaceId,
      title: input.title,
      targetUnit: input.target.unit,
      targetValue: input.target.value,
      dueOn: input.dueOn,
      isInFocus: input.isInFocus,
      status: "planned",
      checkInEvery: input.checkInEvery,
      maxCheckIns: 12,
      noProgressCheckIns: 3,
      maxCreditsPerCheckIn: input.maxCreditsPerCheckIn,
    })
    .returning();
  if (!row)
    throw new PlanError(
      500,
      "internal_error",
      "Something went wrong",
      "Could not save the goal.",
    );
  return toGoal(row);
}

export interface PlanGoalDeps {
  runPlanner?: (input: PlannerInput) => Promise<PlannerRunResult>;
  now?: Date;
}

function plannerInputFrom(
  goal: Schema<"Goal">,
  template: Schema<"PlaybookTemplate">,
  profile: string[],
  rules: string[],
): PlannerInput {
  return {
    goal: {
      title: goal.title,
      targetUnit: goal.target.unit,
      targetValue: goal.target.value,
      dueOn: goal.dueOn,
      maxCreditsPerCheckIn: goal.maxCreditsPerCheckIn ?? 60,
    },
    playbook: {
      title: template.title,
      method: template.method,
      result: template.result ?? null,
      businessName: template.businessName ?? null,
      sourceUrl: template.sourceUrl ?? null,
      sourceQuote: template.sourceQuote ?? null,
    },
    profile,
    rules,
  };
}

export interface PlanTaskIds {
  spaceId: string;
  playbookId: string;
  taskIds: readonly string[];
  runId: string;
}

/** Pure mapping from the structured plan to task insert rows. */
export function planTaskRows(
  plan: PlannerPlan,
  ids: PlanTaskIds,
): (typeof tasks.$inferInsert)[] {
  return plan.tasks.map((draft, index) => ({
    id: ids.taskIds[index] as string,
    spaceId: ids.spaceId,
    playbookId: ids.playbookId,
    title: draft.title,
    type: "content",
    brief: draft.brief,
    channel: draft.channel,
    assignee: { type: "agent" as const, agentId: "creator" },
    dueAt: new Date(`${draft.dueOn}T09:00:00.000Z`),
    estimatedCredits: draft.costCredits,
    isPaid: draft.costCredits > 0,
    requiresApproval: true,
    status: "planned" as const,
  }));
}

/** Pure mapping from plan waitsFor indexes to dependency insert rows (acyclic). */
export function planDependencyRows(
  plan: PlannerPlan,
  ids: PlanTaskIds,
  makeId: () => string = () => newId("dep"),
): (typeof dependencies.$inferInsert)[] {
  return plan.tasks.flatMap((draft, index) =>
    (draft.waitsFor ?? []).map((waitIndex) => ({
      id: makeId(),
      spaceId: ids.spaceId,
      waiterType: "task" as const,
      waiterId: ids.taskIds[index] as string,
      waitsForTaskId: ids.taskIds[waitIndex] as string,
      reason:
        `Waits for ${plan.tasks[waitIndex]?.title ?? "an earlier task"}`.slice(
          0,
          200,
        ),
      status: "active" as const,
      createdBy: {
        type: "agent" as const,
        id: PLANNER_AGENT_ID,
        agentRunId: ids.runId,
      },
    })),
  );
}

/** Budget proposed by the plan; fails closed on invalid or over-cap costs. */
export function planBudget(
  goal: Goal,
  plan: PlannerPlan,
): { actions: ProposedAction[]; totalCredits: number; overCap: boolean } {
  const actions: ProposedAction[] = plan.tasks.map((task) => ({
    kind: BUDGET_KIND,
    taskId: "pending",
    what: task.title,
    because: task.brief,
    costCredits: task.costCredits,
  }));
  const invalid = actions.some((action) => !isValidCost(action.costCredits));
  const overCap = invalid || overCreditCap(goal, actions);
  const totalCredits = actions.reduce(
    (sum, action) => sum + action.costCredits,
    0,
  );
  return { actions, totalCredits, overCap };
}

async function failRun(
  db: Db,
  base: {
    runId: string;
    spaceId: string;
    goalId: string;
    startedAt: Date;
    model: string;
    usedCredits: number;
  },
  failureClass: Schema<"AgentRun">["failureClass"],
  summary: string,
  steps: Schema<"AgentRun">["steps"],
): Promise<never> {
  await db.insert(agentRuns).values({
    id: base.runId,
    spaceId: base.spaceId,
    agentId: PLANNER_AGENT_ID,
    kind: "plan",
    subject: { type: "goal", id: base.goalId },
    modelVersion: base.model,
    promptVersion: PLANNER_PROMPT_VERSION,
    summary: summary.slice(0, 500),
    steps,
    usedCredits: base.usedCredits,
    status: "failed",
    failureClass,
    startedAt: base.startedAt,
    endedAt: new Date(),
  });
  throw new PlanError(
    500,
    failureClass === "failed_closed" ? "over_credit_cap" : "plan_failed",
    failureClass === "failed_closed"
      ? "Plan over credit cap"
      : "Planning failed",
    summary.slice(0, 300),
  );
}

export async function planGoal(
  db: Db,
  goalId: string,
  templateId: string,
  deps: PlanGoalDeps = {},
): Promise<Schema<"AgentRun">> {
  const now = deps.now ?? new Date();
  const runPlanner = deps.runPlanner ?? runPlannerAgent;
  const [goalRow] = await db
    .select()
    .from(goals)
    .where(eq(goals.id, goalId))
    .limit(1);
  if (!goalRow) {
    throw new PlanError(
      404,
      "not_found",
      "Goal not found",
      "No goal with that id.",
    );
  }
  const goal = toGoal(goalRow);
  const [counterRow] = await db
    .select({ value: count() })
    .from(agentRuns)
    .where(
      and(
        eq(agentRuns.spaceId, goal.spaceId),
        eq(agentRuns.kind, "plan"),
        sql`${agentRuns.subject}->>'type' = 'goal'`,
        sql`${agentRuns.subject}->>'id' = ${goalId}`,
      ),
    );
  const stop = stopBeforeCheckIn(
    goal,
    { checkIns: counterRow?.value ?? 0, checkInsWithoutGain: 0 },
    now,
  );
  if (stop) {
    throw new PlanError(
      409,
      "goal_stopped",
      "Goal cannot be planned",
      `The loop stops before this check-in: ${stop}.`,
    );
  }

  const template = await getPlaybookTemplate(db, templateId);
  if (!template) {
    throw new PlanError(
      404,
      "not_found",
      "Playbook not found",
      "No playbook template with that id.",
    );
  }
  if (template.status !== "live") {
    throw new PlanError(
      422,
      "invalid_template",
      "Playbook not live",
      "Pick a live playbook template.",
    );
  }

  const profileRows = await db
    .select({ text: knowledgeItems.text })
    .from(knowledgeItems)
    .where(
      and(
        eq(knowledgeItems.spaceId, goal.spaceId),
        eq(knowledgeItems.scope, "space"),
      ),
    )
    .limit(12);
  const ruleRows = await db
    .select({ text: knowledgeItems.text })
    .from(knowledgeItems)
    .where(
      and(
        eq(knowledgeItems.spaceId, goal.spaceId),
        eq(knowledgeItems.scope, "goal"),
        eq(knowledgeItems.scopeId, goalId),
        eq(knowledgeItems.kind, "rule"),
      ),
    )
    .orderBy(asc(knowledgeItems.createdAt));

  const runId = newId(ID_PREFIX.run);
  const startedAt = new Date();
  const modelForRun = modelFor("plan");
  let result: PlannerRunResult;
  try {
    result = await runPlanner(
      plannerInputFrom(
        goal,
        template,
        profileRows.map((row) => row.text),
        ruleRows.map((row) => row.text),
      ),
    );
  } catch (error) {
    if (error instanceof PlannerModelError) {
      return failRun(
        db,
        {
          runId,
          spaceId: goal.spaceId,
          goalId,
          startedAt,
          model: modelForRun,
          usedCredits: 0,
        },
        "retryable",
        `Planner failed: ${error.reason}`,
        [
          {
            action: "Planner failed",
            because: error.reason,
            tool: "model",
            occurredAt: new Date().toISOString(),
          },
        ],
      );
    }
    throw error;
  }

  const plan: PlannerPlan = result.plan;
  const budget = planBudget(goal, plan);
  if (budget.overCap) {
    return failRun(
      db,
      {
        runId,
        spaceId: goal.spaceId,
        goalId,
        startedAt,
        model: result.model,
        usedCredits: result.usedCredits,
      },
      "failed_closed",
      `Plan needs ${budget.totalCredits} credits, over the cap of ${goal.maxCreditsPerCheckIn ?? 60}.`,
      result.steps,
    );
  }

  const totalCredits = budget.totalCredits;
  const taskCount = plan.tasks.length;
  const playbookId = newId("pbk");
  const taskIds = plan.tasks.map(() => newId("tsk"));
  const firstTaskId = taskIds[0];
  if (!firstTaskId) {
    throw new PlanError(
      500,
      "internal_error",
      "Something went wrong",
      "Planner returned no tasks.",
    );
  }
  const what = `Budget: ${totalCredits} credits for ${taskCount} tasks`;
  const action: ProposedAction = {
    kind: BUDGET_KIND,
    taskId: firstTaskId,
    what,
    because: plan.nextPlan.slice(0, 300),
    costCredits: totalCredits,
  };
  const approvalId = newId(ID_PREFIX.approval);
  const approvalExpiresAt = new Date(now.getTime() + APPROVAL_TTL_MS);

  const run = await db.transaction(async (tx) => {
    await tx.insert(playbooks).values({
      id: playbookId,
      spaceId: goal.spaceId,
      goalId,
      templateId: template.id,
      templateVersion: template.version,
      title: template.title.slice(0, 120),
      whyItFits:
        `Planned from ${template.businessName ?? "a sourced playbook"}: ${template.title}`.slice(
          0,
          500,
        ),
      priority: 1,
      status: "planned",
    });

    const taskIdsForPlan: PlanTaskIds = {
      spaceId: goal.spaceId,
      playbookId,
      taskIds,
      runId,
    };
    await tx.insert(tasks).values(planTaskRows(plan, taskIdsForPlan));

    const dependencyRows = planDependencyRows(plan, taskIdsForPlan);
    if (dependencyRows.length > 0) {
      await tx.insert(dependencies).values(dependencyRows);
    }

    await tx.insert(approvals).values({
      id: approvalId,
      spaceId: goal.spaceId,
      subject: { type: "task", id: firstTaskId },
      kind: BUDGET_KIND,
      what,
      why: action.because,
      costCredits: totalCredits,
      actionDigest: actionDigest(goal.spaceId, action),
      ifDeclined: NOTHING_SPENDS_IF_DECLINED,
      expiresAt: approvalExpiresAt,
      status: "waiting_for_you",
      requestedByRunId: runId,
    });

    const [runRow] = await tx
      .insert(agentRuns)
      .values({
        id: runId,
        spaceId: goal.spaceId,
        agentId: PLANNER_AGENT_ID,
        kind: "plan",
        subject: { type: "goal", id: goalId },
        modelVersion: result.model,
        promptVersion: PLANNER_PROMPT_VERSION,
        summary: `Planned ${taskCount} tasks for "${goal.title}"`.slice(0, 500),
        steps: result.steps,
        usedCredits: result.usedCredits,
        nextPlan: plan.nextPlan,
        gapAtStart: gapOf(goal),
        status: "waiting",
        waitingFor: { type: "approval", id: approvalId },
        startedAt: new Date(result.startedAt),
      })
      .returning();

    await tx.insert(events).values({
      id: newId("evt"),
      type: "approval.requested",
      occurredAt: now,
      spaceId: goal.spaceId,
      subject: { type: "approval", id: approvalId },
      status: "waiting_for_you",
      agentRunId: runId,
    });
    if (!runRow) {
      throw new PlanError(
        500,
        "internal_error",
        "Something went wrong",
        "Could not save the run.",
      );
    }
    return runRow;
  });

  return toAgentRun(run);
}

function approvalError(error: ApprovalError): PlanError {
  const status = error.code === "approval_mismatch" ? 409 : 409;
  const code =
    error.code === "approval_mismatch" ? "approval_changed" : error.code;
  const title =
    code === "approval_used"
      ? "Approval already used"
      : code === "approval_expired"
        ? "Approval expired"
        : code === "approval_changed"
          ? "Approval changed"
          : "Approval required";
  return new PlanError(status, code, title, error.message);
}

export interface DecideApprovalInput {
  approvalId: string;
  decision: "approve" | "decline";
  now?: Date;
}

export async function decideApproval(
  db: Db,
  input: DecideApprovalInput,
): Promise<Schema<"Approval">> {
  const now = input.now ?? new Date();
  const [row] = await db
    .select()
    .from(approvals)
    .where(eq(approvals.id, input.approvalId))
    .limit(1);
  if (!row) {
    throw new PlanError(
      404,
      "not_found",
      "Approval not found",
      "No approval with that id.",
    );
  }
  if (row.status === "consumed") {
    throw new PlanError(
      409,
      "approval_used",
      "Approval already used",
      `${row.id} was already consumed and cannot be decided again.`,
    );
  }
  if (row.status === "expired") {
    throw new PlanError(
      409,
      "approval_expired",
      "Approval expired",
      `${row.id} expired.`,
    );
  }
  if (row.status !== "waiting_for_you") {
    throw new PlanError(
      409,
      "already_decided",
      "Approval already decided",
      `${row.id} is ${row.status}.`,
    );
  }
  const action = approvalAction(row);

  if (input.decision === "decline") {
    const updated = await db.transaction(async (tx) => {
      const [next] = await tx
        .update(approvals)
        .set({
          status: "declined",
          decidedAt: now,
          decidedBy: { type: "user", id: "usr_owner" },
          updatedAt: now,
          etag: String(Number(row.etag) + 1),
        })
        .where(
          and(
            eq(approvals.id, row.id),
            eq(approvals.status, "waiting_for_you"),
          ),
        )
        .returning();
      if (!next) {
        throw new PlanError(
          409,
          "already_decided",
          "Approval already decided",
          `${row.id} changed.`,
        );
      }
      await tx.insert(events).values({
        id: newId("evt"),
        type: "approval.declined",
        occurredAt: now,
        spaceId: row.spaceId,
        subject: { type: "approval", id: row.id },
        status: "declined",
        agentRunId: row.requestedByRunId,
      });
      return next;
    });
    return toApproval(updated);
  }

  if (actionDigest(row.spaceId, action) !== row.actionDigest) {
    await db
      .update(approvals)
      .set({
        status: "voided",
        updatedAt: now,
        etag: String(Number(row.etag) + 1),
      })
      .where(eq(approvals.id, row.id));
    throw new PlanError(
      409,
      "approval_changed",
      "Approval changed",
      `${row.id} was for a different action; it is voided.`,
    );
  }

  const consumedByRunId = row.requestedByRunId ?? newId(ID_PREFIX.run);
  const updated = await db.transaction(async (tx) => {
    const [consumed] = await tx
      .update(approvals)
      .set({
        status: "consumed",
        decidedAt: now,
        decidedBy: { type: "user", id: "usr_owner" },
        consumedAt: now,
        consumedByRunId,
        updatedAt: now,
        etag: String(Number(row.etag) + 1),
      })
      .where(
        and(eq(approvals.id, row.id), eq(approvals.status, "waiting_for_you")),
      )
      .returning();
    if (!consumed) {
      throw new PlanError(
        409,
        "approval_used",
        "Approval already used",
        `${row.id} was already consumed.`,
      );
    }

    // Shared harness gate: the exact action must have a consumed Approval,
    // claimed once for this execution. A replay is refused with approval_used.
    const store = new ApprovalStore();
    store.restore(toApproval(consumed));
    try {
      assertConsumedApproval(
        { approvals: store, spaceId: row.spaceId, runId: consumedByRunId },
        action,
        consumed.id,
      );
    } catch (error) {
      if (error instanceof ApprovalError) throw approvalError(error);
      throw error;
    }

    const [anchor] = await tx
      .select({ playbookId: tasks.playbookId })
      .from(tasks)
      .where(eq(tasks.id, action.taskId))
      .limit(1);
    const queued = anchor
      ? await tx
          .update(tasks)
          .set({
            status: "queued",
            updatedAt: now,
            etag: sql`${tasks.etag}::int + 1`,
          })
          .where(
            and(
              eq(tasks.playbookId, anchor.playbookId),
              eq(tasks.status, "planned"),
            ),
          )
          .returning({ id: tasks.id })
      : [];
    if (anchor) {
      const [playbook] = await tx
        .update(playbooks)
        .set({
          status: "running",
          updatedAt: now,
          etag: sql`${playbooks.etag}::int + 1`,
        })
        .where(eq(playbooks.id, anchor.playbookId))
        .returning({ goalId: playbooks.goalId });
      if (playbook) {
        await tx
          .update(goals)
          .set({
            status: "running",
            updatedAt: now,
            etag: sql`${goals.etag}::int + 1`,
          })
          .where(eq(goals.id, playbook.goalId));
      }
    }

    if (row.requestedByRunId) {
      await tx
        .update(agentRuns)
        .set({
          status: "done",
          endedAt: now,
          waitingFor: null,
          updatedAt: now,
          etag: sql`${agentRuns.etag}::int + 1`,
        })
        .where(eq(agentRuns.id, row.requestedByRunId));
    }

    const eventRows = [
      {
        id: newId("evt"),
        type: "approval.consumed",
        occurredAt: now,
        spaceId: row.spaceId,
        subject: { type: "approval" as const, id: row.id },
        status: "consumed",
        agentRunId: consumedByRunId,
      },
      ...queued.map((task) => ({
        id: newId("evt"),
        type: "task.queued",
        occurredAt: now,
        spaceId: row.spaceId,
        subject: { type: "task" as const, id: task.id },
        status: "queued",
        agentRunId: consumedByRunId,
      })),
    ];
    await tx.insert(events).values(eventRows);
    return consumed;
  });
  return toApproval(updated);
}

export interface SteerGoalInput extends SteerInput {
  goalId: string;
  now?: Date;
}

export async function steerGoal(
  db: Db,
  input: SteerGoalInput,
): Promise<Schema<"Goal">> {
  const now = input.now ?? new Date();
  const [row] = await db
    .select()
    .from(goals)
    .where(eq(goals.id, input.goalId))
    .limit(1);
  if (!row) {
    throw new PlanError(
      404,
      "not_found",
      "Goal not found",
      "No goal with that id.",
    );
  }
  return db.transaction(async (tx) => {
    const patch: Partial<typeof goals.$inferInsert> = {
      updatedAt: now,
      etag: String(Number(row.etag) + 1),
    };
    if (input.target) {
      patch.targetUnit = input.target.unit;
      patch.targetValue = input.target.value;
    }
    const [next] = await tx
      .update(goals)
      .set(patch)
      .where(eq(goals.id, row.id))
      .returning();
    if (!next) {
      throw new PlanError(
        500,
        "internal_error",
        "Something went wrong",
        "Could not update the goal.",
      );
    }
    if (input.rule) {
      await tx.insert(knowledgeItems).values({
        id: newId("kno"),
        spaceId: row.spaceId,
        kind: "rule",
        scope: "goal",
        scopeId: row.id,
        text: input.rule,
        source: "owner",
        isPrivate: false,
        status: "saved",
        createdBy: { type: "user", id: "usr_owner" },
      });
    }
    await tx.insert(events).values({
      id: newId("evt"),
      type: "goal.steered",
      occurredAt: now,
      spaceId: row.spaceId,
      subject: { type: "goal", id: row.id },
      status: next.status,
    });
    return toGoal(next);
  });
}

export async function listTasks(
  db: Db,
  query: {
    spaceId: string;
    goalId?: string;
    playbookId?: string;
    status?: string;
  },
): Promise<Schema<"Task">[]> {
  const filters = [eq(tasks.spaceId, query.spaceId)];
  if (query.goalId) filters.push(eq(playbooks.goalId, query.goalId));
  if (query.playbookId) filters.push(eq(tasks.playbookId, query.playbookId));
  if (query.status) {
    filters.push(eq(tasks.status, query.status as Schema<"Task">["status"]));
  }
  const rows = await db
    .select({ task: tasks })
    .from(tasks)
    .innerJoin(playbooks, eq(tasks.playbookId, playbooks.id))
    .where(and(...filters))
    .orderBy(asc(tasks.dueAt), asc(tasks.createdAt));
  return rows.map((entry) => toTask(entry.task));
}

export async function listApprovals(
  db: Db,
  query: { spaceId: string; status?: string },
): Promise<Schema<"Approval">[]> {
  const filters = [eq(approvals.spaceId, query.spaceId)];
  if (query.status) {
    filters.push(
      eq(approvals.status, query.status as Schema<"Approval">["status"]),
    );
  }
  const rows = await db
    .select()
    .from(approvals)
    .where(and(...filters))
    .orderBy(asc(approvals.expiresAt));
  return rows.map(toApproval);
}

export async function listAgentRuns(
  db: Db,
  query: {
    spaceId: string;
    goalId?: string;
    kind?: string;
    status?: string;
  },
): Promise<Schema<"AgentRun">[]> {
  const filters = [eq(agentRuns.spaceId, query.spaceId)];
  if (query.goalId) {
    filters.push(
      sql`${agentRuns.subject}->>'type' = 'goal'`,
      sql`${agentRuns.subject}->>'id' = ${query.goalId}`,
    );
  }
  if (query.kind) {
    filters.push(eq(agentRuns.kind, query.kind as Schema<"AgentRun">["kind"]));
  }
  if (query.status) {
    filters.push(
      eq(agentRuns.status, query.status as Schema<"AgentRun">["status"]),
    );
  }
  const rows = await db
    .select()
    .from(agentRuns)
    .where(and(...filters))
    .orderBy(desc(agentRuns.startedAt))
    .limit(25);
  return rows.map(toAgentRun);
}

export async function getAgentRun(
  db: Db,
  agentRunId: string,
): Promise<Schema<"AgentRun">> {
  const [row] = await db
    .select()
    .from(agentRuns)
    .where(eq(agentRuns.id, agentRunId))
    .limit(1);
  if (!row) {
    throw new PlanError(
      404,
      "not_found",
      "Agent run not found",
      "No run with that id.",
    );
  }
  return toAgentRun(row);
}

export interface NewGoalContext {
  space: { id: string; name: string };
  template: Schema<"PlaybookTemplate"> | null;
  profile: string[];
}

/** Server-side context for /goals/new: current Space, chosen template, profile. */
export async function getNewGoalContext(
  db: Db,
  templateId?: string,
): Promise<NewGoalContext> {
  const [space] = await db
    .select({ id: spaces.id, name: spaces.name })
    .from(spaces)
    .orderBy(asc(spaces.createdAt))
    .limit(1);
  const currentSpace = space ?? { id: "spc_cafe", name: "Your space" };
  let template: Schema<"PlaybookTemplate"> | null = null;
  if (templateId) {
    template = await getPlaybookTemplate(db, templateId);
  }
  if (!template) {
    const [row] = await db
      .select()
      .from(playbookTemplates)
      .where(eq(playbookTemplates.status, "live"))
      .orderBy(desc(playbookTemplates.updatedAt))
      .limit(1);
    template = row ? await getPlaybookTemplate(db, row.id) : null;
  }
  const profileRows = await db
    .select({ text: knowledgeItems.text })
    .from(knowledgeItems)
    .where(
      and(
        eq(knowledgeItems.spaceId, currentSpace.id),
        eq(knowledgeItems.scope, "space"),
      ),
    )
    .limit(6);
  return {
    space: currentSpace,
    template,
    profile: profileRows.map((row) => row.text),
  };
}
