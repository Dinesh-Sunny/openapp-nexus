// HTTP handlers for the Space contract ops: listSpaces, createSpace, getSpace
// and selectSpace (sets the httpOnly current-Space cookie).
import { randomUUID } from "node:crypto";
import { desc, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { createDb, type Db } from "../../../db/index.ts";
import { idempotencyKeys, spaces } from "../../../db/schema/index.ts";
import { hasSessionCookie, requiresSession } from "../../../lib/api/access.ts";
import type { Schema } from "../../../lib/api/index.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { SPACE_TYPES } from "../constants.ts";
import { spaceCookieHeader } from "./current-space.ts";

const SESSION_FLAG = "SPACES_REQUIRE_SESSION";
const MAX_BODY_CHARS = 4_096;

export const createSpaceInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  type: z.enum(SPACE_TYPES),
});
export type CreateSpaceInput = z.infer<typeof createSpaceInputSchema>;

type SpaceRow = typeof spaces.$inferSelect;
type DbLike = Db | Parameters<Parameters<Db["transaction"]>[0]>[0];

export function toSpace(row: SpaceRow): Schema<"Space"> {
  const space: Schema<"Space"> = {
    id: row.id,
    name: row.name,
    type: row.type,
    status: row.status,
    agentMode: row.agentMode,
    allowPromotion: row.allowPromotion,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    etag: row.etag,
  };
  if (row.location) space.location = row.location;
  if (row.website) space.website = row.website;
  if (row.openingHours) space.openingHours = row.openingHours;
  if (row.monthlyBudget) space.monthlyBudget = row.monthlyBudget;
  return space;
}

function newSpaceId(): string {
  return `spc_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
}

/** Live Spaces, newest first; the seeded Demo Space is oldest so it lists last. */
export async function listSpaces(db: Db): Promise<Schema<"Space">[]> {
  const rows = await db
    .select()
    .from(spaces)
    .where(ne(spaces.status, "deleted"))
    .orderBy(desc(spaces.createdAt));
  return rows.map(toSpace);
}

export async function getSpace(
  db: Db,
  spaceId: string,
): Promise<Schema<"Space"> | null> {
  const [row] = await db
    .select()
    .from(spaces)
    .where(eq(spaces.id, spaceId))
    .limit(1);
  return row ? toSpace(row) : null;
}

export async function createSpace(
  db: DbLike,
  input: CreateSpaceInput,
): Promise<Schema<"Space">> {
  const [row] = await db
    .insert(spaces)
    .values({
      id: newSpaceId(),
      name: input.name,
      type: input.type,
      agentMode: "ask_first",
      allowPromotion: false,
      status: "active",
    })
    .returning();
  if (!row) throw new Error("Space insert returned no row");
  return toSpace(row);
}

function requestIdFor(): string {
  return randomUUID();
}

function sessionGate(request: Request, requestId: string): Response | null {
  if (requiresSession(SESSION_FLAG) && !hasSessionCookie(request)) {
    return problemResponse(
      401,
      "not_signed_in",
      "Not signed in",
      "Sign in to manage Spaces.",
      { requestId },
    );
  }
  return null;
}

export async function handleListSpaces(request: Request): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const items = await listSpaces(createDb());
    return Response.json({ items }, { headers: { "Request-Id": requestId } });
  } catch (error) {
    console.error("[spaces] list failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not load your Spaces right now.",
      { requestId },
    );
  }
}

export async function handleGetSpace(
  request: Request,
  spaceId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const space = await getSpace(createDb(), spaceId);
    if (!space || space.status === "deleted") {
      return problemResponse(
        404,
        "not_found",
        "Space not found",
        "No Space with that id.",
        { requestId },
      );
    }
    return Response.json(space, {
      headers: { "Request-Id": requestId, ETag: space.etag },
    });
  } catch (error) {
    console.error("[spaces] get failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not load that Space right now.",
      { requestId },
    );
  }
}

export async function handleCreateSpace(request: Request): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const idempotencyKey = request.headers.get("idempotency-key")?.trim();
  if (!idempotencyKey) {
    return problemResponse(
      400,
      "bad_request",
      "Idempotency-Key required",
      "Send an Idempotency-Key header.",
      { requestId },
    );
  }
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return problemResponse(
      415,
      "unsupported_media_type",
      "Unsupported media type",
      "Send JSON.",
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
  const parsed = createSpaceInputSchema.safeParse(json);
  if (!parsed.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      parsed.error.issues[0]?.message ?? "Check the request body.",
      { requestId },
    );
  }
  try {
    const db = createDb();
    const [stored] = await db
      .select({ response: idempotencyKeys.response })
      .from(idempotencyKeys)
      .where(eq(idempotencyKeys.key, idempotencyKey))
      .limit(1);
    if (stored) {
      const replay = stored.response as Schema<"Space">;
      return Response.json(replay, {
        status: 201,
        headers: {
          "Request-Id": requestId,
          Location: `/api/spaces/${replay.id}`,
          ETag: replay.etag,
        },
      });
    }
    const space = await db.transaction(async (tx) => {
      const created = await createSpace(tx, parsed.data);
      await tx.insert(idempotencyKeys).values({
        key: idempotencyKey,
        scopeId: created.id,
        response: created,
      });
      return created;
    });
    return Response.json(space, {
      status: 201,
      headers: {
        "Request-Id": requestId,
        Location: `/api/spaces/${space.id}`,
        ETag: space.etag,
      },
    });
  } catch (error) {
    console.error("[spaces] create failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not create that Space right now.",
      { requestId },
    );
  }
}

export async function handleSelectSpace(
  request: Request,
  spaceId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const space = await getSpace(createDb(), spaceId);
    if (!space || space.status === "deleted") {
      return problemResponse(
        404,
        "not_found",
        "Space not found",
        "No Space with that id.",
        { requestId },
      );
    }
    // TODO(S7): check the caller is a Member of this Space once auth lands.
    return new Response(null, {
      status: 204,
      headers: {
        "Request-Id": requestId,
        "Set-Cookie": spaceCookieHeader(space.id),
      },
    });
  } catch (error) {
    console.error("[spaces] select failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not switch Spaces right now.",
      { requestId },
    );
  }
}
