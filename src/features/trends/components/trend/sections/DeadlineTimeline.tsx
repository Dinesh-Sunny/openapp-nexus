// Open opportunities on a timeline: date tile, countdown, prize and where.
// Closing within a week is flagged.
import {
  ArrowRightIcon,
  CalendarClockIcon,
  HourglassIcon,
  MapPinIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { SourceLink } from "@/components/page/SourceLink";
import { Button } from "@/components/ui/button";
import {
  compareFit,
  evaluate,
  type Fit,
  FitLine,
  fromOpportunity,
  hasProfile,
  useFitProfile,
} from "@/features/fit/client";
import { pickHref } from "@/features/opportunities/client";
import { formatMoney } from "@/lib/money.ts";
import { cn } from "@/lib/utils";
import { FORMAT_LABEL } from "../../../lib/facets.ts";
import { upcoming } from "../../../lib/insights.ts";
import { Panel } from "../Panel.tsx";
import type { TrendData } from "../types.ts";

const DAY_MS = 86_400_000;

function daysLeft(deadline: string): number {
  return Math.ceil((new Date(deadline).getTime() - Date.now()) / DAY_MS);
}

export function DeadlineTimeline({
  data,
  title = "Closing next",
  limit = 4,
  onSeeAll,
}: {
  data: TrendData;
  title?: string;
  limit?: number;
  /** When set, "All N" calls this (e.g. switch tab) instead of opening Pick. */
  onSeeAll?: () => void;
}) {
  const SHOW = limit;
  const { profile } = useFitProfile();
  const personal = hasProfile(profile);
  const fits = new Map(
    data.opportunities.map((o) => [
      o.id,
      evaluate(fromOpportunity(o), profile),
    ]),
  );
  const byDeadline = upcoming(data.opportunities);
  // With a fit profile: most helpful first, deadline breaks ties.
  const items = personal
    ? [...byDeadline].sort((a, b) => {
        const fa = fits.get(a.id);
        const fb = fits.get(b.id);
        return fa && fb ? compareFit(fa, fb) : 0;
      })
    : byDeadline;
  if (items.length === 0) return null;
  const first = items[0];
  const allHref = first
    ? pickHref(first.kind, data.trend.id, items)
    : "/trends";
  return (
    <Panel
      icon={<CalendarClockIcon className="size-4" />}
      title={title}
      caption={
        personal
          ? `${items.length} open, best for you first`
          : `${items.length} open now`
      }
      action={
        items.length > SHOW ? (
          <Button
            size="sm"
            variant="ghost"
            {...(onSeeAll
              ? { onClick: onSeeAll }
              : {
                  nativeButton: false,
                  render: <Link href={allHref as Route} />,
                })}
          >
            All {items.length}
            <ArrowRightIcon aria-hidden />
          </Button>
        ) : null
      }
    >
      <ol className="motion-stagger relative flex flex-col gap-3 before:absolute before:top-2 before:bottom-2 before:left-6 before:w-px before:bg-border">
        {items.slice(0, SHOW).map((item) => {
          const date = item.deadline ? new Date(item.deadline) : null;
          const left = item.deadline ? daysLeft(item.deadline) : null;
          const urgent = left !== null && left <= 7;
          return (
            <li key={item.id} className="relative">
              <div className="motion-colors relative flex items-start gap-3 rounded-2xl p-1 hover:bg-muted/60">
                <span className="relative flex size-12 shrink-0 flex-col items-center justify-center rounded-xl border border-border bg-background leading-none">
                  {date ? (
                    <>
                      <span className="text-base font-semibold tabular-nums">
                        {date.getDate()}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {date.toLocaleDateString("en-GB", { month: "short" })}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-muted-foreground">Open</span>
                  )}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <Link
                    href={`/opportunities/${item.id}`}
                    className="line-clamp-2 text-sm font-medium after:absolute after:inset-0 after:rounded-2xl focus-ring"
                  >
                    {item.title}
                  </Link>
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    {item.value ? (
                      <span className="font-semibold text-foreground">
                        {formatMoney(item.value, { compact: true })}
                      </span>
                    ) : null}
                    {item.format ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPinIcon className="size-3" aria-hidden />
                        {item.location ?? FORMAT_LABEL[item.format]}
                      </span>
                    ) : null}
                    {left !== null ? (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
                          urgent
                            ? "bg-highlight text-highlight-foreground"
                            : "bg-muted",
                        )}
                      >
                        <HourglassIcon className="size-3" aria-hidden />
                        {left <= 0 ? "Closes today" : `${left} days left`}
                      </span>
                    ) : null}
                  </span>
                  {personal && fits.get(item.id) ? (
                    <FitLine fit={fits.get(item.id) as Fit} />
                  ) : null}
                  <SourceLink
                    url={item.sourceUrl}
                    className="absolute top-1 right-1 z-10"
                  />
                </span>
              </div>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
