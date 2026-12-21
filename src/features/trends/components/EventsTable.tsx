// Explore's main list: every open event as one table row, like a job board.
// Event and host, the trend it belongs to, prize, closing date, where, your
// fit and the official page. All values come from the live data and your fit.
import { EyeOffIcon, HourglassIcon, ThumbsUpIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SourceLink } from "@/components/page/SourceLink";
import { Button } from "@/components/ui/button";
import { type Fit, FitPill } from "@/features/fit/client";
import { useGoalLinks } from "@/hooks/use-goal-links";
import type { Schema } from "@/lib/api/index.ts";
import { setMark, useEventMarks } from "@/lib/event-marks";
import { formatMoney } from "../../../lib/money.ts";
import { FORMAT_LABEL } from "../lib/facets.ts";
import { needsLabel, PAYOUT_LABEL, typicalLabel } from "../lib/streams.ts";

type Opportunity = Schema<"Opportunity">;
type Trend = Schema<"Trend">;

const PAGE = 25;
const DAY_MS = 86_400_000;

function closes(deadline: string | undefined, now: number) {
  if (!deadline) return { date: "Always open", left: null as number | null };
  const at = new Date(deadline);
  return {
    date: at.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
    left: Math.ceil((at.getTime() - now) / DAY_MS),
  };
}

