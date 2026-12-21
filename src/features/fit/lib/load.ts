// Loads every Trend and Opportunity (cursor pages, capped) to check fit over
// the whole set.
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";

// 100 per page; high enough that no event is cut off (counts must be complete).
const MAX_PAGES = 100;

export type FitUniverse = {
  trends: Schema<"Trend">[];
  opportunities: Schema<"Opportunity">[];
};

export async function loadUniverse(): Promise<{
  data?: FitUniverse;
  error?: unknown;
}> {
  const trends: Schema<"Trend">[] = [];
  const opportunities: Schema<"Opportunity">[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const { data, error } = await client.GET("/trends", {
      params: { query: { pageSize: 100, ...(cursor ? { cursor } : {}) } },
    });
    if (error || !data) return { error: error ?? true };
    trends.push(...(data.items ?? []));
    if (!data.nextCursor) break;
    cursor = data.nextCursor;
  }
  let next: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const result = await client.GET("/opportunities", {
      params: { query: { pageSize: 100, ...(next ? { cursor: next } : {}) } },
    });
    if (result.error || !result.data) return { error: result.error ?? true };
    opportunities.push(...(result.data.items ?? []));
    const nextCursor: string | undefined = result.data.nextCursor;
    if (!nextCursor) break;
    next = nextCursor;
  }
  return { data: { trends, opportunities } };
}
