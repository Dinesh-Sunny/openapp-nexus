// How a win post's claim is backed, strongest first. Shown beside every claim.
import type { Schema } from "@/lib/api/index.ts";

export const CLAIM_SOURCE_LABEL = {
  official_list: "On the official winners list",
  public_dashboard: "Public dashboard",
  press_article: "Press article",
  screenshot: "Screenshot",
  self_claim: "Their own words",
} as const satisfies Record<Schema<"WinPost">["claimSource"], string>;
