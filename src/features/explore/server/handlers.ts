// HTTP handlers for the Explore read routes: listTrends, getTrend,
// listWinPosts, listOpportunities, getOpportunity. Filters follow the contract
// query parameters; errors are problem+json with a Request-Id.
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { problemResponse } from "../../../lib/api/problem.ts";
import {
  difficultySchema,
  effortSchema,
  type OpportunityRecord,
  opportunityKindSchema,
  outcomeFamilySchema,
  type TrendRecord,
  workFormatSchema,
} from "../schema.ts";
import { loadLiveTrends, loadOpportunities, loadWinPosts } from "./store.ts";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function ok(body: unknown, requestId: string): Response {
  return Response.json(body, { headers: { "Request-Id": requestId } });
}

function badQuery(requestId: string, detail: string): Response {
  return problemResponse(400, "bad_request", "Bad request", detail, {
    requestId,
  });
}

function notFound(requestId: string, detail: string): Response {
  return problemResponse(404, "not_found", "Not found", detail, { requestId });
}

/** Parses one optional enum query parameter; `null` when invalid. */
function enumParam<T extends string>(
  params: URLSearchParams,
  name: string,
  schema: z.ZodType<T>,
): T | undefined | null {
  const value = params.get(name);
  if (value === null || value === "") return undefined;
  const parsed = schema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

function strParam(params: URLSearchParams, name: string): string | undefined {
  const value = params.get(name)?.trim();
  return value ? value : undefined;
}

function includesText(value: string, needle: string): boolean {
  return value.toLowerCase().includes(needle);
}

function trendMatches(trend: TrendRecord, needle: string): boolean {
  const haystack = [
    trend.title,
    trend.category,
    trend.subcategory,
    ...trend.tags,
    ...trend.patterns,
  ];
  return haystack.some((text) => includesText(text, needle));
}

export async function handleListTrends(request: Request): Promise<Response> {
  const requestId = randomUUID();
  const params = new URL(request.url).searchParams;
  const outcomeFamily = enumParam(params, "outcomeFamily", outcomeFamilySchema);
  const effort = enumParam(params, "effort", effortSchema);
  const difficulty = enumParam(params, "difficulty", difficultySchema);
  const format = enumParam(params, "format", workFormatSchema);
  if (
    outcomeFamily === null ||
    effort === null ||
    difficulty === null ||
    format === null
  ) {
    return badQuery(requestId, "Check the filter values.");
  }
  const category = strParam(params, "category");
  const subcategory = strParam(params, "subcategory");
  const tag = strParam(params, "tag");
  const audience = strParam(params, "audience");
  const q = strParam(params, "q")?.toLowerCase();

  let items = await loadLiveTrends();
  if (outcomeFamily)
    items = items.filter((t) => t.outcomeFamily === outcomeFamily);
  if (category) items = items.filter((t) => t.category === category);
  if (subcategory) items = items.filter((t) => t.subcategory === subcategory);
  if (tag) items = items.filter((t) => t.tags.includes(tag));
  if (effort) items = items.filter((t) => t.effort === effort);
  if (difficulty) items = items.filter((t) => t.difficulty === difficulty);
  if (audience) items = items.filter((t) => t.audiences.includes(audience));
  if (format) items = items.filter((t) => t.formats.includes(format));
  if (q) items = items.filter((t) => trendMatches(t, q));
  items = [...items].sort((a, b) => b.winCount - a.winCount);
  return ok({ items }, requestId);
}

export async function handleGetTrend(
  _request: Request,
  trendId: string,
): Promise<Response> {
  const requestId = randomUUID();
  const trend = (await loadLiveTrends()).find((t) => t.id === trendId);
  if (!trend) return notFound(requestId, "No Trend with that id.");
  return ok(trend, requestId);
}

export async function handleListWinPosts(request: Request): Promise<Response> {
  const requestId = randomUUID();
  const params = new URL(request.url).searchParams;
  const trendId = strParam(params, "trendId");
  let items = await loadWinPosts();
  if (trendId) items = items.filter((p) => p.trendId === trendId);
  items = [...items].sort((a, b) => b.postedAt.localeCompare(a.postedAt));
  return ok({ items }, requestId);
}

export async function handleListOpportunities(
  request: Request,
): Promise<Response> {
  const requestId = randomUUID();
  const params = new URL(request.url).searchParams;
  const kind = enumParam(params, "kind", opportunityKindSchema);
  const outcomeFamily = enumParam(params, "outcomeFamily", outcomeFamilySchema);
  const effort = enumParam(params, "effort", effortSchema);
  const difficulty = enumParam(params, "difficulty", difficultySchema);
  const format = enumParam(params, "format", workFormatSchema);
  if (
    kind === null ||
    outcomeFamily === null ||
    effort === null ||
    difficulty === null ||
    format === null
  ) {
    return badQuery(requestId, "Check the filter values.");
  }
  const trendId = strParam(params, "trendId");
  const findingId = strParam(params, "findingId");
  const deadlineBefore = strParam(params, "deadlineBefore");
  if (deadlineBefore && !DATE_RE.test(deadlineBefore)) {
    return badQuery(requestId, "deadlineBefore must be a date (YYYY-MM-DD).");
  }

  let items: OpportunityRecord[] = await loadOpportunities();
  if (trendId) items = items.filter((o) => o.trendId === trendId);
  if (kind) items = items.filter((o) => o.kind === kind);
  if (outcomeFamily)
    items = items.filter((o) => o.outcomeFamily === outcomeFamily);
  if (findingId) items = items.filter((o) => o.findingId === findingId);
  if (effort) items = items.filter((o) => o.effort === effort);
  if (difficulty) items = items.filter((o) => o.difficulty === difficulty);
  if (format) items = items.filter((o) => o.format === format);
  if (deadlineBefore) {
    items = items.filter((o) => o.deadline && o.deadline <= deadlineBefore);
  }
  // Streams (no deadline) sort after everything with one.
  items = [...items].sort((a, b) =>
    (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"),
  );
  // Paging only when asked (pageSize), so callers that want everything keep it.
  const size = Number(params.get("pageSize"));
  if (Number.isInteger(size) && size > 0) {
    const start = Math.max(0, Number(params.get("cursor")) || 0);
    const end = start + Math.min(size, 200);
    const page = items.slice(start, end);
    return ok(
      end < items.length
        ? { items: page, nextCursor: String(end) }
        : { items: page },
      requestId,
    );
  }
  return ok({ items }, requestId);
}

export async function handleGetOpportunity(
  _request: Request,
  opportunityId: string,
): Promise<Response> {
  const requestId = randomUUID();
  const opportunity = (await loadOpportunities()).find(
    (o) => o.id === opportunityId,
  );
  if (!opportunity) return notFound(requestId, "No Opportunity with that id.");
  return ok(opportunity, requestId);
}
