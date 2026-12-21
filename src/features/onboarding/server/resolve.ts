// POST /spaces/resolve (resolveSpace): route a first message to an existing
// Space, a newly created Space, or one question. The resolver only ever sees
// the caller's real Spaces (the demo Space is excluded) and its pick is
// validated against that list before anything is created or selected.
import { randomUUID } from "node:crypto";
import { and, count, desc, eq, gte, inArray, like, ne } from "drizzle-orm";
import { z } from "zod";
import { createDb, type Db } from "../../../db/index.ts";
import { agentRuns, knowledgeItems, spaces } from "../../../db/schema/index.ts";
import { hasSessionCookie, requiresSession } from "../../../lib/api/access.ts";
import type { Schema } from "../../../lib/api/index.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { checkRateLimit, clientKey } from "../../../lib/api/rate-limit.ts";
import {
  createSpace,
  DEMO_SPACE_ID,
  getCurrentSpace,
  getSpace,
  requestOwner,
} from "../../spaces/index.ts";
import {
  ResolverModelError,
  type ResolverRunResult,
  runResolverAgent,
  type SpaceCandidate,
} from "../agent.ts";
import {
  RESOLVER_AGENT_ID,
  RESOLVER_CREATE_CAP_PER_HOUR,
  RESOLVER_PROMPT_VERSION,
  validateDecision,
} from "../schema.ts";

const SESSION_FLAG = "SPACES_REQUIRE_SESSION";
const MAX_BODY_CHARS = 8_192;
const PROFILE_SUMMARY_ITEMS = 3;
const PROFILE_SUMMARY_CHARS = 300;
const PROFILE_SUMMARY_ROWS = 60;
const CREATE_CAP_WINDOW_MS = 60 * 60 * 1000;
const CREATE_NEW_SUMMARY_PREFIX = "Routed the first message: create_new";

const resolveBody = z.object({
  message: z.string().trim().min(1).max(2_000),
});

export interface ResolveDeps {
  db?: Db;
  runResolver?: (input: {
    message: string;
    candidates: readonly SpaceCandidate[];
  }) => Promise<ResolverRunResult>;
}

function requestIdFor(): string {
  return randomUUID();
}

