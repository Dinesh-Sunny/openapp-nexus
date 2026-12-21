// One Trend as a flat card: a single surface, colour only in the small icon
// chip. Family and momentum on top, the title with one quiet line under it,
// then the typical result and the way in. Fit shows only when it matters.
import { ArrowUpRightIcon } from "lucide-react";
import Link from "next/link";
import { type Fit, FitLine } from "@/features/fit/client";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import { formatGrowth, formatMeasure, hasAmount } from "../lib/format.ts";
import { OUTCOME_LOOKS } from "../lib/looks.ts";

export type OpenSummary = { total: number; qualify: number };

export function TrendCard({
  trend,
  fit,
  open,
}: {
  trend: Schema<"Trend">;
  fit?: Fit;
  /** Open opportunities in this trend, and how many you qualify for. */
  open?: OpenSummary;
}) {
  const look = OUTCOME_LOOKS[trend.outcomeFamily];
  const Icon = look.icon;
  const growth = trend.growthPercent;
  const money = hasAmount(trend.typicalResult.value);
  const where = trend.subcategory ?? trend.category;
  return (
    <Link
      href={`/trends/${trend.id}`}
      className="group motion-lift flex h-full min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-5 focus-ring hover:border-primary/40"
    >
      <div className="flex items-center gap-2 text-xs">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg",
            look.tint,
            look.ink,
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="font-medium">{look.label}</span>
        <span
          className={cn(
            "ml-auto tabular-nums",
            growth > 0
              ? "text-chart-3"
              : growth < 0
                ? "text-destructive"
                : "text-muted-foreground",
          )}
          title="Wins this month vs last month"
        >
          {formatGrowth(growth)}
        </span>
      </div>

      <div className="flex min-w-0 flex-col gap-1">
        <h3 className="line-clamp-2 text-base leading-snug font-medium">
          {trend.title}
        </h3>
        <p className="truncate text-xs text-muted-foreground">
          {[where, `${trend.winCount.toLocaleString("en-GB")} wins`]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>

      <div className="mt-auto flex items-end justify-between gap-3 border-t border-border pt-4">
        <span className="flex min-w-0 flex-col">
          <span className="text-lg font-semibold tracking-tight tabular-nums">
            {money ? formatMeasure(trend.typicalResult.value) : "Non-cash"}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {money ? trend.typicalResult.label : "recognition, not money"}
          </span>
        </span>
        <span className="motion-colors inline-flex shrink-0 items-center gap-1 text-sm font-medium text-muted-foreground group-hover:text-primary">
          {open && open.qualify > 0
            ? `${open.qualify} for you`
            : open && open.total > 0
              ? `${open.total} open`
              : "View"}
          <ArrowUpRightIcon className="size-4" aria-hidden />
        </span>
      </div>

      {fit && fit.status !== "qualify" && !(open && open.qualify > 0) ? (
        <FitLine fit={fit} />
      ) : null}
    </Link>
  );
}
