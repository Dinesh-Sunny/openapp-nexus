// Pick one (listing kind): opportunities as flat rows, best fit first. Left:
// title, who runs it and the official page. Right: value, closing date and a
// View button. Stacks on narrow screens; never scrolls sideways.
import { HourglassIcon, MapPinIcon } from "lucide-react";
import Link from "next/link";
import { SourceLink } from "@/components/page/SourceLink";
import { Button } from "@/components/ui/button";
import { type Fit, FitLine } from "@/features/fit/client";
import { EFFORT_LABEL, FORMAT_LABEL } from "@/features/trends/client";
import type { Schema } from "@/lib/api/index.ts";
import { closesLabel, formatMoney } from "../lib/format.ts";

export function OpportunityTable({
  opportunities,
  fits,
}: {
  opportunities: readonly Schema<"Opportunity">[];
  /** Your fit per opportunity id; when given it replaces the scored fit. */
  fits?: ReadonlyMap<string, Fit>;
}) {
  return (
    <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card">
      {opportunities.map((item) => {
        const fit = fits?.get(item.id);
        return (
          <li
            key={item.id}
            className="motion-colors relative flex flex-col gap-3 p-4 hover:bg-muted/40 @2xl:flex-row @2xl:items-center @2xl:gap-6"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <Link
                href={`/opportunities/${item.id}`}
                className="line-clamp-2 text-sm leading-snug font-medium break-words after:absolute after:inset-0 focus-ring"
              >
                {item.title}
              </Link>
              <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="truncate">{item.host}</span>
              </span>
              {fit ? (
                <span className="pt-1">
                  <FitLine fit={fit} />
                </span>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span className="text-base font-semibold text-foreground tabular-nums">
                {formatMoney(item.value)}
              </span>
              <span className="inline-flex items-center gap-1">
                <HourglassIcon className="size-3" aria-hidden />
                {closesLabel(item.deadline)}
              </span>
              {item.format ? (
                <span className="inline-flex items-center gap-1">
                  <MapPinIcon className="size-3" aria-hidden />
                  {item.location ?? FORMAT_LABEL[item.format]}
                </span>
              ) : null}
              {item.effort ? <span>{EFFORT_LABEL[item.effort]}</span> : null}
              <SourceLink url={item.sourceUrl} className="relative z-10" />
              <Button
                size="sm"
                variant="outline"
                className="relative z-10 rounded-full"
                nativeButton={false}
                render={<Link href={`/opportunities/${item.id}`} />}
              >
                View
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
