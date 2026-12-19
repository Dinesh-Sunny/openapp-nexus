// POST /knowledge-items (addKnowledge): owner-added KnowledgeItem on a Space,
// saved immediately with status `saved` and Idempotency-Key replay.
import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { createDb } from "../../../db/index.ts";
import { idempotencyKeys, knowledgeItems } from "../../../db/schema/index.ts";
import { hasSessionCookie, requiresSession } from "../../../lib/api/access.ts";
import type { Schema } from "../../../lib/api/index.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import {
  KNOWLEDGE_KINDS,
  KNOWLEDGE_SCOPES,
  KNOWLEDGE_SOURCES,
} from "../constants.ts";
import { getSpace } from "./spaces.ts";

const SESSION_FLAG = "SPACES_REQUIRE_SESSION";
const MAX_BODY_CHARS = 8_192;

export const addKnowledgeInputSchema = z.object({
  spaceId: z.string().trim().min(1),
  kind: z.enum(KNOWLEDGE_KINDS),
  scope: z.enum(KNOWLEDGE_SCOPES).default("space"),
  scopeId: z.string().trim().min(1).optional(),
  text: z.string().trim().min(1).max(2000),
  source: z.enum(KNOWLEDGE_SOURCES).optional(),
  evidence: z.string().trim().max(500).optional(),
  isPrivate: z.boolean().default(false),
  isEstimated: z.boolean().optional(),
});
export type AddKnowledgeInput = z.infer<typeof addKnowledgeInputSchema>;

type KnowledgeRow = typeof knowledgeItems.$inferSelect;

export function toKnowledgeItem(row: KnowledgeRow): Schema<"KnowledgeItem"> {
  const item: Schema<"KnowledgeItem"> = {
    id: row.id,
    kind: row.kind,
    scope: row.scope,
    text: row.text,
    isPrivate: row.isPrivate,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    etag: row.etag,
  };
  if (row.spaceId) item.spaceId = row.spaceId;
  if (row.scopeId) item.scopeId = row.scopeId;
  if (row.source) item.source = row.source;
  if (row.evidence) item.evidence = row.evidence;
  if (row.isEstimated !== null) item.isEstimated = row.isEstimated;
  return item;
}

function newKnowledgeId(): string {
  return `kno_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
}

export async function handleAddKnowledge(request: Request): Promise<Response> {
  const requestId = randomUUID();
  if (requiresSession(SESSION_FLAG) && !hasSessionCookie(request)) {
    return problemResponse(
      401,
      "not_signed_in",
      "Not signed in",
      "Sign in to add knowledge.",
      { requestId },
    );
  }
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
  const parsed = addKnowledgeInputSchema.safeParse(json);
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
      const replay = stored.response as Schema<"KnowledgeItem">;
      return Response.json(replay, {
        status: 201,
        headers: {
          "Request-Id": requestId,
          Location: `/api/knowledge-items/${replay.id}`,
          ETag: replay.etag,
        },
      });
    }
    const space = await getSpace(db, parsed.data.spaceId);
    if (!space || space.status === "deleted") {
      return problemResponse(
        404,
        "not_found",
        "Space not found",
        "No Space with that id.",
        { requestId },
      );
    }
    const input = parsed.data;
    const item = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(knowledgeItems)
        .values({
          id: newKnowledgeId(),
          spaceId: input.spaceId,
          kind: input.kind,
          scope: input.scope,
          scopeId: input.scopeId ?? input.spaceId,
          text: input.text,
          source: input.source,
          evidence: input.evidence,
          isPrivate: input.isPrivate,
          isEstimated: input.isEstimated,
          // Owner-stated answers are saved straight away (domain model: Saved).
          status: "saved",
        })
        .returning();
      if (!row) throw new Error("Knowledge item insert returned no row");
      const created = toKnowledgeItem(row);
      await tx.insert(idempotencyKeys).values({
        key: idempotencyKey,
        scopeId: input.spaceId,
        response: created,
      });
      return created;
    });
    return Response.json(item, {
      status: 201,
      headers: {
        "Request-Id": requestId,
        Location: `/api/knowledge-items/${item.id}`,
        ETag: item.etag,
      },
    });
  } catch (error) {
    console.error("[spaces] add knowledge failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not save that right now.",
      { requestId },
    );
  }
}
