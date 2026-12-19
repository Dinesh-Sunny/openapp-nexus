// GET /playbook-templates handler logic (contract operation listTemplates):
// with `q`, embed -> pgvector cosine top-K -> rerank -> top N with receipts.
import { randomUUID } from "node:crypto";
import { and, cosineDistance, desc, eq, isNotNull } from "drizzle-orm";
import { createDb, type Db } from "../../../db/index.ts";
import { playbookTemplates } from "../../../db/schema/index.ts";
import { embedTexts, rerankDocuments } from "../../../lib/ai/client.ts";
import { hasSessionCookie, requiresSession } from "../../../lib/api/access.ts";
import type { Schema } from "../../../lib/api/index.ts";
import { problemResponse } from "../../../lib/api/problem.ts";
import { checkRateLimit, clientKey } from "../../../lib/api/rate-limit.ts";
import {
  CANDIDATE_LIMIT,
  type PlaybookSearchParams,
  type PlaybookTemplate,
  playbookSearchParams,
  playbookText,
  SEARCH_LIMIT_MAX,
} from "../schema.ts";
import { orderByRerank } from "./rank.ts";

type PlaybookRow = typeof playbookTemplates.$inferSelect;
export type PlaybookSearchStep = Schema<"PlaybookSearchStep">;

export interface PlaybookSearchResult {
  items: PlaybookTemplate[];
  steps: PlaybookSearchStep[];
}

function toTemplate(row: PlaybookRow, matchScore?: number): PlaybookTemplate {
  const template: PlaybookTemplate = {
    id: row.id,
    version: row.version,
    title: row.title,
    method: row.method,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    etag: row.etag,
    ...(matchScore !== undefined ? { matchScore } : {}),
  };
  if (row.sourceStory) template.sourceStory = row.sourceStory;
  if (row.businessName) template.businessName = row.businessName;
  if (row.owner) template.owner = row.owner;
  if (row.result) template.result = row.result;
  if (row.sourceUrl) template.sourceUrl = row.sourceUrl;
  if (row.sourceQuote) template.sourceQuote = row.sourceQuote;
  if (row.tags) template.tags = row.tags;
  if (row.industry) template.industry = row.industry;
  if (row.costRange) template.costRange = row.costRange;
  if (row.daysToResult !== null) template.daysToResult = row.daysToResult;
  return template;
}

/** One template by id (any status); null when missing. */
export async function getPlaybookTemplate(
  db: Db,
  templateId: string,
): Promise<PlaybookTemplate | null> {
  const [row] = await db
    .select()
    .from(playbookTemplates)
    .where(eq(playbookTemplates.id, templateId))
    .limit(1);
  return row ? toTemplate(row) : null;
}

/** Browse live templates without a query, newest first. */
async function browsePlaybooks(
  db: Db,
  params: PlaybookSearchParams,
): Promise<PlaybookSearchResult> {
  const filters = [eq(playbookTemplates.status, "live")];
  if (params.industry) {
    filters.push(
      eq(
        playbookTemplates.industry,
        params.industry as PlaybookRow["industry"] & string,
      ),
    );
  }
  const rows = await db
    .select()
    .from(playbookTemplates)
    .where(and(...filters))
    .orderBy(desc(playbookTemplates.updatedAt))
    .limit(params.pageSize);
  return { items: rows.map((row) => toTemplate(row)), steps: [] };
}

/** Embed the query, take the nearest templates by cosine distance, then rerank. */
export async function searchPlaybooks(
  db: Db,
  params: PlaybookSearchParams,
): Promise<PlaybookSearchResult> {
  const query = params.q?.trim();
  if (!query) return browsePlaybooks(db, params);

  const embedded = await embedTexts([query]);
  const steps: PlaybookSearchStep[] = [
    {
      step: "embed",
      model: embedded.model,
      offline: embedded.offline,
    },
  ];
  const [queryVector] = embedded.vectors;
  if (!queryVector) return { items: [], steps };
  const limit = Math.min(params.pageSize, SEARCH_LIMIT_MAX);
  const distance = cosineDistance(playbookTemplates.embedding, queryVector);
  // Only compare vectors made by the same model; re-run `pnpm db:seed` after
  // the embed model or key changes so stored and query vectors match.
  const filters = [
    eq(playbookTemplates.status, "live"),
    isNotNull(playbookTemplates.embedding),
    eq(playbookTemplates.embeddingModel, embedded.model),
  ];
  if (params.industry) {
    filters.push(
      eq(
        playbookTemplates.industry,
        params.industry as PlaybookRow["industry"] & string,
      ),
    );
  }
  const rows = await db
    .select({ row: playbookTemplates })
    .from(playbookTemplates)
    .where(and(...filters))
    .orderBy(distance)
    .limit(CANDIDATE_LIMIT);
  if (rows.length === 0) {
    console.warn(
      `[playbooks] no live templates embedded with ${embedded.model}; run pnpm db:seed`,
    );
    return { items: [], steps };
  }

  const candidates = rows.map((entry) => entry.row);
  const reranked = await rerankDocuments(
    query,
    candidates.map((row) => playbookText(row)),
    limit,
  );
  steps.push({
    step: "rerank",
    model: reranked.model,
    offline: reranked.offline,
  });
  const items = orderByRerank(
    candidates,
    reranked.matches,
    params.pageSize,
  ).map(({ matchScore, ...row }) => toTemplate(row, matchScore));
  return { items, steps };
}

export async function handleListPlaybooks(request: Request): Promise<Response> {
  const requestId = randomUUID();

  if (
    requiresSession("PLAYBOOKS_REQUIRE_SESSION") &&
    !hasSessionCookie(request)
  ) {
    return problemResponse(
      401,
      "not_signed_in",
      "Not signed in",
      "Sign in to search playbooks.",
      { requestId },
    );
  }

  const url = new URL(request.url);
  if (url.searchParams.has("goalId") || url.searchParams.has("cursor")) {
    return problemResponse(
      400,
      "bad_request",
      "Unsupported filter",
      "goalId and cursor are not supported on this endpoint yet.",
      { requestId },
    );
  }
  const parsed = playbookSearchParams.safeParse({
    q: url.searchParams.get("q") ?? undefined,
    industry: url.searchParams.get("industry") ?? undefined,
    pageSize: url.searchParams.get("pageSize") ?? undefined,
  });
  if (!parsed.success) {
    return problemResponse(
      400,
      "bad_request",
      "Invalid request",
      "Check the search query and page size.",
      { requestId },
    );
  }

  if (parsed.data.q) {
    const retryAfter = checkRateLimit(`playbook-search:${clientKey(request)}`);
    if (retryAfter !== null) {
      return problemResponse(
        429,
        "rate_limited",
        "Too many searches",
        "Wait a moment before searching again.",
        { requestId, headers: { "Retry-After": String(retryAfter) } },
      );
    }
  }

  try {
    const result = await searchPlaybooks(createDb(), parsed.data);
    return Response.json(result, { headers: { "Request-Id": requestId } });
  } catch (error) {
    console.error("[playbooks] search failed:", error);
    return problemResponse(
      500,
      "internal_error",
      "Something went wrong",
      "We could not search playbooks right now.",
      { requestId },
    );
  }
}
