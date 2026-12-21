// HTTP handlers for the goal-plan routes: session gate, input validation,
// rate limiting, problem+json errors and Request-Id; logic lives in service.ts.
// Every request is scoped to the current Space resolved server-side.

import { randomUUID } from "node:crypto";
import { count, eq } from "drizzle-orm";
import type { z } from "zod";
import { createDb, type Db } from "../../../db/index.ts";
import { user } from "../../../db/schema/auth.ts";
import { goals, spaces } from "../../../db/schema/index.ts";
import { agentRuns } from "../../../db/schema/runs.ts";
import { isAgentModel } from "../../../lib/ai/catalog.ts";
import { withMeter } from "../../../lib/ai/meter.ts";
import { hasSessionCookie, requiresSession } from "../../../lib/api/access.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { checkRateLimit, clientKey } from "../../../lib/api/rate-limit.ts";
import { chargeCredits, checkCredits } from "../../../lib/charge.ts";
import { getPlaybookTemplate } from "../../playbooks/index.ts";
import { getCurrentSpace, requestOwner } from "../../spaces/index.ts";
import {
  createCriterionSchema,
  createGoalInputSchema,
  decideInputSchema,
  draftCriteriaRequestSchema,
  listAgentRunsQuerySchema,
  listApprovalsQuerySchema,
  listGoalsQuerySchema,
  listTasksQuerySchema,
  MAX_BODY_CHARS,
  patchCriterionSchema,
  planRequestSchema,
  steerInputSchema,
} from "../schema.ts";
import {
  checkCriterion,
  confirmCriteria,
  createCriterion,
  deleteCriterion,
  draftCriteria,
  getCriterionEtag,
  listCriteria,
  updateCriterion,
} from "./criteria.ts";
import {
  createGoal,
  decideApproval,
  getAgentRun,
  getApprovalEtag,
  getGoal,
  listAgentRuns,
  listApprovals,
  listGoals,
  listTasks,
  PlanError,
  planGoal,
  retryAgentRun,
  steerGoal,
  stopAgentRun,
} from "./service.ts";
import {
  completeTask,
  listTaskOutputs,
  runTask,
  toOutput,
} from "./task-run.ts";

const SESSION_FLAG = "GOAL_PLAN_REQUIRE_SESSION";

function requestIdFor(): string {
  return randomUUID();
}

function sessionGate(request: Request, requestId: string): Response | null {
  if (requiresSession(SESSION_FLAG) && !hasSessionCookie(request)) {
    return problemResponse(
      401,
      "not_signed_in",
      "Not signed in",
      "Sign in to plan goals.",
      { requestId },
    );
  }
  return null;
}

function failure(error: unknown, requestId: string, area: string): Response {
  if (error instanceof PlanError) {
    console.warn(`[${area}] ${error.code}: ${error.message}`);
    return problemResponse(
      error.status,
      error.code,
      error.title,
      error.message,
      {
        requestId,
        ...(error.instance ? { instance: error.instance } : {}),
      },
    );
  }
  console.error(`[${area}] failed:`, error);
  return problemResponse(
    500,
    "internal_error",
    "Something went wrong",
    "We could not complete that request right now.",
    { requestId },
  );
}

function rateLimit(
  _request: Request,
  key: string,
  message: string,
  requestId: string,
): Response | null {
  const retryAfter = checkRateLimit(key);
  if (retryAfter === null) return null;
  return problemResponse(429, "rate_limited", "Too many requests", message, {
    requestId,
    headers: { "Retry-After": String(retryAfter) },
  });
}

async function readJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>,
  requestId: string,
): Promise<{ data: T } | { response: Response }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return {
      response: problemResponse(
        415,
        "unsupported_media_type",
        "Unsupported media type",
        "Send JSON.",
        { requestId },
      ),
    };
  }
  const text = await request.text();
  if (text.length > MAX_BODY_CHARS) {
    return {
      response: problemResponse(
        400,
        "bad_request",
        "Request too large",
        "The request body is too large.",
        { requestId },
      ),
    };
  }
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return {
      response: problemResponse(
        400,
        "bad_request",
        "Invalid JSON",
        "The request body must be valid JSON.",
        { requestId },
      ),
    };
  }
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    return {
      response: problemResponse(
        400,
        "bad_request",
        "Invalid request",
        parsed.error.issues[0]?.message ?? "Check the request body.",
        { requestId },
      ),
    };
  }
  return { data: parsed.data };
}

