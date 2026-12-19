// HTTP handlers for the provider routes: session gate, rate limiting,
// Idempotency-Key, problem+json errors and Request-Id; logic lives in service.ts.
// Every request is scoped to the current Space resolved server-side.
import { randomUUID } from "node:crypto";
import { createDb, type Db } from "../../../db/index.ts";
import { hasSessionCookie, requiresSession } from "../../../lib/api/access.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { checkRateLimit, clientKey } from "../../../lib/api/rate-limit.ts";
import { getCurrentSpace } from "../../spaces/index.ts";
import {
  acceptJob,
  declineJob,
  listProviderJobs,
  listProviders,
  listTaskMatches,
  MatchError,
  matchTask,
  offerMatch,
} from "./service.ts";

const SESSION_FLAG = "PROVIDERS_REQUIRE_SESSION";

function sessionGate(request: Request, requestId: string): Response | null {
  if (requiresSession(SESSION_FLAG) && !hasSessionCookie(request)) {
    return problemResponse(
      401,
      "not_signed_in",
      "Not signed in",
      "Sign in to match creators and accept jobs.",
      { requestId },
    );
  }
  return null;
}

function failure(error: unknown, requestId: string, area: string): Response {
  if (error instanceof MatchError) {
    console.warn(`[${area}] ${error.code}: ${error.message}`);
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
    throw new MatchError(
      404,
      "not_found",
      "Space not found",
      "No Space is set up yet.",
    );
  }
  return space.id;
}

export async function handleListProviders(request: Request): Promise<Response> {
  const requestId = randomUUID();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const items = await listProviders(createDb());
    return Response.json({ items }, { headers: { "Request-Id": requestId } });
  } catch (error) {
    return failure(error, requestId, "providers");
  }
}

export async function handleListProviderJobs(
  request: Request,
  providerId: string,
): Promise<Response> {
  const requestId = randomUUID();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const db = createDb();
    const items = await listProviderJobs(
      db,
      await currentSpaceId(request, db),
      providerId,
    );
    return Response.json({ items }, { headers: { "Request-Id": requestId } });
  } catch (error) {
    return failure(error, requestId, "providers");
  }
}

export async function handleListTaskMatches(
  request: Request,
  taskId: string,
): Promise<Response> {
  const requestId = randomUUID();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const db = createDb();
    const items = await listTaskMatches(
      db,
      await currentSpaceId(request, db),
      taskId,
    );
    return Response.json({ items }, { headers: { "Request-Id": requestId } });
  } catch (error) {
    return failure(error, requestId, "providers");
  }
}

export async function handleMatchTask(
  request: Request,
  taskId: string,
): Promise<Response> {
  const requestId = randomUUID();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const limited = rateLimit(
    request,
    `providers-match:${clientKey(request)}`,
    "Wait a moment before matching creators again.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const result = await matchTask(
      db,
      await currentSpaceId(request, db),
      taskId,
      {
        idempotencyKey: idempotency.key,
      },
    );
    return Response.json(result, {
      status: 201,
      headers: { "Request-Id": requestId },
    });
  } catch (error) {
    return failure(error, requestId, "providers");
  }
}

export async function handleOfferMatch(
  request: Request,
  matchId: string,
): Promise<Response> {
  const requestId = randomUUID();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const limited = rateLimit(
    request,
    `providers-offer:${clientKey(request)}`,
    "Wait a moment before offering another creator.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const match = await offerMatch(
      db,
      await currentSpaceId(request, db),
      matchId,
      {
        idempotencyKey: idempotency.key,
      },
    );
    return Response.json(match, {
      headers: { "Request-Id": requestId, ETag: match.etag },
    });
  } catch (error) {
    return failure(error, requestId, "providers");
  }
}

export async function handleAcceptJob(
  request: Request,
  matchId: string,
): Promise<Response> {
  const requestId = randomUUID();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const limited = rateLimit(
    request,
    `providers-accept:${clientKey(request)}`,
    "Wait a moment before accepting again.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const approval = await acceptJob(
      db,
      await currentSpaceId(request, db),
      matchId,
      {
        idempotencyKey: idempotency.key,
      },
    );
    return Response.json(approval, {
      status: 201,
      headers: {
        "Request-Id": requestId,
        ETag: approval.etag,
        Location: `/api/approvals/${approval.id}`,
      },
    });
  } catch (error) {
    return failure(error, requestId, "providers");
  }
}

export async function handleDeclineJob(
  request: Request,
  matchId: string,
): Promise<Response> {
  const requestId = randomUUID();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotency = idempotencyKey(request, requestId);
  if ("response" in idempotency) return idempotency.response;
  const limited = rateLimit(
    request,
    `providers-decline:${clientKey(request)}`,
    "Wait a moment before declining again.",
    requestId,
  );
  if (limited) return limited;
  try {
    const db = createDb();
    const match = await declineJob(
      db,
      await currentSpaceId(request, db),
      matchId,
      {
        idempotencyKey: idempotency.key,
      },
    );
    return Response.json(match, {
      headers: { "Request-Id": requestId, ETag: match.etag },
    });
  } catch (error) {
    return failure(error, requestId, "providers");
  }
}
