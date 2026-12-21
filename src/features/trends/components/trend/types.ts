import type { Schema } from "@/lib/api/index.ts";

/** Everything a Trend page section may need, loaded once by the page. */
export type TrendData = {
  trend: Schema<"Trend">;
  posts: Schema<"WinPost">[];
  opportunities: Schema<"Opportunity">[];
};
