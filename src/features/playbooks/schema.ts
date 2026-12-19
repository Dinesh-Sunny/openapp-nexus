// Search input and contract mapping for sourced playbooks.
import { z } from "zod";
import type { Schema } from "../../lib/api/index.ts";

export const DEFAULT_QUERY = "cafe brunch growth";
export const MAX_QUERY_CHARS = 200;
export const SEARCH_LIMIT_DEFAULT = 3;
/** Contract PageSize is 1-100 default 25; `q` search is capped at 10. */
export const PAGE_SIZE_DEFAULT = 25;
export const PAGE_SIZE_MAX = 100;
export const SEARCH_LIMIT_MAX = 10;
/** Vector candidates fetched before reranking down to the requested limit. */
export const CANDIDATE_LIMIT = 12;

export const playbookSearchParams = z.object({
  q: z.string().trim().max(MAX_QUERY_CHARS).optional(),
  industry: z.string().trim().max(50).optional(),
  pageSize: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGE_SIZE_MAX)
    .default(PAGE_SIZE_DEFAULT),
});

export type PlaybookSearchParams = z.infer<typeof playbookSearchParams>;
export type PlaybookTemplate = Schema<"PlaybookTemplate">;

/** Text embedded for each template and reranked against the query. */
export function playbookText(playbook: {
  title: string;
  method: string;
  result?: string | null;
  businessName?: string | null;
  industry?: string | null;
  tags?: string[] | null;
}): string {
  return [
    playbook.title,
    playbook.method,
    playbook.result,
    playbook.businessName,
    playbook.industry,
    playbook.tags?.join(", "),
  ]
    .filter(Boolean)
    .join(". ");
}
