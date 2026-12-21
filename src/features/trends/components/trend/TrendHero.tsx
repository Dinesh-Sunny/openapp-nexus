// Trend hero: title, one line of key numbers, and the main action. Flat, no
// box, so the first screen shows the trend and what to do next.
import {
  ArrowRightIcon,
  BadgeCheckIcon,
  BookOpenIcon,
  TrendingDownIcon,
  TrendingUpIcon,
  TrophyIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  OPPORTUNITY_KINDS,
  type OpportunityKind,
  pickHref,
} from "@/features/opportunities/client";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import { formatGrowth, formatMeasure, hasAmount } from "../../lib/format.ts";
import { OUTCOME_LOOKS } from "../../lib/looks.ts";
import type { TrendData } from "./types.ts";

function Stat({
  icon,
  value,
  label,
  tone,
}: {
  icon: ReactNode;
  value: string;
  label: string;
  tone?: "up" | "down";
}) {
  return (
    <li className="flex items-center gap-2">
      <span
        className={cn(tone === "down" ? "text-destructive" : "text-primary")}
        aria-hidden
      >
        {icon}
      </span>
      <span className="font-semibold tabular-nums">{value}</span>
      <span className="text-muted-foreground">{label}</span>
    </li>
  );
}

export function primaryAction(
  trend: Schema<"Trend">,
  opportunities: Schema<"Opportunity">[],
) {
  const groups = new Map<OpportunityKind, Schema<"Opportunity">[]>();
  for (const item of opportunities)
    groups.set(item.kind, [...(groups.get(item.kind) ?? []), item]);
  const [kind, items] =
    [...groups.entries()].sort((a, b) => b[1].length - a[1].length)[0] ?? [];
  if (!kind || !items) return null;
  return {
    label: OPPORTUNITY_KINDS[kind].cta(items.length),
    href: pickHref(kind, trend.id, items),
  };
}

export function TrendHero({ data }: { data: TrendData }) {
  const { trend, opportunities } = data;
  const look = OUTCOME_LOOKS[trend.outcomeFamily];
  const FamilyIcon = look.icon;
  const action = primaryAction(trend, opportunities);
  const down = trend.growthPercent < 0;
  return (
    <header className="motion-enter flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 font-medium text-primary">
          <FamilyIcon className="size-3.5" aria-hidden />
          {look.label}
        </span>
        {trend.category ? (
          <Link
            href={`/trends?category=${encodeURIComponent(trend.category)}`}
            className="motion-colors hover:text-foreground focus-ring"
          >
            {trend.category}
          </Link>
        ) : null}
        {trend.subcategory ? (
          <>
            <span aria-hidden>›</span>
            <span>{trend.subcategory}</span>
          </>
        ) : null}
      </div>
      <div className="flex flex-col gap-4 @3xl:flex-row @3xl:items-end @3xl:justify-between">
        <div className="flex min-w-0 flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-balance @3xl:text-4xl">
            {trend.title}
            <span className="text-highlight">.</span>
          </h1>
          <ul className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
            <Stat
              icon={<TrophyIcon className="size-4" />}
              value={trend.winCount.toLocaleString("en-GB")}
              label="wins"
            />
            <Stat
              icon={<FamilyIcon className="size-4" />}
              value={
                hasAmount(trend.typicalResult.value)
                  ? formatMeasure(trend.typicalResult.value)
                  : "Non-cash"
              }
              label={
                hasAmount(trend.typicalResult.value)
                  ? trend.typicalResult.label
                  : "win, recognition not money"
              }
            />
            <Stat
              icon={
                down ? (
                  <TrendingDownIcon className="size-4" />
                ) : (
                  <TrendingUpIcon className="size-4" />
                )
              }
              value={formatGrowth(trend.growthPercent)}
              label="vs last month"
              tone={down ? "down" : "up"}
            />
            {trend.verifiedPercent !== undefined ? (
              <Stat
                icon={<BadgeCheckIcon className="size-4" />}
                value={`${trend.verifiedPercent}%`}
                label="confirmed"
              />
            ) : null}
          </ul>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          {action ? (
            <Button
              size="lg"
              className="rounded-full"
              nativeButton={false}
              render={<Link href={action.href as Route} />}
            >
              {action.label}
              <ArrowRightIcon aria-hidden />
            </Button>
          ) : null}
          <Button
            size="lg"
            variant="outline"
            className="rounded-full"
            nativeButton={false}
            render={
              <Link href={`/playbooks?q=${encodeURIComponent(trend.title)}`} />
            }
          >
            <BookOpenIcon aria-hidden />
            Playbooks
          </Button>
        </div>
      </div>
    </header>
  );
}