export function EventsTable({
  events,
  trends,
  fits,
  personal,
  streams = false,
}: {
  events: readonly Opportunity[];
  trends: ReadonlyMap<string, Trend>;
  fits: ReadonlyMap<string, Fit>;
  personal: boolean;
  /** Earning streams: typical a month and how it pays instead of prize and closes. */
  streams?: boolean;
}) {
  const [shown, setShown] = useState(PAGE);
  const marks = useEventMarks();
  const goals = useGoalLinks();
  const now = Date.now();
  const rows = events.slice(0, shown);
  return (
    <div className="flex flex-col gap-3">
      <div className="@container overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted-foreground">
              <th scope="col" className="px-4 py-3 font-medium">
                {streams ? "Stream" : "Event"}
              </th>
              <th
                scope="col"
                className="hidden w-28 px-3 py-3 font-medium @2xl:table-cell"
              >
                {streams ? "Typical" : "Prize"}
              </th>
              <th
                scope="col"
                className="hidden w-28 px-3 py-3 font-medium @2xl:table-cell"
              >
                {streams ? "Pays" : "Closes"}
              </th>
              {personal ? (
                <th
                  scope="col"
                  className="hidden w-32 px-3 py-3 font-medium @2xl:table-cell"
                >
                  You
                </th>
              ) : null}
              <th scope="col" className="w-30 px-2 py-3">
                <span className="sr-only">Mark and source</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((o) => {
              const trend = o.trendId ? trends.get(o.trendId) : undefined;
              const when = closes(o.deadline, now);
              const fit = fits.get(o.id);
              const where = o.format
                ? (o.location ?? FORMAT_LABEL[o.format])
                : null;
              return (
                <tr
                  key={o.id}
                  className="motion-colors relative hover:bg-muted/40"
                >
                  <td className="px-4 py-3">
                    <Link
                      href={`/opportunities/${o.id}`}
                      className="line-clamp-2 max-w-xl font-medium break-words after:absolute after:inset-0 focus-ring"
                    >
                      {o.title}
                    </Link>
                    {goals.has(o.id) ? (
                      <span className="mt-1 inline-flex rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
                        Your Goal
                      </span>
                    ) : null}
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground @2xl:hidden">
                      {o.value ? (
                        <span className="font-semibold text-foreground tabular-nums">
                          {formatMoney(o.value, { compact: true })}
                        </span>
                      ) : null}
                      <span className="tabular-nums">
                        {when.date}
                        {when.left !== null
                          ? ` · ${when.left <= 0 ? "today" : `${when.left}d`}`
                          : ""}
                      </span>
                      {personal && fit ? <FitPill status={fit.status} /> : null}
                    </span>
                    <span className="mt-0.5 block max-w-md truncate text-xs text-muted-foreground">
                      {(o.stream
                        ? [o.stream.platform, `Needs ${needsLabel(o.stream)}`]
                        : [o.host, trend?.subcategory ?? trend?.category, where]
                      )
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </td>
                  <td className="hidden px-3 py-3 font-semibold whitespace-nowrap tabular-nums @2xl:table-cell">
                    {o.stream ? (
                      <span
                        className={
                          o.stream.typicalEarnings
                            ? undefined
                            : "text-xs font-normal text-muted-foreground"
                        }
                      >
                        {typicalLabel(o.stream)}
                      </span>
                    ) : o.value ? (
                      formatMoney(o.value, { compact: true })
                    ) : (
                      "-"
                    )}
                  </td>
                  <td className="hidden px-3 py-3 whitespace-nowrap @2xl:table-cell">
                    {o.stream ? (
                      <span className="block truncate text-xs">
                        {PAYOUT_LABEL[o.stream.payoutModel]}
                        {o.stream.payoutCadence ? (
                          <span className="block text-muted-foreground">
                            {o.stream.payoutCadence}
                          </span>
                        ) : null}
                      </span>
                    ) : null}
                    <span
                      className={o.stream ? "hidden" : "block tabular-nums"}
                    >
                      {when.date}
                    </span>
                    {when.left !== null && !o.stream ? (
                      <span
                        className={
                          when.left <= 7
                            ? "inline-flex items-center gap-1 text-xs font-medium text-highlight"
                            : "inline-flex items-center gap-1 text-xs text-muted-foreground"
                        }
                      >
                        <HourglassIcon className="size-3" aria-hidden />
                        {when.left <= 0 ? "today" : `${when.left} days`}
                      </span>
                    ) : null}
                  </td>
                  {personal ? (
                    <td className="hidden px-3 py-3 @2xl:table-cell">
                      {fit ? <FitPill status={fit.status} /> : null}
                    </td>
                  ) : null}
                  <td className="px-2 py-3 text-right whitespace-nowrap">
                    <span className="relative z-10 inline-flex items-center gap-0.5">
                      <button
                        type="button"
                        aria-pressed={marks[o.id] === "interested"}
                        aria-label={`Interested in ${o.title}`}
                        title="Interested"
                        onClick={() => setMark(o.id, "interested")}
                        className={
                          marks[o.id] === "interested"
                            ? "motion-colors inline-flex size-8 pointer-coarse:size-10 items-center justify-center rounded-full bg-primary/10 text-primary focus-ring"
                            : "motion-colors inline-flex size-8 pointer-coarse:size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-primary focus-ring"
                        }
                      >
                        <ThumbsUpIcon className="size-4" aria-hidden />
                      </button>
                      <button
                        type="button"
                        aria-pressed={marks[o.id] === "hidden"}
                        aria-label={
                          marks[o.id] === "hidden"
                            ? `Show ${o.title} again`
                            : `Not interested in ${o.title}, hide it`
                        }
                        title={
                          marks[o.id] === "hidden"
                            ? "Show again"
                            : "Not interested, hide"
                        }
                        onClick={() => setMark(o.id, "hidden")}
                        className={
                          marks[o.id] === "hidden"
                            ? "motion-colors inline-flex size-8 pointer-coarse:size-10 items-center justify-center rounded-full bg-muted text-foreground focus-ring"
                            : "motion-colors inline-flex size-8 pointer-coarse:size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive focus-ring"
                        }
                      >
                        <EyeOffIcon className="size-4" aria-hidden />
                      </button>
                      <SourceLink url={o.sourceUrl} />
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {events.length > shown ? (
        <Button
          variant="outline"
          className="h-11 self-center rounded-full px-5"
          onClick={() => setShown((n) => n + PAGE)}
        >
          Show {Math.min(PAGE, events.length - shown)} more
          <span className="text-muted-foreground tabular-nums">
            of {events.length - shown}
          </span>
        </Button>
      ) : null}
    </div>
  );
}
