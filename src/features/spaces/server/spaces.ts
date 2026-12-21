// HTTP handlers for the Space contract ops: listSpaces, createSpace, getSpace
// and selectSpace (sets the httpOnly current-Space cookie).
import { randomUUID } from "node:crypto";
import { and, desc, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { createDb, type Db } from "../../../db/index.ts";
import { idempotencyKeys, spaces } from "../../../db/schema/index.ts";
import { hasSessionCookie, requiresSession } from "../../../lib/api/access.ts";
import type { Schema } from "../../../lib/api/index.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { isDemoSpace, SPACE_TYPES } from "../constants.ts";
import {
  getCurrentSpace,
  requestOwner,
  spaceCookieHeader,
} from "./current-space.ts";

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
export async function listSpaces(
  db: Db,
  ownerId?: string | null,
): Promise<Schema<"Space">[]> {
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
  return rows.map(toSpace);
}

export async function getSpace(
  db: Db,
  spaceId: string,
  ownerId?: string | null,
): Promise<Schema<"Space"> | null> {
  if (ownerId === null) return null;
  const [row] = await db
    .select()
    .from(spaces)
    .where(
      and(
        eq(spaces.id, spaceId),
        ownerId ? eq(spaces.ownerId, ownerId) : undefined,
      ),
    )
    .limit(1);
  return row ? toSpace(row) : null;
}

export async function createSpace(
  db: DbLike,
  input: CreateSpaceInput,
  ownerId?: string | null,
): Promise<Schema<"Space">> {
  const [row] = await db
    .insert(spaces)
    .values({
      id: newSpaceId(),
      name: input.name,
      type: input.type,
      ownerId: ownerId ?? null,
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
    const items = await listSpaces(createDb(), await requestOwner(request));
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
    const space = await getSpace(
      createDb(),
      spaceId,
      await requestOwner(request),
    );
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
    const owner = await requestOwner(request);
    const space = await db.transaction(async (tx) => {
      const created = await createSpace(tx, parsed.data, owner);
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
    const space = await getSpace(
      createDb(),
      spaceId,
      await requestOwner(request),
    );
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

export const updateSpaceInputSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    type: z.enum(SPACE_TYPES).optional(),
    location: z.string().trim().min(1).max(200).nullable().optional(),
    website: z.url().nullable().optional(),
    agentMode: z.enum(["ask_first", "run_free_tasks"]).optional(),
    allowPromotion: z.boolean().optional(),
  })
  .strict()
  .refine((patch) => Object.keys(patch).length > 0, {
    message: "Send at least one field to change.",
  });
export type UpdateSpaceInput = z.infer<typeof updateSpaceInputSchema>;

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
      "The Space changed since you loaded it. Reload and try again.",
      { requestId },
    );
  }
  return null;
}

export async function updateSpace(
  db: Db,
  spaceId: string,
  patch: UpdateSpaceInput,
): Promise<Schema<"Space"> | null> {
  const values: Partial<typeof spaces.$inferInsert> = {
    updatedAt: new Date(),
    etag: sql`${spaces.etag}::int + 1` as unknown as string,
  };
  if (patch.name !== undefined) values.name = patch.name;
  if (patch.type !== undefined) values.type = patch.type;
  if (patch.location !== undefined) values.location = patch.location;
  if (patch.website !== undefined) values.website = patch.website;
  if (patch.agentMode !== undefined) values.agentMode = patch.agentMode;
  if (patch.allowPromotion !== undefined) {
    values.allowPromotion = patch.allowPromotion;
  }
  const [row] = await db
    .update(spaces)
    .set(values)
    .where(and(eq(spaces.id, spaceId), ne(spaces.status, "deleted")))
    .returning();
  return row ? toSpace(row) : null;
}

export async function archiveSpace(
  db: Db,
  spaceId: string,
): Promise<Schema<"Space"> | null> {
  const [row] = await db
    .update(spaces)
    .set({
      status: "deleted",
      updatedAt: new Date(),
      etag: sql`${spaces.etag}::int + 1` as unknown as string,
    })
    .where(and(eq(spaces.id, spaceId), ne(spaces.status, "deleted")))
    .returning();
  return row ? toSpace(row) : null;
}

export async function handleUpdateSpace(
  request: Request,
  spaceId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  const contentType = request.headers.get("content-type") ?? "";
  if (
    !contentType.includes("application/merge-patch+json") &&
    !contentType.includes("application/json")
  ) {
    return problemResponse(
      415,
      "unsupported_media_type",
      "Unsupported media type",
      "Send a JSON merge patch.",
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
  const parsed = updateSpaceInputSchema.safeParse(json);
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
    if (isDemoSpace(spaceId)) {
      return problemResponse(
        403,
        "forbidden",
        "Demo Space is read-only",
        "The Demo Space cannot be changed.",
        { requestId },
      );
    }
    // TODO(S7): verify the caller is a Member of this Space once auth lands.
    const currentSpace = await getCurrentSpace(request, db);
    if (!currentSpace || currentSpace.id !== spaceId) {
      return problemResponse(
        404,
        "not_found",
        "Space not found",
        "No Space with that id.",
        { requestId },
      );
    }
    const current = await getSpace(db, spaceId, await requestOwner(request));
    if (!current || current.status === "deleted") {
      return problemResponse(
        404,
        "not_found",
        "Space not found",
        "No Space with that id.",
        { requestId },
      );
    }
    const stale = etagGate(request, current.etag, requestId);
    if (stale) return stale;
    const space = await updateSpace(db, spaceId, parsed.data);
    if (!space) {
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
    console.error("[spaces] update failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not update that Space right now.",
      { requestId },
    );
  }
}

export async function handleArchiveSpace(
  request: Request,
  spaceId: string,
): Promise<Response> {
  const requestId = requestIdFor();
  const denied = sessionGate(request, requestId);
  if (denied) return denied;
  try {
    const db = createDb();
    if (isDemoSpace(spaceId)) {
      return problemResponse(
        403,
        "forbidden",
        "Demo Space is read-only",
        "The Demo Space cannot be changed.",
        { requestId },
      );
    }
    // TODO(S7): verify the caller is a Member of this Space once auth lands.
    const currentSpace = await getCurrentSpace(request, db);
    if (!currentSpace || currentSpace.id !== spaceId) {
      return problemResponse(
        404,
        "not_found",
        "Space not found",
        "No Space with that id.",
        { requestId },
      );
    }
    const current = await getSpace(db, spaceId, await requestOwner(request));
    if (!current || current.status === "deleted") {
      return problemResponse(
        404,
        "not_found",
        "Space not found",
        "No Space with that id.",
        { requestId },
      );
    }
    const stale = etagGate(request, current.etag, requestId);
    if (stale) return stale;
    const space = await archiveSpace(db, spaceId);
    if (!space) {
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
    console.error("[spaces] archive failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not archive that Space right now.",
      { requestId },
    );
  }
}