function normalizeEtag(value: string | null): string | null {
  if (!value) return null;
  return value.trim().replace(/^W\//, "").replace(/^"|"$/g, "");
}

function etagGate(
  request: Request,
  currentEtag: string,
  requestId: string,
): Response | null {
  const ifMatch = normalizeEtag(request.headers.get("if-match"));
  if (!ifMatch) {
    return problemResponse(
      428,
      "precondition_required",
      "If-Match required",
      "Send the current ETag in the If-Match header.",
      { requestId },
    );
  }
  if (ifMatch !== currentEtag) {
    return problemResponse(
      412,
      "etag_mismatch",
      "Precondition failed",
      "The resource changed since you loaded it. Reload and try again.",
      { requestId },
    );
  }
  return null;
}

function idempotencyKey(
  request: Request,
  requestId: string,
): { key: string } | { response: Response } {
  const key = request.headers.get("idempotency-key")?.trim();
  if (!key) {
    return {
      response: problemResponse(
        400,
        "bad_request",
        "Idempotency-Key required",
        "Send an Idempotency-Key header.",
        { requestId },
      ),
    };
  }
  return { key };
}

async function currentSpaceId(request: Request, db: Db): Promise<string> {
  const space = await getCurrentSpace(request, db);
  if (!space) {
    throw new PlanError(
      404,
      "not_found",
      "Space not found",
      "No Space is set up yet.",
    );
  }
  return space.id;
}

function page<T>(items: T[], requestId: string): Response {
  return Response.json({ items }, { headers: { "Request-Id": requestId } });
}

/** Goals a free account can create (decided 21 Dec 2026); paid plans: no cap. */
export const FREE_GOAL_LIMIT = 10;

async function freeGoalLimit(
  request: Request,
  db: Db,
  requestId: string,
): Promise<Response | null> {
  const owner = await requestOwner(request);
  if (!owner) return null;
  const [person] = await db
    .select({ plan: user.plan })
    .from(user)
    .where(eq(user.id, owner))
    .limit(1);
  if (person && person.plan !== "free") return null;
  const [row] = await db
    .select({ n: count() })
    .from(goals)
    .innerJoin(spaces, eq(goals.spaceId, spaces.id))
    .where(eq(spaces.ownerId, owner));
  if ((row?.n ?? 0) < FREE_GOAL_LIMIT) return null;
  return problemResponse(
    402,
    "goal_limit",
    "Free Goal limit reached",
    `The free plan includes ${FREE_GOAL_LIMIT} Goals. Upgrade to Grow for more.`,
    { requestId },
  );
}

export async function handleCreateGoal(request: Request): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const body = await readJsonBody(request, createGoalInputSchema, requestId);
  if ("response" in body) return body.response;
  try {
    const db = createDb();
    const spaceId = await currentSpaceId(request, db);
    const limited = await freeGoalLimit(request, db, requestId);
    if (limited) return limited;
    const goal = await createGoal(db, spaceId, body.data);
    return Response.json(goal, {
      status: 201,
      headers: {
        "Request-Id": requestId,
        Location: `/api/goals/${goal.id}`,
        ETag: goal.etag,
      },
    });
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleGetGoal(
  request: Request,
  goalId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const db = createDb();
    const goal = await getGoal(db, await currentSpaceId(request, db), goalId);
    return Response.json(goal, {
      headers: { "Request-Id": requestId, ETag: goal.etag },
    });
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handlePlanGoal(
  request: Request,
  goalId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const body = await readJsonBody(request, planRequestSchema, requestId);
  if ("response" in body) return body.response;
  const limited = rateLimit(
    request,
    `goal-plan:${clientKey(request)}`,
    "Wait a moment before planning another goal.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const payer = await checkCredits(db, request, "plan_goal", requestId);
    if (payer instanceof Response) return payer;
    const spaceId = await currentSpaceId(request, db);
    const { result: run, meter } = await withMeter(() =>
      planGoal(db, spaceId, goalId, body.data.templateId, {
        idempotencyKey: idempotency.key,
      }),
    );
    await chargeCredits(db, payer, meter, "Planned a Goal", `plan:${run.id}`);
    return Response.json(run, {
      status: 201,
      headers: {
        "Request-Id": requestId,
        Location: `/api/agent-runs/${run.id}`,
      },
    });
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleSteerGoal(
  request: Request,
  goalId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const body = await readJsonBody(request, steerInputSchema, requestId);
  if ("response" in body) return body.response;
  const limited = rateLimit(
    request,
    `goal-steer:${clientKey(request)}`,
    "Wait a moment before steering this goal again.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const spaceId = await currentSpaceId(request, db);
    const current = await getGoal(db, spaceId, goalId);
    const stale = etagGate(request, current.etag, requestId);
    if (stale) return stale;
    const goal = await steerGoal(db, spaceId, { goalId, ...body.data });
    return Response.json(goal, {
      headers: { "Request-Id": requestId, ETag: goal.etag },
    });
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleListGoals(request: Request): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const url = new URL(request.url);
  const parsed = listGoalsQuerySchema.safeParse({
    spaceId: url.searchParams.get("spaceId") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    isInFocus: url.searchParams.get("isInFocus") ?? undefined,
  });
  if (!parsed.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      parsed.error.issues[0]?.message ?? "Check the query parameters.",
      { requestId },
    );
  }
  try {
    const db = createDb();
    const spaceId = await currentSpaceId(request, db);
    if (spaceId !== parsed.data.spaceId) {
      return problemResponse(
        403,
        "forbidden",
        "Not your Space",
        "You can only list goals in your current Space.",
        { requestId },
      );
    }
    return page(await listGoals(db, { ...parsed.data, spaceId }), requestId);
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleListTasks(request: Request): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const url = new URL(request.url);
  const parsed = listTasksQuerySchema.safeParse({
    spaceId: url.searchParams.get("spaceId") ?? undefined,
    goalId: url.searchParams.get("goalId") ?? undefined,
    playbookId: url.searchParams.get("playbookId") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
  });
  if (!parsed.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      parsed.error.issues[0]?.message ?? "Check the query parameters.",
      { requestId },
    );
  }
  try {
    const db = createDb();
    const spaceId = await currentSpaceId(request, db);
    return page(await listTasks(db, { ...parsed.data, spaceId }), requestId);
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleListApprovals(request: Request): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const url = new URL(request.url);
  const parsed = listApprovalsQuerySchema.safeParse({
    spaceId: url.searchParams.get("spaceId") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
  });
  if (!parsed.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      parsed.error.issues[0]?.message ?? "Check the query parameters.",
      { requestId },
    );
  }
  try {
    const db = createDb();
    const spaceId = await currentSpaceId(request, db);
    return page(
      await listApprovals(db, { ...parsed.data, spaceId }),
      requestId,
    );
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleDecideApproval(
  request: Request,
  approvalId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const body = await readJsonBody(request, decideInputSchema, requestId);
  if ("response" in body) return body.response;
  const limited = rateLimit(
    request,
    `goal-decide:${clientKey(request)}`,
    "Wait a moment before deciding again.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const spaceId = await currentSpaceId(request, db);
    // Check If-Match against the stored etag before deciding.
    const existing = await getApprovalEtag(db, spaceId, approvalId);
    if (!existing) {
      return problemResponse(
        404,
        "not_found",
        "Approval not found",
        "No approval with that id.",
        { requestId },
      );
    }
    const stale = etagGate(request, existing, requestId);
    if (stale) return stale;
    const approval = await decideApproval(db, spaceId, {
      approvalId,
      decision: body.data.decision,
    });
    return Response.json(approval, {
      headers: { "Request-Id": requestId, ETag: approval.etag },
    });
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleListAgentRuns(request: Request): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const url = new URL(request.url);
  const parsed = listAgentRunsQuerySchema.safeParse({
    spaceId: url.searchParams.get("spaceId") ?? undefined,
    goalId: url.searchParams.get("goalId") ?? undefined,
    kind: url.searchParams.get("kind") ?? undefined,
    status: url.searchParams.get("status") ?? undefined,
    parentRunId: url.searchParams.get("parentRunId") ?? undefined,
  });
  if (!parsed.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      parsed.error.issues[0]?.message ?? "Check the query parameters.",
      { requestId },
    );
  }
  try {
    const db = createDb();
    const spaceId = await currentSpaceId(request, db);
    return page(
      await listAgentRuns(db, { ...parsed.data, spaceId }),
      requestId,
    );
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleGetAgentRun(
  request: Request,
  agentRunId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const db = createDb();
    const run = await getAgentRun(
      db,
      await currentSpaceId(request, db),
      agentRunId,
    );
    return Response.json(run, {
      headers: { "Request-Id": requestId, ETag: run.etag },
    });
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleGetTemplate(
  request: Request,
  templateId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const template = await getPlaybookTemplate(createDb(), templateId);
    if (!template) {
      return problemResponse(
        404,
        "not_found",
        "Playbook not found",
        "No playbook template with that id.",
        { requestId },
      );
    }
    return Response.json(template, {
      headers: { "Request-Id": requestId, ETag: template.etag },
    });
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleStopAgentRun(
  request: Request,
  agentRunId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const db = createDb();
    const run = await stopAgentRun(
      db,
      await currentSpaceId(request, db),
      agentRunId,
    );
    return Response.json(run, {
      status: 202,
      headers: {
        "Request-Id": requestId,
        Location: `/api/agent-runs/${run.id}`,
      },
    });
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

export async function handleRetryAgentRun(
  request: Request,
  agentRunId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const limited = rateLimit(
    request,
    `goal-plan:${clientKey(request)}`,
    "Wait a moment before retrying.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const run = await retryAgentRun(
      db,
      await currentSpaceId(request, db),
      agentRunId,
      { idempotencyKey: idempotency.key },
    );
    return Response.json(run, {
      headers: { "Request-Id": requestId, ETag: run.etag },
    });
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}

// ---------- criteria ----------

export async function handleListCriteria(
  request: Request,
  goalId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const db = createDb();
    const items = await listCriteria(
      db,
      await currentSpaceId(request, db),
      goalId,
    );
    return page(items, requestId);
  } catch (error) {
    return failure(error, requestId, "criteria");
  }
}

export async function handleCreateCriterion(
  request: Request,
  goalId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const body = await readJsonBody(request, createCriterionSchema, requestId);
  if ("response" in body) return body.response;
  try {
    const db = createDb();
    const item = await createCriterion(
      db,
      await currentSpaceId(request, db),
      goalId,
      body.data,
    );
    return Response.json(item, {
      status: 201,
      headers: {
        "Request-Id": requestId,
        Location: `/api/criteria/${item.id}`,
        ETag: item.etag,
      },
    });
  } catch (error) {
    return failure(error, requestId, "criteria");
  }
}

export async function handleDraftCriteria(
  request: Request,
  goalId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const hasBody = (request.headers.get("content-type") ?? "").includes("json");
  const body = hasBody
    ? await readJsonBody(request, draftCriteriaRequestSchema, requestId)
    : { data: {} };
  if ("response" in body) return body.response;
  const limited = rateLimit(
    request,
    `criteria:${clientKey(request)}`,
    "Wait a moment before drafting again.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const items = await draftCriteria(
      db,
      await currentSpaceId(request, db),
      goalId,
      body.data.facts ?? [],
    );
    return Response.json(
      { items },
      { status: 201, headers: { "Request-Id": requestId } },
    );
  } catch (error) {
    return failure(error, requestId, "criteria");
  }
}

export async function handleConfirmCriteria(
  request: Request,
  goalId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  try {
    const db = createDb();
    const items = await confirmCriteria(
      db,
      await currentSpaceId(request, db),
      goalId,
    );
    return page(items, requestId);
  } catch (error) {
    return failure(error, requestId, "criteria");
  }
}

export async function handleUpdateCriterion(
  request: Request,
  criterionId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const body = await readJsonBody(request, patchCriterionSchema, requestId);
  if ("response" in body) return body.response;
  try {
    const db = createDb();
    const spaceId = await currentSpaceId(request, db);
    const gate = etagGate(
      request,
      await getCriterionEtag(db, spaceId, criterionId),
      requestId,
    );
    if (gate) return gate;
    const item = await updateCriterion(db, spaceId, criterionId, body.data);
    return Response.json(item, {
      headers: { "Request-Id": requestId, ETag: item.etag },
    });
  } catch (error) {
    return failure(error, requestId, "criteria");
  }
}

export async function handleDeleteCriterion(
  request: Request,
  criterionId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const db = createDb();
    await deleteCriterion(db, await currentSpaceId(request, db), criterionId);
    return new Response(null, {
      status: 204,
      headers: { "Request-Id": requestId },
    });
  } catch (error) {
    return failure(error, requestId, "criteria");
  }
}

export async function handleCheckCriterion(
  request: Request,
  criterionId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const limited = rateLimit(
    request,
    `criteria:${clientKey(request)}`,
    "Wait a moment before checking again.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const item = await checkCriterion(
      db,
      await currentSpaceId(request, db),
      criterionId,
    );
    return Response.json(item, {
      headers: { "Request-Id": requestId, ETag: item.etag },
    });
  } catch (error) {
    return failure(error, requestId, "criteria");
  }
}

// ---------- running Tasks ----------

export async function handleRunTask(
  request: Request,
  taskId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const limited = rateLimit(
    request,
    `task-run:${clientKey(request)}`,
    "Wait a moment before running another Task.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const payer = await checkCredits(db, request, "run_task", requestId);
    if (payer instanceof Response) return payer;
    let ownerNote: string | undefined;
    let agentBrief:
      | { instructions?: string; skills?: string[]; model?: string }
      | undefined;
    if ((request.headers.get("content-type") ?? "").includes("json")) {
      const raw = (await request.json().catch(() => ({}))) as {
        ownerNote?: unknown;
        agentBrief?: {
          instructions?: unknown;
          skills?: unknown;
          model?: unknown;
        };
      };
      if (typeof raw.ownerNote === "string") ownerNote = raw.ownerNote;
      if (raw.agentBrief && typeof raw.agentBrief === "object")
        agentBrief = {
          instructions:
            typeof raw.agentBrief.instructions === "string"
              ? raw.agentBrief.instructions.slice(0, 1000)
              : undefined,
          model: isAgentModel(raw.agentBrief.model)
            ? raw.agentBrief.model
            : undefined,
          skills: Array.isArray(raw.agentBrief.skills)
            ? raw.agentBrief.skills
                .filter((x): x is string => typeof x === "string")
                .slice(0, 8)
            : undefined,
        };
    }
    const spaceId = await currentSpaceId(request, db);
    const { result: ran, meter } = await withMeter(() =>
      runTask(db, spaceId, taskId, {}, ownerNote, agentBrief),
    );
    const used = await chargeCredits(
      db,
      payer,
      meter,
      "Agent ran a Task",
      `run:${ran.id}`,
    );
    // The run shows what it really used (Money page, by Task).
    if (used)
      await db
        .update(agentRuns)
        .set({ usedCredits: used })
        .where(eq(agentRuns.id, ran.id));
    const run = used ? { ...ran, usedCredits: used } : ran;
    return Response.json(run, {
      status: 202,
      headers: {
        "Request-Id": requestId,
        Location: `/api/agent-runs/${run.id}`,
      },
    });
  } catch (error) {
    return failure(error, requestId, "task-run");
  }
}

export async function handleCompleteTask(
  request: Request,
  taskId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  try {
    const db = createDb();
    const task = await completeTask(
      db,
      await currentSpaceId(request, db),
      taskId,
    );
    return Response.json(task, {
      headers: { "Request-Id": requestId, ETag: task.etag },
    });
  } catch (error) {
    return failure(error, requestId, "task-run");
  }
}

export async function handleListOutputs(request: Request): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const url = new URL(request.url);
  const taskIds = url.searchParams
    .getAll("taskId")
    .flatMap((v) => v.split(","))
    .map((v) => v.trim())
    .filter(Boolean)
    .slice(0, 50);
  try {
    const db = createDb();
    const rows = await listTaskOutputs(
      db,
      await currentSpaceId(request, db),
      taskIds,
    );
    return page(
      rows
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map(toOutput),
      requestId,
    );
  } catch (error) {
    return failure(error, requestId, "task-run");
  }
}
