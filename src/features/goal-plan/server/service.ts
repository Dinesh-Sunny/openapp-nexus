// Goal-plan database logic: create goal, run the planner, persist the playbook,
// tasks, dependencies and one budget Approval, then gate spending on the
// Approval's single consumption (ApprovalStore rules + shared harness gate).
import { randomUUID } from "node:crypto";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  inArray,
  ne,
  notInArray,
  sql,
} from "drizzle-orm";
import type { Db } from "../../../db/index.ts";
import {
  agentRuns,
  approvals,
  criteria,
  dependencies,
  events,
  goals,
  idempotencyKeys,
  knowledgeItems,
  matches,
  playbooks,
  playbookTemplates,
  providers,
  spaces,
  tasks,
} from "../../../db/schema/index.ts";
import { assertConsumedApproval } from "../../../lib/agents/gated.ts";
import { modelFor } from "../../../lib/ai/models.ts";
import type { Schema } from "../../../lib/api/index.ts";
import {
  ACCEPT_KIND,
  buildAcceptAction,
} from "../../../lib/goal-loop/accept.ts";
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
  type PlannerStep,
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
  readonly instance?: string;

  constructor(
    status: number,
    code: string,
    title: string,
    detail: string,
    instance?: string,
  ) {
    super(detail);
    this.name = "PlanError";
    this.status = status;
    this.code = code;
    this.title = title;
    if (instance) this.instance = instance;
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
    ...(row.opportunityId ? { opportunityId: row.opportunityId } : {}),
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
    ...(row.criterionId ? { criterionId: row.criterionId } : {}),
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
    ...(row.matchId ? { matchId: row.matchId } : {}),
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

function approvalAction(
  row: ApprovalRow,
  items?: readonly { taskId: string; costCredits: number }[],
): ProposedAction {
  const action: ProposedAction = {
    kind: row.kind,
    taskId: row.subject.id,
    what: row.what,
    because: row.why ?? "",
    costCredits: row.costCredits ?? 0,
  };
  if (row.amount) action.amount = row.amount;
  if (items) action.items = items;
  return action;
}

export async function getApprovalEtag(
  db: Db,
  spaceId: string,
  approvalId: string,
): Promise<string | null> {
  const [row] = await db
    .select({ etag: approvals.etag })
    .from(approvals)
    .where(and(eq(approvals.id, approvalId), eq(approvals.spaceId, spaceId)))
    .limit(1);
  return row?.etag ?? null;
}

export async function getGoal(
  db: Db,
  spaceId: string,
  goalId: string,
): Promise<Schema<"Goal">> {
  const [row] = await db
    .select()
    .from(goals)
    .where(and(eq(goals.id, goalId), eq(goals.spaceId, spaceId)))
    .limit(1);
  if (!row) {
    throw new PlanError(
      404,
      "not_found",
      "Goal not found",
      "No goal with that id.",
    );
  }
  return toGoal(row);
}

async function refuseDuplicateGoal(
  db: Db,
  spaceId: string,
  input: CreateGoalInput,
): Promise<void> {
  // One live Goal per opportunity (or per title) in a Space: no duplicates.
  const [existing] = await db
    .select({ id: goals.id, title: goals.title })
    .from(goals)
    .where(
      and(
        eq(goals.spaceId, spaceId),
        notInArray(goals.status, ["archived", "done"]),
        input.opportunityId
          ? eq(goals.opportunityId, input.opportunityId)
          : sql`lower(${goals.title}) = ${input.title.trim().toLowerCase()}`,
      ),
    )
    .limit(1);
  if (existing) {
    throw new PlanError(
      409,
      "goal_exists",
      "You already have this Goal",
      `"${existing.title}" is already going for this. Open it instead of starting another.`,
      `/goals/${existing.id}`,
    );
  }
}

export async function createGoal(
  db: Db,
  spaceId: string,
  input: CreateGoalInput,
): Promise<Schema<"Goal">> {
  const [space] = await db
    .select({ id: spaces.id })
    .from(spaces)
    .where(eq(spaces.id, spaceId))
    .limit(1);
  if (!space) {
    throw new PlanError(
      404,
      "not_found",
      "Space not found",
      "No Space with that id.",
    );
  }
  await refuseDuplicateGoal(db, spaceId, input);
  let inserted: (typeof goals.$inferSelect)[];
  try {
    inserted = await db
      .insert(goals)
      .values({
        id: newId("gol"),
        spaceId,
        title: input.title,
        opportunityId: input.opportunityId ?? null,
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
  } catch (error) {
    // Two requests at once: the database's unique index stops the second.
    if (
      (error as { code?: string; cause?: { code?: string } }).code ===
        "23505" ||
      (error as { cause?: { code?: string } }).cause?.code === "23505"
    )
      await refuseDuplicateGoal(db, spaceId, input);
    throw error;
  }
  const [row] = inserted;
  if (!row) {
    throw new PlanError(
      500,
      "internal_error",
      "Something went wrong",
      "Could not save the goal.",
    );
  }
  return toGoal(row);
}

export interface PlanGoalDeps {
  runPlanner?: (input: PlannerInput) => Promise<PlannerRunResult>;
  now?: Date;
  idempotencyKey?: string;
}

function plannerInputFrom(
  goal: Schema<"Goal">,
  template: Schema<"PlaybookTemplate"> | null,
  profile: string[],
  rules: string[],
  criteriaTexts: string[] = [],
): PlannerInput {
  return {
    goal: {
      title: goal.title,
      targetUnit: goal.target.unit,
      targetValue: goal.target.value,
      dueOn: goal.dueOn,
      maxCreditsPerCheckIn: goal.maxCreditsPerCheckIn ?? 60,
    },
    playbook: template
      ? {
          title: template.title,
          method: template.method,
          result: template.result ?? null,
          businessName: template.businessName ?? null,
          sourceUrl: template.sourceUrl ?? null,
          sourceQuote: template.sourceQuote ?? null,
        }
      : null,
    criteria: criteriaTexts,
    profile,
    rules,
  };
}

export interface PlanTaskIds {
  spaceId: string;
  playbookId: string;
  taskIds: readonly string[];
  runId: string;
  /** Criterion ids in the order the planner saw them. */
  criterionIds?: readonly string[];
  /** Due dates are kept between today and the Goal's due date (YYYY-MM-DD). */
  dueRange?: { from: string; to: string };
}

/** The model sometimes dates a Task in the past or after the Goal: clamp it. */
export function clampDue(day: string, range?: { from: string; to: string }) {
  if (!range) return day;
  if (day < range.from) return range.from;
  if (day > range.to) return range.to;
  return day;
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
    criterionId:
      draft.criterion !== undefined
        ? (ids.criterionIds?.[draft.criterion] ?? null)
        : null,
    title: draft.title,
    type: "content",
    brief: draft.brief,
    channel: draft.channel,
    ...(draft.doneWhen
      ? { checklist: [{ text: `Done when ${draft.doneWhen}`, isDone: false }] }
      : {}),
    assignee:
      draft.agent === "owner"
        ? { type: "owner" as const }
        : { type: "agent" as const, agentId: draft.agent ?? "creator" },
    dueAt: new Date(`${clampDue(draft.dueOn, ids.dueRange)}T09:00:00.000Z`),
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
  await db
    .insert(agentRuns)
    .values({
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
    })
    .onConflictDoUpdate({
      target: agentRuns.id,
      set: {
        modelVersion: base.model,
        summary: summary.slice(0, 500),
        steps,
        usedCredits: base.usedCredits,
        status: "failed",
        failureClass,
        endedAt: new Date(),
        updatedAt: new Date(),
        etag: sql`${agentRuns.etag}::int + 1`,
      },
    });
  if (failureClass === "failed_closed") {
    throw new PlanError(
      422,
      "over_credit_cap",
      "Plan over credit cap",
      summary.slice(0, 300),
    );
  }
  throw new PlanError(
    500,
    "plan_failed",
    "Planning failed",
    summary.slice(0, 300),
  );
}

export async function planGoal(
  db: Db,
  spaceId: string,
  goalId: string,
  templateId: string | undefined,
  deps: PlanGoalDeps = {},
): Promise<Schema<"AgentRun">> {
  const now = deps.now ?? new Date();
  const runPlanner = deps.runPlanner ?? runPlannerAgent;
  const idempotencyKey = deps.idempotencyKey
    ? `plan:${goalId}:${deps.idempotencyKey}`
    : null;
  if (idempotencyKey) {
    const [stored] = await db
      .select({ response: idempotencyKeys.response })
      .from(idempotencyKeys)
      .where(eq(idempotencyKeys.key, idempotencyKey))
      .limit(1);
    if (stored) return stored.response as Schema<"AgentRun">;
  }

  const [goalRow] = await db
    .select()
    .from(goals)
    .where(and(eq(goals.id, goalId), eq(goals.spaceId, spaceId)))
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
        eq(agentRuns.spaceId, spaceId),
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

  const pendingBefore = await db
    .select({ id: approvals.id })
    .from(approvals)
    .innerJoin(tasks, sql`${approvals.subject}->>'id' = ${tasks.id}`)
    .innerJoin(playbooks, eq(tasks.playbookId, playbooks.id))
    .where(
      and(
        eq(approvals.spaceId, spaceId),
        eq(approvals.status, "waiting_for_you"),
        gt(approvals.expiresAt, now),
        eq(playbooks.goalId, goalId),
        eq(tasks.spaceId, spaceId),
      ),
    )
    .limit(1);
  if (pendingBefore.length > 0) {
    throw new PlanError(
      409,
      "approval_pending",
      "Budget already waiting",
      "This goal already has a budget approval waiting for you.",
    );
  }

  // A pattern is optional: without one the plan comes from the criteria alone.
  const template = templateId
    ? await getPlaybookTemplate(db, templateId)
    : null;
  if (templateId && !template) {
    throw new PlanError(
      404,
      "not_found",
      "Playbook not found",
      "No playbook template with that id.",
    );
  }
  const criterionRows = await db
    .select({ id: criteria.id, text: criteria.text })
    .from(criteria)
    .where(and(eq(criteria.goalId, goalId), eq(criteria.spaceId, spaceId)))
    .orderBy(asc(criteria.position), asc(criteria.createdAt));
  if (template && template.status !== "live") {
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
        eq(knowledgeItems.spaceId, spaceId),
        eq(knowledgeItems.scope, "space"),
      ),
    )
    .limit(12);
  const ruleRows = await db
    .select({ text: knowledgeItems.text })
    .from(knowledgeItems)
    .where(
      and(
        eq(knowledgeItems.spaceId, spaceId),
        eq(knowledgeItems.scope, "goal"),
        eq(knowledgeItems.scopeId, goalId),
        eq(knowledgeItems.kind, "rule"),
      ),
    )
    .orderBy(asc(knowledgeItems.createdAt));

  const runId = newId(ID_PREFIX.run);
  const startedAt = new Date();
  const modelForRun = modelFor("plan");
  // Persist the run before the agent starts so the board can poll real steps.
  await db.insert(agentRuns).values({
    id: runId,
    spaceId,
    agentId: PLANNER_AGENT_ID,
    kind: "plan",
    subject: { type: "goal", id: goalId },
    modelVersion: modelForRun,
    promptVersion: PLANNER_PROMPT_VERSION,
    steps: [],
    usedCredits: 0,
    status: "running",
    startedAt,
  });
  const publishSteps = (steps: PlannerStep[]) => {
    void db
      .update(agentRuns)
      .set({ steps, updatedAt: new Date() })
      .where(and(eq(agentRuns.id, runId), eq(agentRuns.spaceId, spaceId)))
      .catch((error: unknown) => {
        console.warn("[goal-plan] could not publish planner step:", error);
      });
  };
  let result: PlannerRunResult;
  try {
    result = await runPlanner(
      plannerInputFrom(
        goal,
        template,
        profileRows.map((row) => row.text),
        ruleRows.map((row) => row.text),
        criterionRows.map((row) => row.text),
      ),
      { onProgress: publishSteps },
    );
  } catch (error) {
    if (error instanceof PlannerModelError) {
      return failRun(
        db,
        {
          runId,
          spaceId,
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
        spaceId,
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
  const items = plan.tasks.map((draft, index) => ({
    taskId: taskIds[index] as string,
    costCredits: draft.costCredits,
  }));
  const what = `Budget: ${totalCredits} credits for ${taskCount} tasks`;
  const action: ProposedAction = {
    kind: BUDGET_KIND,
    taskId: firstTaskId,
    what,
    because: plan.nextPlan.slice(0, 300),
    costCredits: totalCredits,
    items,
  };
  const approvalId = newId(ID_PREFIX.approval);
  const approvalExpiresAt = new Date(now.getTime() + APPROVAL_TTL_MS);

  type PlanTxResult =
    | { kind: "created"; run: AgentRunRow }
    | { kind: "replay"; run: Schema<"AgentRun"> };
  const outcome = await db.transaction(async (tx): Promise<PlanTxResult> => {
    // Serialize concurrent plans for this goal so a retry can never double the budget.
    const [locked] = await tx
      .select({ id: goals.id })
      .from(goals)
      .where(and(eq(goals.id, goalId), eq(goals.spaceId, spaceId)))
      .for("update");
    if (!locked) {
      throw new PlanError(
        404,
        "not_found",
        "Goal not found",
        "No goal with that id.",
      );
    }
    if (idempotencyKey) {
      const [stored] = await tx
        .select({ response: idempotencyKeys.response })
        .from(idempotencyKeys)
        .where(eq(idempotencyKeys.key, idempotencyKey))
        .limit(1);
      if (stored) {
        return { kind: "replay", run: stored.response as Schema<"AgentRun"> };
      }
    }
    const pending = await tx
      .select({ id: approvals.id })
      .from(approvals)
      .innerJoin(tasks, sql`${approvals.subject}->>'id' = ${tasks.id}`)
      .innerJoin(playbooks, eq(tasks.playbookId, playbooks.id))
      .where(
        and(
          eq(approvals.spaceId, spaceId),
          eq(approvals.status, "waiting_for_you"),
          gt(approvals.expiresAt, now),
          eq(playbooks.goalId, goalId),
          eq(tasks.spaceId, spaceId),
        ),
      )
      .limit(1);
    if (pending.length > 0) {
      throw new PlanError(
        409,
        "approval_pending",
        "Budget already waiting",
        "This goal already has a budget approval waiting for you.",
      );
    }

    await tx.insert(playbooks).values({
      id: playbookId,
      spaceId,
      goalId,
      templateId: template?.id ?? null,
      templateVersion: template?.version ?? null,
      title: (template?.title ?? `To-do list: ${goal.title}`).slice(0, 120),
      whyItFits: (template
        ? `Planned from ${template.businessName ?? "a sourced playbook"}: ${template.title}`
        : "Planned from this Goal's success criteria"
      ).slice(0, 500),
      priority: 1,
      status: "planned",
    });

    const taskIdsForPlan: PlanTaskIds = {
      spaceId,
      playbookId,
      taskIds,
      runId,
      criterionIds: criterionRows.map((row) => row.id),
      dueRange: {
        from: now.toISOString().slice(0, 10),
        to: goal.dueOn,
      },
    };
    await tx.insert(tasks).values(planTaskRows(plan, taskIdsForPlan));

    const dependencyRows = planDependencyRows(plan, taskIdsForPlan);
    if (dependencyRows.length > 0) {
      await tx.insert(dependencies).values(dependencyRows);
    }

    await tx.insert(approvals).values({
      id: approvalId,
      spaceId,
      subject: { type: "task", id: firstTaskId },
      kind: BUDGET_KIND,
      what,
      why: action.because,
      costCredits: totalCredits,
      actionDigest: actionDigest(spaceId, action),
      ifDeclined: NOTHING_SPENDS_IF_DECLINED,
      expiresAt: approvalExpiresAt,
      status: "waiting_for_you",
      requestedByRunId: runId,
    });

    const [runRow] = await tx
      .update(agentRuns)
      .set({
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
        updatedAt: now,
        etag: sql`${agentRuns.etag}::int + 1`,
      })
      .where(and(eq(agentRuns.id, runId), eq(agentRuns.spaceId, spaceId)))
      .returning();

    await tx.insert(events).values({
      id: newId("evt"),
      type: "approval.requested",
      occurredAt: now,
      spaceId,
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
    if (idempotencyKey) {
      await tx.insert(idempotencyKeys).values({
        key: idempotencyKey,
        scopeId: goalId,
        response: toAgentRun(runRow),
      });
    }
    return { kind: "created", run: runRow };
  });

  return outcome.kind === "replay" ? outcome.run : toAgentRun(outcome.run);
}

export interface DecideApprovalInput {
  approvalId: string;
  decision: "approve" | "decline";
  now?: Date;
}

type DecideOutcome =
  | { kind: "done"; approval: ApprovalRow }
  | { kind: "used" }
  | { kind: "expired" }
  | { kind: "already"; status: string }
  | { kind: "mismatch" };

function decideError(
  outcome: Exclude<DecideAcceptOutcome, { kind: "done" }>,
  id: string,
): PlanError {
  switch (outcome.kind) {
    case "used":
      return new PlanError(
        409,
        "approval_used",
        "Approval already used",
        `${id} was already consumed and cannot be decided again.`,
      );
    case "expired":
      return new PlanError(
        409,
        "approval_expired",
        "Approval expired",
        `${id} expired; the safe default is to do nothing.`,
      );
    case "mismatch":
      return new PlanError(
        409,
        "approval_mismatch",
        "Approval does not match the plan",
        `${id} was for a different action; it is voided.`,
      );
    case "already":
      return new PlanError(
        409,
        "already_decided",
        "Approval already decided",
        `${id} is ${outcome.status}.`,
      );
    case "taken":
      return new PlanError(
        409,
        "task_taken",
        "Task already accepted",
        "A creator already accepted this task.",
      );
  }
}

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

async function expireApprovalRow(
  tx: Tx,
  row: ApprovalRow,
  now: Date,
): Promise<void> {
  await tx
    .update(approvals)
    .set({
      status: "expired",
      updatedAt: now,
      etag: sql`${approvals.etag}::int + 1`,
    })
    .where(
      and(
        eq(approvals.id, row.id),
        eq(approvals.spaceId, row.spaceId),
        eq(approvals.status, "waiting_for_you"),
      ),
    );
}

async function voidApprovalRow(
  tx: Tx,
  row: ApprovalRow,
  now: Date,
): Promise<void> {
  await tx
    .update(approvals)
    .set({
      status: "voided",
      updatedAt: now,
      etag: sql`${approvals.etag}::int + 1`,
    })
    .where(
      and(
        eq(approvals.id, row.id),
        eq(approvals.spaceId, row.spaceId),
        ne(approvals.status, "consumed"),
      ),
    );
}

/** Interprets a 0-row conditional update: expired, already consumed, or decided. */
async function lostConditionalUpdate(
  tx: Tx,
  row: ApprovalRow,
  now: Date,
): Promise<DecideOutcome> {
  const [current] = await tx
    .select({ status: approvals.status })
    .from(approvals)
    .where(and(eq(approvals.id, row.id), eq(approvals.spaceId, row.spaceId)));
  if (current?.status === "consumed") return { kind: "used" };
  if (current?.status === "waiting_for_you") {
    await expireApprovalRow(tx, row, now);
    return { kind: "expired" };
  }
  return { kind: "already", status: current?.status ?? "missing" };
}

interface AcceptContext {
  task: TaskRow;
  match: typeof matches.$inferSelect;
  provider: typeof providers.$inferSelect;
  spaceName: string;
  action: ProposedAction;
}

/**
 * Resolves the gated `accept` action from the task and the exact match stored
 * on the approval, so the digest (which pins matchId and providerId) can be
 * re-derived from fresh rows and checked.
 */
async function acceptContext(
  db: Db | Tx,
  spaceId: string,
  approval: ApprovalRow,
): Promise<AcceptContext | null> {
  const [task] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, approval.subject.id), eq(tasks.spaceId, spaceId)))
    .limit(1);
  if (!task) return null;
  let match: typeof matches.$inferSelect | undefined;
  if (approval.matchId) {
    const [row] = await db
      .select()
      .from(matches)
      .where(
        and(
          eq(matches.id, approval.matchId),
          eq(matches.spaceId, spaceId),
          eq(matches.taskId, task.id),
        ),
      )
      .limit(1);
    match = row;
  } else {
    const rows = await db
      .select()
      .from(matches)
      .where(and(eq(matches.taskId, task.id), eq(matches.spaceId, spaceId)));
    match = rows.find((row) => row.status === "offered");
  }
  if (!match) return null;
  const [provider] = await db
    .select()
    .from(providers)
    .where(eq(providers.id, match.providerId))
    .limit(1);
  const [space] = await db
    .select({ name: spaces.name })
    .from(spaces)
    .where(eq(spaces.id, spaceId))
    .limit(1);
  if (!provider || !space) return null;
  const action = buildAcceptAction({
    matchId: match.id,
    providerId: provider.id,
    taskId: task.id,
    taskTitle: task.title,
    providerName: provider.name,
    providerRate: provider.rate,
    costCredits: task.estimatedCredits ?? 0,
    spaceName: space.name,
  });
  return { task, match, provider, spaceName: space.name, action };
}

async function decideAcceptApproval(
  db: Db,
  spaceId: string,
  row: ApprovalRow,
  decision: "approve" | "decline",
  now: Date,
): Promise<Schema<"Approval">> {
  // Creator sign-in lands in S7; the creator side is simulated until then and
  // the deciding actor is recorded as the owner user, matching the S3 path.
  const decidingUser = { type: "user" as const, id: "usr_owner" };

  const outcome = await db.transaction(
    async (tx): Promise<DecideAcceptOutcome> => {
      // Lock order everywhere: task -> match -> approval.
      const [lockedTask] = await tx
        .select()
        .from(tasks)
        .where(and(eq(tasks.id, row.subject.id), eq(tasks.spaceId, spaceId)))
        .for("update");
      if (!lockedTask) {
        await voidApprovalRow(tx, row, now);
        return { kind: "mismatch" };
      }
      let lockedMatch: typeof matches.$inferSelect | undefined;
      if (row.matchId) {
        const [matchRow] = await tx
          .select()
          .from(matches)
          .where(
            and(
              eq(matches.id, row.matchId),
              eq(matches.spaceId, spaceId),
              eq(matches.taskId, lockedTask.id),
            ),
          )
          .for("update");
        lockedMatch = matchRow;
      } else {
        const matchRows = await tx
          .select()
          .from(matches)
          .where(
            and(
              eq(matches.taskId, lockedTask.id),
              eq(matches.spaceId, spaceId),
            ),
          )
          .for("update");
        lockedMatch = matchRows.find((match) => match.status === "offered");
      }
      const [locked] = await tx
        .select()
        .from(approvals)
        .where(and(eq(approvals.id, row.id), eq(approvals.spaceId, spaceId)))
        .for("update");
      if (!locked) {
        throw new PlanError(
          404,
          "not_found",
          "Approval not found",
          "No approval with that id.",
        );
      }
      if (locked.status === "consumed") return { kind: "used" };
      if (locked.status === "expired") return { kind: "expired" };
      if (locked.status !== "waiting_for_you") {
        return { kind: "already", status: locked.status };
      }
      if (locked.expiresAt.getTime() <= now.getTime()) {
        await expireApprovalRow(tx, locked, now);
        return { kind: "expired" };
      }
      const fresh = await acceptContext(tx, spaceId, locked);
      if (
        !fresh ||
        !lockedMatch ||
        lockedMatch.status !== "offered" ||
        actionDigest(spaceId, fresh.action) !== locked.actionDigest
      ) {
        await voidApprovalRow(tx, locked, now);
        return { kind: "mismatch" };
      }
      const providerId = fresh.provider.id;

      if (decision === "decline") {
        const [next] = await tx
          .update(approvals)
          .set({
            status: "declined",
            decidedAt: now,
            decidedBy: decidingUser,
            updatedAt: now,
            etag: String(Number(locked.etag) + 1),
          })
          .where(
            and(
              eq(approvals.id, locked.id),
              eq(approvals.spaceId, spaceId),
              eq(approvals.status, "waiting_for_you"),
            ),
          )
          .returning();
        if (!next) return { kind: "already", status: locked.status };
        await tx
          .update(matches)
          .set({
            status: "declined",
            updatedAt: now,
            etag: sql`${matches.etag}::int + 1`,
          })
          .where(
            and(eq(matches.id, fresh.match.id), eq(matches.spaceId, spaceId)),
          );
        const [nextOffer] = await tx
          .select()
          .from(matches)
          .where(
            and(
              eq(matches.taskId, fresh.task.id),
              eq(matches.spaceId, spaceId),
              eq(matches.status, "proposed"),
            ),
          )
          .orderBy(asc(matches.rank))
          .limit(1);
        if (nextOffer) {
          await tx
            .update(matches)
            .set({
              status: "offered",
              updatedAt: now,
              etag: sql`${matches.etag}::int + 1`,
            })
            .where(
              and(eq(matches.id, nextOffer.id), eq(matches.spaceId, spaceId)),
            );
        }
        await tx.insert(events).values({
          id: newId("evt"),
          type: "approval.declined",
          occurredAt: now,
          spaceId,
          subject: { type: "approval", id: locked.id },
          status: "declined",
        });
        return { kind: "done", approval: next };
      }

      if (
        lockedTask.status === "booked" ||
        lockedTask.assignee.type === "provider"
      ) {
        await voidApprovalRow(tx, locked, now);
        return { kind: "taken" };
      }
      const consumedByRunId = locked.requestedByRunId ?? newId(ID_PREFIX.run);
      const store = new ApprovalStore();
      store.restore(toApproval(locked));
      try {
        store.decide(locked.id, "approved", decidingUser.id, now);
        store.consume(locked.id, spaceId, fresh.action, consumedByRunId, now);
        assertConsumedApproval(
          { approvals: store, spaceId, runId: consumedByRunId },
          fresh.action,
          locked.id,
        );
      } catch (error) {
        if (error instanceof ApprovalError) {
          if (error.code === "approval_used") return { kind: "used" };
          if (error.code === "approval_expired") {
            await expireApprovalRow(tx, locked, now);
            return { kind: "expired" };
          }
          if (error.code === "approval_mismatch") {
            await voidApprovalRow(tx, locked, now);
            return { kind: "mismatch" };
          }
        }
        throw error;
      }
      const [consumed] = await tx
        .update(approvals)
        .set({
          status: "consumed",
          decidedAt: now,
          decidedBy: decidingUser,
          consumedAt: now,
          consumedByRunId,
          updatedAt: now,
          etag: String(Number(locked.etag) + 1),
        })
        .where(
          and(
            eq(approvals.id, locked.id),
            eq(approvals.spaceId, spaceId),
            eq(approvals.status, "waiting_for_you"),
            gt(approvals.expiresAt, now),
          ),
        )
        .returning();
      if (!consumed) return lostConditionalUpdate(tx, locked, now);

      await tx
        .update(tasks)
        .set({
          assignee: { type: "provider", providerId },
          status: "booked",
          updatedAt: now,
          etag: sql`${tasks.etag}::int + 1`,
        })
        .where(and(eq(tasks.id, fresh.task.id), eq(tasks.spaceId, spaceId)));
      await tx
        .update(matches)
        .set({
          status: "accepted",
          updatedAt: now,
          etag: sql`${matches.etag}::int + 1`,
        })
        .where(
          and(
            eq(matches.id, fresh.match.id),
            eq(matches.providerId, providerId),
            eq(matches.spaceId, spaceId),
          ),
        );
      await tx
        .update(matches)
        .set({
          status: "taken",
          updatedAt: now,
          etag: sql`${matches.etag}::int + 1`,
        })
        .where(
          and(
            eq(matches.taskId, fresh.task.id),
            eq(matches.spaceId, spaceId),
            ne(matches.id, fresh.match.id),
            ne(matches.status, "taken"),
          ),
        );
      await tx.insert(events).values([
        {
          id: newId("evt"),
          type: "approval.consumed",
          occurredAt: now,
          spaceId,
          subject: { type: "approval" as const, id: locked.id },
          status: "consumed",
        },
        {
          id: newId("evt"),
          type: "task.booked",
          occurredAt: now,
          spaceId,
          subject: { type: "task" as const, id: fresh.task.id },
          status: "booked",
        },
      ]);
      return { kind: "done", approval: consumed };
    },
  );
  if (outcome.kind !== "done") throw decideError(outcome, row.id);
  return toApproval(outcome.approval);
}

type DecideAcceptOutcome = DecideOutcome | { kind: "taken" };

export async function decideApproval(
  db: Db,
  spaceId: string,
  input: DecideApprovalInput,
): Promise<Schema<"Approval">> {
  const now = input.now ?? new Date();
  const [row] = await db
    .select()
    .from(approvals)
    .where(
      and(eq(approvals.id, input.approvalId), eq(approvals.spaceId, spaceId)),
    )
    .limit(1);
  if (!row) {
    throw new PlanError(
      404,
      "not_found",
      "Approval not found",
      "No approval with that id.",
    );
  }
  if (row.status === "consumed") throw decideError({ kind: "used" }, row.id);
  if (row.status === "expired") throw decideError({ kind: "expired" }, row.id);
  if (row.status !== "waiting_for_you") {
    throw decideError({ kind: "already", status: row.status }, row.id);
  }
  if (row.expiresAt.getTime() <= now.getTime()) {
    await db
      .update(approvals)
      .set({
        status: "expired",
        updatedAt: now,
        etag: sql`${approvals.etag}::int + 1`,
      })
      .where(
        and(
          eq(approvals.id, row.id),
          eq(approvals.spaceId, spaceId),
          eq(approvals.status, "waiting_for_you"),
        ),
      );
    throw decideError({ kind: "expired" }, row.id);
  }

  if (row.kind === ACCEPT_KIND) {
    return decideAcceptApproval(db, spaceId, row, input.decision, now);
  }

  if (input.decision === "decline") {
    const outcome = await db.transaction(async (tx): Promise<DecideOutcome> => {
      const [locked] = await tx
        .select()
        .from(approvals)
        .where(and(eq(approvals.id, row.id), eq(approvals.spaceId, spaceId)))
        .for("update");
      if (!locked) {
        throw new PlanError(
          404,
          "not_found",
          "Approval not found",
          "No approval with that id.",
        );
      }
      if (locked.status === "consumed") return { kind: "used" };
      if (locked.status === "expired") return { kind: "expired" };
      if (locked.status !== "waiting_for_you") {
        return { kind: "already", status: locked.status };
      }
      if (locked.expiresAt.getTime() <= now.getTime()) {
        await expireApprovalRow(tx, locked, now);
        return { kind: "expired" };
      }
      const [next] = await tx
        .update(approvals)
        .set({
          status: "declined",
          decidedAt: now,
          decidedBy: { type: "user", id: "usr_owner" },
          updatedAt: now,
          etag: String(Number(locked.etag) + 1),
        })
        .where(
          and(
            eq(approvals.id, locked.id),
            eq(approvals.spaceId, spaceId),
            eq(approvals.status, "waiting_for_you"),
            gt(approvals.expiresAt, now),
          ),
        )
        .returning();
      if (!next) return lostConditionalUpdate(tx, locked, now);
      if (locked.requestedByRunId) {
        await tx
          .update(agentRuns)
          .set({
            status: "stopped",
            waitingFor: null,
            endedAt: now,
            updatedAt: now,
            etag: sql`${agentRuns.etag}::int + 1`,
          })
          .where(
            and(
              eq(agentRuns.id, locked.requestedByRunId),
              eq(agentRuns.spaceId, spaceId),
            ),
          );
      }
      await tx.insert(events).values({
        id: newId("evt"),
        type: "approval.declined",
        occurredAt: now,
        spaceId,
        subject: { type: "approval", id: locked.id },
        status: "declined",
        agentRunId: locked.requestedByRunId,
      });
      return { kind: "done", approval: next };
    });
    if (outcome.kind !== "done") throw decideError(outcome, row.id);
    return toApproval(outcome.approval);
  }

  const outcome = await db.transaction(async (tx): Promise<DecideOutcome> => {
    const [locked] = await tx
      .select()
      .from(approvals)
      .where(and(eq(approvals.id, row.id), eq(approvals.spaceId, spaceId)))
      .for("update");
    if (!locked) {
      throw new PlanError(
        404,
        "not_found",
        "Approval not found",
        "No approval with that id.",
      );
    }
    if (locked.status === "consumed") return { kind: "used" };
    if (locked.status === "expired") return { kind: "expired" };
    if (locked.status !== "waiting_for_you") {
      return { kind: "already", status: locked.status };
    }
    if (locked.expiresAt.getTime() <= now.getTime()) {
      await expireApprovalRow(tx, locked, now);
      return { kind: "expired" };
    }

    // Re-sum the planned task costs from the rows inside the transaction and
    // rebuild the digest with the exact taskId:cost pairs; anything off voids.
    const [anchor] = await tx
      .select({ playbookId: tasks.playbookId })
      .from(tasks)
      .where(and(eq(tasks.id, locked.subject.id), eq(tasks.spaceId, spaceId)))
      .limit(1);
    const [playbook] = anchor
      ? await tx
          .select({ id: playbooks.id, goalId: playbooks.goalId })
          .from(playbooks)
          .where(
            and(
              eq(playbooks.id, anchor.playbookId),
              eq(playbooks.spaceId, spaceId),
            ),
          )
          .limit(1)
      : [];
    const [goal] = playbook
      ? await tx
          .select({ maxCreditsPerCheckIn: goals.maxCreditsPerCheckIn })
          .from(goals)
          .where(and(eq(goals.id, playbook.goalId), eq(goals.spaceId, spaceId)))
          .limit(1)
      : [];
    const plannedTasks = anchor
      ? await tx
          .select({ id: tasks.id, estimatedCredits: tasks.estimatedCredits })
          .from(tasks)
          .where(
            and(
              eq(tasks.playbookId, anchor.playbookId),
              eq(tasks.spaceId, spaceId),
            ),
          )
      : [];
    const items = plannedTasks.map((task) => ({
      taskId: task.id,
      costCredits: task.estimatedCredits ?? 0,
    }));
    const sum = items.reduce((total, item) => total + item.costCredits, 0);
    const action = approvalAction(locked, items);
    const cap = goal?.maxCreditsPerCheckIn ?? 60;
    if (
      !anchor ||
      !playbook ||
      !goal ||
      sum !== (locked.costCredits ?? 0) ||
      sum > cap ||
      actionDigest(spaceId, action) !== locked.actionDigest
    ) {
      await voidApprovalRow(tx, locked, now);
      return { kind: "mismatch" };
    }

    const consumedByRunId = locked.requestedByRunId ?? newId(ID_PREFIX.run);
    // Shared harness gating: the in-memory ApprovalStore runs the real decide,
    // digest and single-use consume rules; assertConsumedApproval then claims
    // the consumed Approval once for this execution.
    const store = new ApprovalStore();
    store.restore(toApproval(locked));
    try {
      store.decide(locked.id, "approved", "usr_owner", now);
      store.consume(locked.id, spaceId, action, consumedByRunId, now);
      assertConsumedApproval(
        { approvals: store, spaceId, runId: consumedByRunId },
        action,
        locked.id,
      );
    } catch (error) {
      if (error instanceof ApprovalError) {
        if (error.code === "approval_used") return { kind: "used" };
        if (error.code === "approval_expired") {
          await expireApprovalRow(tx, locked, now);
          return { kind: "expired" };
        }
        if (error.code === "approval_mismatch") {
          await voidApprovalRow(tx, locked, now);
          return { kind: "mismatch" };
        }
      }
      throw error;
    }

    const [consumed] = await tx
      .update(approvals)
      .set({
        status: "consumed",
        decidedAt: now,
        decidedBy: { type: "user", id: "usr_owner" },
        consumedAt: now,
        consumedByRunId,
        updatedAt: now,
        etag: String(Number(locked.etag) + 1),
      })
      .where(
        and(
          eq(approvals.id, locked.id),
          eq(approvals.spaceId, spaceId),
          eq(approvals.status, "waiting_for_you"),
          gt(approvals.expiresAt, now),
        ),
      )
      .returning();
    if (!consumed) return lostConditionalUpdate(tx, locked, now);

    const queued = await tx
      .update(tasks)
      .set({
        status: "queued",
        updatedAt: now,
        etag: sql`${tasks.etag}::int + 1`,
      })
      .where(
        and(
          eq(tasks.playbookId, anchor.playbookId),
          eq(tasks.spaceId, spaceId),
          eq(tasks.status, "planned"),
        ),
      )
      .returning({ id: tasks.id });
    await tx
      .update(playbooks)
      .set({
        status: "running",
        updatedAt: now,
        etag: sql`${playbooks.etag}::int + 1`,
      })
      .where(
        and(
          eq(playbooks.id, anchor.playbookId),
          eq(playbooks.spaceId, spaceId),
        ),
      );
    await tx
      .update(goals)
      .set({
        status: "running",
        updatedAt: now,
        etag: sql`${goals.etag}::int + 1`,
      })
      .where(and(eq(goals.id, playbook.goalId), eq(goals.spaceId, spaceId)));

    if (locked.requestedByRunId) {
      await tx
        .update(agentRuns)
        .set({
          status: "done",
          endedAt: now,
          waitingFor: null,
          updatedAt: now,
          etag: sql`${agentRuns.etag}::int + 1`,
        })
        .where(
          and(
            eq(agentRuns.id, locked.requestedByRunId),
            eq(agentRuns.spaceId, spaceId),
          ),
        );
    }

    const eventRows = [
      {
        id: newId("evt"),
        type: "approval.consumed",
        occurredAt: now,
        spaceId,
        subject: { type: "approval" as const, id: locked.id },
        status: "consumed",
        agentRunId: consumedByRunId,
      },
      ...queued.map((task) => ({
        id: newId("evt"),
        type: "task.queued",
        occurredAt: now,
        spaceId,
        subject: { type: "task" as const, id: task.id },
        status: "queued",
        agentRunId: consumedByRunId,
      })),
    ];
    await tx.insert(events).values(eventRows);
    return { kind: "done", approval: consumed };
  });

  if (outcome.kind !== "done") throw decideError(outcome, row.id);
  return toApproval(outcome.approval);
}

export interface SteerGoalInput extends SteerInput {
  goalId: string;
  now?: Date;
}

export async function steerGoal(
  db: Db,
  spaceId: string,
  input: SteerGoalInput,
): Promise<Schema<"Goal">> {
  const now = input.now ?? new Date();
  const [row] = await db
    .select()
    .from(goals)
    .where(and(eq(goals.id, input.goalId), eq(goals.spaceId, spaceId)))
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
      .where(and(eq(goals.id, row.id), eq(goals.spaceId, spaceId)))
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

export async function listGoals(
  db: Db,
  query: {
    spaceId: string;
    status?: Schema<"Goal">["status"][];
    isInFocus?: boolean;
  },
): Promise<Schema<"Goal">[]> {
  const filters = [eq(goals.spaceId, query.spaceId)];
  if (query.status?.length) filters.push(inArray(goals.status, query.status));
  if (query.isInFocus !== undefined) {
    filters.push(eq(goals.isInFocus, query.isInFocus));
  }
  const rows = await db
    .select()
    .from(goals)
    .where(and(...filters))
    .orderBy(desc(goals.isInFocus), asc(goals.dueOn));
  return rows.map(toGoal);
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
    parentRunId?: string;
  },
): Promise<Schema<"AgentRun">[]> {
  const filters = [eq(agentRuns.spaceId, query.spaceId)];
  if (query.goalId) {
    // A Goal's runs: plan runs on the Goal and task runs on its plan's Tasks.
    filters.push(
      sql`((${agentRuns.subject}->>'type' = 'goal' and ${agentRuns.subject}->>'id' = ${query.goalId}) or (${agentRuns.subject}->>'type' = 'task' and ${agentRuns.subject}->>'id' in (select ${tasks.id} from ${tasks} join ${playbooks} on ${tasks.playbookId} = ${playbooks.id} where ${playbooks.goalId} = ${query.goalId})))`,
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
  if (query.parentRunId) {
    filters.push(eq(agentRuns.parentRunId, query.parentRunId));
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
  spaceId: string,
  agentRunId: string,
): Promise<Schema<"AgentRun">> {
  const [row] = await db
    .select()
    .from(agentRuns)
    .where(and(eq(agentRuns.id, agentRunId), eq(agentRuns.spaceId, spaceId)))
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
  currentSpace: { id: string; name: string },
  templateId?: string,
): Promise<NewGoalContext> {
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

const LIVE_RUN: Schema<"AgentRun">["status"][] = ["running", "waiting"];

/**
 * stopRun: a stop always wins. A live run is marked stopped at once (new tool
 * calls are refused because the loop re-reads status), with stopState
 * stop_requested until any in-flight call has settled.
 */
export async function stopAgentRun(
  db: Db,
  spaceId: string,
  agentRunId: string,
  now = new Date(),
): Promise<Schema<"AgentRun">> {
  const run = await getAgentRun(db, spaceId, agentRunId);
  if (!LIVE_RUN.includes(run.status)) {
    throw new PlanError(
      409,
      "conflict",
      "Run already finished",
      `This run is ${run.status}; only running or waiting runs can be stopped.`,
    );
  }
  const [row] = await db
    .update(agentRuns)
    .set({
      status: "stopped",
      stopState: "stop_requested",
      endedAt: now,
      updatedAt: now,
      etag: sql`${agentRuns.etag}::int + 1`,
    })
    .where(and(eq(agentRuns.id, agentRunId), eq(agentRuns.spaceId, spaceId)))
    .returning();
  // Children stop with their parent, so nothing keeps working after a stop.
  await db
    .update(agentRuns)
    .set({
      status: "stopped",
      stopState: "stop_requested",
      endedAt: now,
      updatedAt: now,
      etag: sql`${agentRuns.etag}::int + 1`,
    })
    .where(
      and(
        eq(agentRuns.parentRunId, agentRunId),
        eq(agentRuns.spaceId, spaceId),
        inArray(agentRuns.status, LIVE_RUN),
      ),
    );
  if (!row) return run;
  return toAgentRun(row);
}

/**
 * retryRun: from failed or stopped. Plan runs re-plan the same Goal with the
 * Playbook template it was planned from; the new run records resumedFromRunId.
 */
export async function retryAgentRun(
  db: Db,
  spaceId: string,
  agentRunId: string,
  deps: PlanGoalDeps = {},
): Promise<Schema<"AgentRun">> {
  const run = await getAgentRun(db, spaceId, agentRunId);
  if (run.status !== "failed" && run.status !== "stopped") {
    throw new PlanError(
      409,
      "conflict",
      "Run can't be retried",
      `This run is ${run.status}; only failed or stopped runs can be retried.`,
    );
  }
  if (run.kind !== "plan" || run.subject.type !== "goal") {
    throw new PlanError(
      422,
      "unprocessable",
      "Retry isn't available for this run",
      "Only Goal plan runs can be retried for now.",
    );
  }
  const goalId = run.subject.id;
  const [playbook] = await db
    .select({ templateId: playbooks.templateId })
    .from(playbooks)
    .where(and(eq(playbooks.goalId, goalId), eq(playbooks.spaceId, spaceId)))
    .orderBy(desc(playbooks.createdAt))
    .limit(1);
  // Plans come from the Goal's criteria; reuse the last pattern if there was one.
  const next = await planGoal(
    db,
    spaceId,
    goalId,
    playbook?.templateId ?? undefined,
    deps,
  );
  const [row] = await db
    .update(agentRuns)
    .set({ resumedFromRunId: agentRunId })
    .where(eq(agentRuns.id, next.id))
    .returning();
  return row ? toAgentRun(row) : next;
}
