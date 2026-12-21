// Loads every Trend page by page (cursor), so Explore can count facets over
// the whole set. Capped so a runaway cursor cannot loop forever.
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";

const MAX_PAGES = 20;

export async function loadAllTrends(): Promise<{
  data?: Schema<"Trend">[];
  error?: unknown;
}> {
  const all: Schema<"Trend">[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const { data, error } = await client.GET("/trends", {
      params: { query: { pageSize: 100, ...(cursor ? { cursor } : {}) } },
    });
    if (error || !data) return { error: error ?? true };
    all.push(...(data.items ?? []));
    if (!data.nextCursor) break;
    cursor = data.nextCursor;
  }
  return { data: all };
}
