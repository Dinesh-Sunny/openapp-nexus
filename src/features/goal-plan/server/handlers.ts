// HTTP handlers for the goal-plan routes: session gate, input validation,
// rate limiting, problem+json errors and Request-Id; logic lives in service.ts.
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { createDb } from "../../../db/index.ts";
import { hasSessionCookie, requiresSession } from "../../../lib/api/access.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { checkRateLimit, clientKey } from "../../../lib/api/rate-limit.ts";
import { getPlaybookTemplate } from "../../playbooks/index.ts";
import {
  createGoalInputSchema,
  decideInputSchema,
  listAgentRunsQuerySchema,
  listApprovalsQuerySchema,
  listTasksQuerySchema,
  MAX_BODY_CHARS,
  planRequestSchema,
  steerInputSchema,
} from "../schema.ts";
import {
  createGoal,
  decideApproval,
  getAgentRun,
  getApprovalEtag,
  getGoal,
  listAgentRuns,
  listApprovals,
  listTasks,
  PlanError,
  planGoal,
  steerGoal,
} from "./service.ts";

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
    return problemResponse(
      error.status,
      error.code,
      error.title,
      error.message,
      {
        requestId,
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

function idempotencyGate(request: Request, requestId: string): Response | null {
  const key = request.headers.get("idempotency-key")?.trim();
  if (!key) {
    return problemResponse(
      400,
      "bad_request",
      "Idempotency-Key required",
      "Send an Idempotency-Key header.",
      { requestId },
    );
  }
  return null;
}

function page<T>(items: T[], requestId: string): Response {
  return Response.json({ items }, { headers: { "Request-Id": requestId } });
}

export async function handleCreateGoal(request: Request): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const body = await readJsonBody(request, createGoalInputSchema, requestId);
  if ("response" in body) return body.response;
  try {
    const goal = await createGoal(createDb(), body.data);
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
    const goal = await getGoal(createDb(), goalId);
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
  const idempotency = idempotencyGate(request, requestId);
  if (idempotency) return idempotency;
  const body = await readJsonBody(request, planRequestSchema, requestId);
  if ("response" in body) return body.response;
  const retryAfter = checkRateLimit(`goal-plan:${clientKey(request)}`);
  if (retryAfter !== null) {
    return problemResponse(
      429,
      "rate_limited",
      "Too many plans",
      "Wait a moment before planning another goal.",
      { requestId, headers: { "Retry-After": String(retryAfter) } },
    );
  }
  try {
    const run = await planGoal(createDb(), goalId, body.data.templateId);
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
  const idempotency = idempotencyGate(request, requestId);
  if (idempotency) return idempotency;
  const body = await readJsonBody(request, steerInputSchema, requestId);
  if ("response" in body) return body.response;
  try {
    const db = createDb();
    const current = await getGoal(db, goalId);
    const stale = etagGate(request, current.etag, requestId);
    if (stale) return stale;
    const goal = await steerGoal(db, { goalId, ...body.data });
    return Response.json(goal, {
      headers: { "Request-Id": requestId, ETag: goal.etag },
    });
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
      "spaceId is required.",
      {
        requestId,
      },
    );
  }
  try {
    return page(await listTasks(createDb(), parsed.data), requestId);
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
      "spaceId is required.",
      {
        requestId,
      },
    );
  }
  try {
    return page(await listApprovals(createDb(), parsed.data), requestId);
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
  const idempotency = idempotencyGate(request, requestId);
  if (idempotency) return idempotency;
  const body = await readJsonBody(request, decideInputSchema, requestId);
  if ("response" in body) return body.response;
  try {
    const db = createDb();
    // Check If-Match against the stored etag before deciding.
    const existing = await getApprovalEtag(db, approvalId);
    if (!existing) {
      return problemResponse(
        404,
        "not_found",
        "Approval not found",
        "No approval with that id.",
        {
          requestId,
        },
      );
    }
    const stale = etagGate(request, existing, requestId);
    if (stale) return stale;
    const approval = await decideApproval(db, {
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
  });
  if (!parsed.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      "spaceId is required.",
      {
        requestId,
      },
    );
  }
  try {
    return page(await listAgentRuns(createDb(), parsed.data), requestId);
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
    const run = await getAgentRun(createDb(), agentRunId);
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
        {
          requestId,
        },
      );
    }
    return Response.json(template, {
      headers: { "Request-Id": requestId, ETag: template.etag },
    });
  } catch (error) {
    return failure(error, requestId, "goal-plan");
  }
}
