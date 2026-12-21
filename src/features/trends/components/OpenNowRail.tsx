// Above the trends: the opportunities you can go for now. With a fit
// profile, the best for you first (things you are not eligible for, or that
// break your rules, are left for their trend page); otherwise soonest first.
import { ArrowRightIcon, HourglassIcon } from "lucide-react";
import Link from "next/link";
import { SourceLink } from "@/components/page/SourceLink";
import {
  compareFit,
  evaluate,
  type Fit,
  FitLine,
  fromOpportunity,
} from "@/features/fit/client";
import type { Schema } from "@/lib/api/index.ts";
import { formatMoney } from "@/lib/money.ts";

const SHOW = 5;
const DAY_MS = 86_400_000;

export function OpenNowRail({
  opportunities,
  profile,
  personal,
}: {
  opportunities: Schema<"Opportunity">[];
  profile: Parameters<typeof evaluate>[1];
  personal: boolean;
}) {
  const now = Date.now();
  const open = opportunities.filter(
    (o) => !o.deadline || new Date(o.deadline).getTime() >= now,
  );
  const fits = new Map<string, Fit>(
    open.map((o) => [o.id, evaluate(fromOpportunity(o), profile)]),
  );
  const byDeadline = [...open].sort(
    (a, b) =>
      (a.deadline ? Date.parse(a.deadline) : Infinity) -
      (b.deadline ? Date.parse(b.deadline) : Infinity),
  );
  const items = personal
    ? byDeadline
        .filter((o) => {
          const s = fits.get(o.id)?.status;
          return s !== "blocked" && s !== "rules";
        })
        .sort((a, b) =>
          compareFit(fits.get(a.id) as Fit, fits.get(b.id) as Fit),
        )
    : byDeadline;
  if (items.length === 0) return null;
  return (
    <section
      aria-labelledby="open-now"
      className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="open-now" className="text-sm font-medium">
          {personal ? "Open now for you" : "Closing soon"}
          <span className="ml-2 text-xs font-normal text-muted-foreground">
            {items.length} {personal ? "you can go for" : "open now"}
          </span>
        </h2>
      </div>
      <ul className="flex flex-col">
        {items.slice(0, SHOW).map((o) => {
          const left = o.deadline
            ? Math.ceil((Date.parse(o.deadline) - now) / DAY_MS)
            : null;
          const fit = fits.get(o.id);
          return (
            <li key={o.id}>
              <div className="motion-colors relative -mx-2 flex min-h-14 flex-col gap-1 rounded-xl px-2 py-2.5 hover:bg-muted">
                <span className="truncate text-xs text-muted-foreground">
                  {o.host}
                </span>
                <Link
                  href={`/opportunities/${o.id}`}
                  className="line-clamp-2 text-sm leading-snug font-medium after:absolute after:inset-0 after:rounded-xl focus-ring"
                >
                  {o.title}
                </Link>
                <span className="flex flex-wrap items-center gap-2 text-xs">
                  {o.value ? (
                    <span className="text-base font-semibold tabular-nums">
                      {formatMoney(o.value, { compact: true })}
                    </span>
                  ) : null}
                  {left !== null ? (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <HourglassIcon className="size-3" aria-hidden />
                      {left <= 0 ? "Closes today" : `${left} days`}
                    </span>
                  ) : null}
                </span>
                {personal && fit ? (
                  <span className="mt-auto">
                    <FitLine fit={fit} />
                  </span>
                ) : null}
                <SourceLink
                  url={o.sourceUrl}
                  className="absolute top-1 right-1 z-10"
                />
              </div>
            </li>
          );
        })}
      </ul>
      {items.length > SHOW ? (
        <p className="text-xs text-muted-foreground">
          <ArrowRightIcon className="mr-1 inline size-3" aria-hidden />
          {items.length - SHOW} more on each trend
        </p>
      ) : null}
    </section>
  );
}
