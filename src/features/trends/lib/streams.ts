// Plain-word labels for earning streams (note 134).
import type { Schema } from "@/lib/api/index.ts";
import { formatMoney } from "../../../lib/money.ts";

type Stream = Schema<"EarningStream">;

export const PAYOUT_LABEL: Record<Stream["payoutModel"], string> = {
  per_impression: "Per view of your posts",
  per_view: "Per view",
  cpm: "Per 1,000 opens",
  cpc: "Per click",
  per_bounty: "Per bounty won",
  per_order: "Per order",
  commission: "Commission per sale",
  per_subscriber: "Per subscriber",
  revenue_share: "Share of revenue",
};

export const STREAM_KIND_LABEL: Record<Stream["streamKind"], string> = {
  creator_payout: "Creator payouts",
  newsletter: "Newsletter",
  bounty: "Bounties",
  gig: "Gigs",
  affiliate: "Affiliate",
  other: "Other",
};

export const AUTOMATION_LABEL: Record<Stream["automation"]["mode"], string> = {
  allowed: "Agents can do it",
  prepare_only: "Agents prepare, you publish",
  not_allowed: "You do it yourself",
};

export function isStream(o: Schema<"Opportunity">): boolean {
  return Boolean(o.stream) && o.timing === "always_open";
}

/** "£120 a month" from labelled proof, or a plain "Not proven yet". */
export function typicalLabel(stream: Stream | undefined): string {
  const t = stream?.typicalEarnings;
  if (!t) return "Not proven yet";
  return `${formatMoney(t.perMonthMedian, { compact: true })} / mo`;
}

/** "500 verified followers +3 more" */
export function needsLabel(stream: Stream | undefined): string {
  const reqs = stream?.requirements ?? [];
  const main = reqs.find((r) => r.threshold && r.metric !== "age") ?? reqs[0];
  if (!main) return "Open to anyone";
  const more = reqs.length - 1;
  return more > 0 ? `${main.label} +${more} more` : main.label;
}
