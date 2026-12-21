// What each Opportunity kind means on screen: how the Pick step is laid out
// and what the call to action says. One registry, keyed by the contract enum.
import type { Schema } from "@/lib/api/index.ts";

export type OpportunityKind = Schema<"Opportunity">["kind"];

type KindConfig = {
  /** Pick layout: a list to choose one, a table to choose several, or straight to set-up. */
  pick: "list" | "compare" | "setup";
  /** Call to action when a Trend has opportunities of this kind. */
  cta: (count: number) => string;
};

export const OPPORTUNITY_KINDS = {
  listing: {
    pick: "list",
    cta: (count) => `See ${count} open`,
  },
  comparison: {
    pick: "compare",
    cta: (count) => `Compare ${count} options`,
  },
  self_start: {
    pick: "setup",
    cta: () => "Start this for my Space",
  },
  recommendation: {
    pick: "setup",
    cta: () => "See the recommendation",
  },
} as const satisfies Record<OpportunityKind, KindConfig>;

/** Where a group of opportunities of one kind leads from its Trend. */
export function pickHref(
  kind: OpportunityKind,
  trendId: string,
  opportunities: readonly Schema<"Opportunity">[],
): string {
  const first = opportunities[0];
  if (OPPORTUNITY_KINDS[kind].pick === "setup" && first) {
    return `/opportunities/${first.id}`;
  }
  return `/opportunities?trendId=${encodeURIComponent(trendId)}&kind=${kind}`;
}