function newRunId(): string {
  return `run_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
}

/** Caller's real Spaces with a short profile summary from their knowledge. */
export async function loadSpaceCandidates(
  db: Db,
  ownerId?: string | null,
): Promise<SpaceCandidate[]> {
  if (ownerId === null) return [];
  const rows = await db
    .select()
    .from(spaces)
    .where(
      and(
        ne(spaces.status, "deleted"),
        ownerId ? eq(spaces.ownerId, ownerId) : undefined,
      ),
    )
    .orderBy(desc(spaces.createdAt));
  // The seeded Demo Space is never matched as an existing Space.
  // TODO(S7): candidates are every non-deleted Space until Users and Members
  // exist; scope this query to the caller's Spaces when auth lands.
  const real = rows.filter((row) => row.id !== DEMO_SPACE_ID);
  const ids = real.map((row) => row.id);
  const items =
    ids.length > 0
      ? await db
          .select({
            spaceId: knowledgeItems.spaceId,
            text: knowledgeItems.text,
          })
          .from(knowledgeItems)
          .where(
            and(
              inArray(knowledgeItems.spaceId, ids),
              eq(knowledgeItems.isPrivate, false),
              eq(knowledgeItems.status, "saved"),
            ),
          )
          .orderBy(desc(knowledgeItems.updatedAt))
          .limit(PROFILE_SUMMARY_ROWS)
      : [];
  const bySpace = new Map<string, string[]>();
  for (const item of items) {
    if (!item.spaceId) continue;
    const list = bySpace.get(item.spaceId) ?? [];
    if (list.length < PROFILE_SUMMARY_ITEMS) list.push(item.text);
    bySpace.set(item.spaceId, list);
  }
  return real.map((row) => ({
    id: row.id,
    name: row.name,
    type: row.type,
    website: row.website ?? null,
    profileSummary: (bySpace.get(row.id) ?? [])
      .join(" · ")
      .slice(0, PROFILE_SUMMARY_CHARS),
  }));
}

export async function handleResolveSpace(
  request: Request,
  deps: ResolveDeps = {},
): Promise<Response> {
  const requestId = requestIdFor();
  if (requiresSession(SESSION_FLAG) && !hasSessionCookie(request)) {
    return problemResponse(
      401,
      "not_signed_in",
      "Not signed in",
      "Sign in to start a Space.",
      { requestId },
    );
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return problemResponse(
      415,
      "unsupported_media_type",
      "Unsupported media type",
      "Send JSON with a message field.",
      { requestId },
    );
  }
  const bodyText = await request.text();
  if (bodyText.length > MAX_BODY_CHARS) {
    return problemResponse(
      400,
      "bad_request",
      "Request too large",
      "The request body is too large.",
      { requestId },
    );
  }
  let json: unknown;
  try {
    json = JSON.parse(bodyText);
  } catch {
    return problemResponse(
      400,
      "bad_request",
      "Invalid JSON",
      "The request body must be valid JSON.",
      { requestId },
    );
  }
  const parsed = resolveBody.safeParse(json);
  if (!parsed.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      "Include a message to route.",
      { requestId },
    );
  }
  const retryAfter = checkRateLimit(`resolve:${clientKey(request)}`);
  if (retryAfter !== null) {
    return problemResponse(
      429,
      "rate_limited",
      "Too many tries",
      "Wait a moment before sending another message.",
      { requestId, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  try {
    const db = deps.db ?? createDb();
    const runResolver = deps.runResolver ?? runResolverAgent;
    const callerKey = clientKey(request);
    const since = new Date(Date.now() - CREATE_CAP_WINDOW_MS);
    const [capRow] = await db
      .select({ value: count() })
      .from(agentRuns)
      .where(
        and(
          eq(agentRuns.agentId, RESOLVER_AGENT_ID),
          eq(agentRuns.callerKey, callerKey),
          like(agentRuns.summary, `${CREATE_NEW_SUMMARY_PREFIX}%`),
          gte(agentRuns.startedAt, since),
        ),
      );
    if ((capRow?.value ?? 0) >= RESOLVER_CREATE_CAP_PER_HOUR) {
      return problemResponse(
        429,
        "rate_limited",
        "Too many new Spaces",
        "Wait an hour before creating more Spaces from messages.",
        {
          requestId,
          headers: { "Retry-After": String(CREATE_CAP_WINDOW_MS / 1000) },
        },
      );
    }
    const owner = await requestOwner(request);
    const candidates = await loadSpaceCandidates(db, owner);
    const current = await getCurrentSpace(request, db);
    const result = await runResolver({
      message: parsed.data.message,
      candidates,
    });
    const decision = validateDecision(
      result.decision,
      candidates,
      parsed.data.message,
    );
    const agentRunId = newRunId();
    const summary =
      `Routed the first message: ${decision.decision}. ${decision.reason}`.slice(
        0,
        500,
      );
    const runBase = {
      id: agentRunId,
      agentId: RESOLVER_AGENT_ID,
      kind: "task" as const,
      modelVersion: result.model,
      promptVersion: RESOLVER_PROMPT_VERSION,
      summary,
      callerKey,
      steps: result.steps,
      usedCredits: result.usedCredits,
      status: "done" as const,
      startedAt: new Date(result.startedAt),
      endedAt: new Date(result.endedAt),
    };

    let space: Schema<"Space"> | null = null;
    if (decision.decision === "create_new" && decision.proposedSpace) {
      const proposed = decision.proposedSpace;
      space = await db.transaction(async (tx) => {
        const created = await createSpace(
          tx,
          { name: proposed.name, type: proposed.type },
          owner,
        );
        await tx.insert(agentRuns).values({
          ...runBase,
          spaceId: created.id,
          subject: { type: "space", id: created.id },
        });
        return created;
      });
    } else if (decision.decision === "use_existing" && decision.spaceId) {
      space = await getSpace(db, decision.spaceId, owner);
      await db.insert(agentRuns).values({
        ...runBase,
        spaceId: decision.spaceId,
        subject: { type: "space", id: decision.spaceId },
      });
    } else {
      // Ask runs attach to the current Space; with none there is no subject.
      const runSpaceId = current?.id ?? null;
      if (runSpaceId) {
        await db.insert(agentRuns).values({
          ...runBase,
          spaceId: runSpaceId,
          subject: { type: "space", id: runSpaceId },
        });
      }
    }

    const body: Schema<"SpaceResolution"> = {
      decision: decision.decision,
      reason: decision.reason,
      run: {
        id: agentRunId,
        modelVersion: result.model,
        promptVersion: RESOLVER_PROMPT_VERSION,
        durationMs: result.durationMs,
        summary,
        steps: result.steps,
      },
    };
    if (decision.spaceId) body.spaceId = decision.spaceId;
    if (space) {
      body.space = space;
      body.spaceId = space.id;
    }
    if (decision.proposedSpace) body.proposedSpace = decision.proposedSpace;
    if (decision.question) body.question = decision.question;
    if (decision.options) body.options = decision.options;
    return Response.json(body, { headers: { "Request-Id": requestId } });
  } catch (error) {
    if (error instanceof ResolverModelError) {
      console.error("[onboarding] resolve model failed:", error.reason);
      return problemResponse(
        500,
        "model_error",
        "Could not route that message",
        "The routing model did not answer. Try again.",
        { requestId },
      );
    }
    console.error("[onboarding] resolve failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not route that message right now.",
      { requestId },
    );
  }
}
