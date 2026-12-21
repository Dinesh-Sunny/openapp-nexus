"use client";

// One event (after Dribbble job-detail pages: Pixelz, techhire). Breadcrumb,
// a header with who runs it and the actions (Go for it, Interested, Hide,
// official page), a facts row, then the detail on the left and a sticky
// "Go for it" card on the right with your fit and the source.
import {
  CalendarClockIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  EyeOffIcon,
  GaugeIcon,
  MapPinIcon,
  RepeatIcon,
  SparklesIcon,
  ThumbsUpIcon,
  TrophyIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useEffect } from "react";
import { SourceLink, sourceHost } from "@/components/page/SourceLink";
import { setPanel } from "@/components/shell/panel-state";
import { DetailSkeleton, EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import {
  evaluate,
  FitPill,
  FitReasons,
  fromOpportunity,
  useFitProfile,
} from "@/features/fit/client";
import {
  DIFFICULTY_LABEL,
  EFFORT_LABEL,
  FORMAT_LABEL,
  OUTCOME_LOOKS,
  setMark,
  useEventMarks,
} from "@/features/trends/client";
import { useApi } from "@/hooks/use-api";
import { useGoalLinks } from "@/hooks/use-goal-links";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import { PAYOUT_LABEL, typicalLabel } from "../../trends/lib/streams.ts";
import { closesLabel, formatMoney } from "../lib/format.ts";
import { StreamSections } from "./StreamSections.tsx";

type Opportunity = Schema<"Opportunity">;

const TIMING_LABEL = {
  recurring: "Runs every year",
  seasonal: "Seasonal",
  one_off: "One-off",
  always_open: "Always open",
} as const satisfies Record<NonNullable<Opportunity["timing"]>, string>;

const PROOF_LABEL = {
  screenshot: "Screenshot",
  official_list: "Official list",
  public_dashboard: "Public dashboard",
  press_article: "Press article",
  self_claim: "Self-reported",
} as const satisfies Record<NonNullable<Opportunity["proofStrength"]>, string>;

function Fact({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-3 px-4 py-3 first:pl-0">
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        {icon}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="truncate text-sm font-semibold">{value}</span>
        {hint ? (
          <span className="truncate text-xs text-muted-foreground">{hint}</span>
        ) : null}
      </span>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const id = `opp-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="text-base font-medium">
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Other open events in the same trend, closest deadline first. */
function Similar({ opportunity }: { opportunity: Opportunity }) {
  const { profile } = useFitProfile();
  const list = useApi(
    () =>
      opportunity.trendId
        ? client.GET("/opportunities", {
            params: {
              query: { trendId: opportunity.trendId, pageSize: 20 },
            },
          })
        : Promise.resolve({ data: { items: [] as Opportunity[] } }),
    [opportunity.trendId],
    "",
  );
  if (list.phase !== "done") return null;
  const now = Date.now();
  const items = (list.data.items ?? [])
    .filter(
      (o) =>
        o.id !== opportunity.id &&
        (!o.deadline || Date.parse(o.deadline) >= now),
    )
    .sort((a, b) => (a.deadline ?? "9").localeCompare(b.deadline ?? "9"))
    .slice(0, 4);
  if (items.length === 0) return null;
  return (
    <Section title="Similar, open now">
      <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card">
        {items.map((o) => (
          <li key={o.id} className="relative flex items-center gap-3 p-3">
            <span className="flex min-w-0 flex-1 flex-col">
              <Link
                href={`/opportunities/${o.id}`}
                className="truncate text-sm font-medium after:absolute after:inset-0 hover:text-primary focus-ring"
              >
                {o.title}
              </Link>
              <span className="truncate text-xs text-muted-foreground">
                {[o.host, closesLabel(o.deadline)].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span className="shrink-0 text-sm font-semibold tabular-nums">
              {formatMoney(o.value)}
            </span>
            <FitPill status={evaluate(fromOpportunity(o), profile).status} />
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Body({ opportunity }: { opportunity: Opportunity }) {
  const look = OUTCOME_LOOKS[opportunity.outcomeFamily];
  const Icon = look.icon;
  const { phase, profile } = useFitProfile();
  const marks = useEventMarks();
  const mark = marks[opportunity.id];
  const fit = evaluate(fromOpportunity(opportunity), profile);
  const host = sourceHost(opportunity.sourceUrl);
  const goal = useGoalLinks().get(opportunity.id);
  const commitHref = goal
    ? `/goals/${goal.id}/flow`
    : `/opportunities/commit?ids=${opportunity.id}`;
  const goLabel = goal
    ? "Open your Goal"
    : opportunity.stream
      ? "Start this stream"
      : "Go for it";
  const where = opportunity.format
    ? (opportunity.location ?? FORMAT_LABEL[opportunity.format])
    : opportunity.location;
  // Warm the commit setup while the person reads, so Commit opens instantly.
  useEffect(() => {
    if (phase === "loading") return;
    void client.POST("/commit-setup", {
      body: {
        opportunityIds: [opportunity.id],
        facts: profile.facts,
        rules: profile.rules,
      },
    });
  }, [phase, opportunity.id, profile.facts, profile.rules]);

  return (
    <>
      {/* breadcrumb: where this sits in Explore */}
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-1 text-xs text-muted-foreground"
      >
        <Link href="/trends" className="hover:text-foreground focus-ring">
          Explore
        </Link>
        {opportunity.trendId && opportunity.subcategory ? (
          <>
            <ChevronRightIcon className="size-3 shrink-0" aria-hidden />
            <Link
              href={`/trends/${opportunity.trendId}`}
              className="truncate hover:text-foreground focus-ring"
            >
              {opportunity.subcategory}
            </Link>
          </>
        ) : null}
      </nav>

      {/* header: who, what, and the actions */}
      <header className="flex flex-col gap-4 @3xl:flex-row @3xl:items-start @3xl:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span
            className={cn(
              "flex size-14 shrink-0 items-center justify-center rounded-2xl",
              look.tint,
              look.ink,
            )}
          >
            <Icon className="size-6" aria-hidden />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-2xl leading-tight font-semibold tracking-tight text-balance">
              {opportunity.title}
            </h1>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
              <span>{opportunity.host}</span>
              {host ? (
                <>
                  <span aria-hidden>·</span>
                  <SourceLink
                    url={opportunity.sourceUrl}
                    label={host}
                    checkedOn={opportunity.updatedAt}
                    className="text-sm"
                  />
                </>
              ) : null}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className={cn(
              "size-11 rounded-full",
              mark === "interested" &&
                "border-primary bg-primary/10 text-primary",
            )}
            aria-pressed={mark === "interested"}
            aria-label="Interested"
            title="Interested"
            onClick={() => setMark(opportunity.id, "interested")}
          >
            <ThumbsUpIcon aria-hidden />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className={cn(
              "size-11 rounded-full",
              mark === "hidden" && "bg-muted",
            )}
            aria-pressed={mark === "hidden"}
            aria-label={
              mark === "hidden"
                ? "Show in Explore again"
                : "Not interested, hide from Explore"
            }
            title={
              mark === "hidden"
                ? "Hidden from Explore. Tap to show again"
                : "Not interested, hide from Explore"
            }
            onClick={() => setMark(opportunity.id, "hidden")}
          >
            <EyeOffIcon aria-hidden />
          </Button>
          <Button
            className="h-11 rounded-full px-5"
            nativeButton={false}
            render={<Link href={commitHref as Route} />}
          >
            {goLabel}
          </Button>
        </div>
      </header>

      {/* key facts in one row */}
      {opportunity.stream ? (
        <div className="grid grid-cols-2 divide-border rounded-2xl border border-border bg-card px-4 @3xl:grid-cols-4 @3xl:divide-x">
          <Fact
            icon={<TrophyIcon className="size-4" aria-hidden />}
            label="Typical"
            value={typicalLabel(opportunity.stream)}
            hint={look.label}
          />
          <Fact
            icon={<RepeatIcon className="size-4" aria-hidden />}
            label="How it pays"
            value={PAYOUT_LABEL[opportunity.stream.payoutModel]}
            hint={opportunity.stream.payoutCadence}
          />
          <Fact
            icon={<CalendarClockIcon className="size-4" aria-hidden />}
            label="Open"
            value="Always"
            hint={
              opportunity.stream.minPayout
                ? `Minimum payout ${formatMoney(opportunity.stream.minPayout)}`
                : undefined
            }
          />
          <Fact
            icon={<MapPinIcon className="size-4" aria-hidden />}
            label="Where"
            value={opportunity.stream.platform}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 divide-border rounded-2xl border border-border bg-card px-4 @3xl:grid-cols-4 @3xl:divide-x">
          <Fact
            icon={<TrophyIcon className="size-4" aria-hidden />}
            label="Prize"
            value={formatMoney(opportunity.value)}
            hint={look.label}
          />
          <Fact
            icon={<CalendarClockIcon className="size-4" aria-hidden />}
            label="Closes"
            value={closesLabel(opportunity.deadline)}
            hint={
              opportunity.deadline
                ? new Date(opportunity.deadline).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })
                : undefined
            }
          />
          <Fact
            icon={<MapPinIcon className="size-4" aria-hidden />}
            label="Where"
            value={where ?? "Not stated"}
          />
          <Fact
            icon={
              opportunity.effort ? (
                <GaugeIcon className="size-4" aria-hidden />
              ) : (
                <RepeatIcon className="size-4" aria-hidden />
              )
            }
            label={opportunity.effort ? "Effort" : "How often"}
            value={
              opportunity.effort
                ? EFFORT_LABEL[opportunity.effort]
                : opportunity.timing
                  ? TIMING_LABEL[opportunity.timing]
                  : "Not stated"
            }
            hint={
              opportunity.difficulty
                ? DIFFICULTY_LABEL[opportunity.difficulty]
                : undefined
            }
          />
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-8 @3xl:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-8 @3xl:col-span-2">
          {opportunity.summary ? (
            <Section title="About">
              <p className="text-sm leading-relaxed text-muted-foreground">
                {opportunity.summary}
              </p>
            </Section>
          ) : null}
          {opportunity.stream ? (
            <StreamSections stream={opportunity.stream} />
          ) : null}
          {opportunity.stream ? null : (
            <Section title="Who can apply">
              {opportunity.eligibility.length > 0 ? (
                <ul className="flex flex-col gap-1.5">
                  {opportunity.eligibility.map((rule) => (
                    <li key={rule} className="flex items-start gap-2 text-sm">
                      <span
                        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-muted-foreground"
                        aria-hidden
                      />
                      {rule}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Not stated on the official page. Check there before you start.
                </p>
              )}
            </Section>
          )}
          {(opportunity.tags?.length ?? 0) > 0 ? (
            <Section title="Topics">
              <ul className="flex flex-wrap gap-1.5">
                {(opportunity.tags ?? []).map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full bg-muted px-2.5 py-0.5 text-xs"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
          <Similar opportunity={opportunity} />
        </div>

        {/* the decision, kept in view */}
        <aside className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 @3xl:sticky @3xl:top-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-medium">Your match</h2>
            <FitPill status={fit.status} />
          </div>
          <FitReasons fit={fit} />
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <Button
              className="h-11 rounded-full"
              nativeButton={false}
              render={<Link href={commitHref as Route} />}
            >
              {goLabel}
            </Button>
            <p className="text-xs text-muted-foreground">
              {goal
                ? `You're already going for this: ${goal.title}.`
                : "Your agents research how to win this one and make a to-do list for your yes. Nothing is sent or submitted for you."}
            </p>
            <Button
              variant="ghost"
              className="h-10 justify-start rounded-full"
              onClick={() => setPanel("right", "open")}
            >
              <SparklesIcon aria-hidden />
              Ask the main agent about it
            </Button>
          </div>
          <div className="flex flex-col gap-1 border-t border-border pt-4 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">Source</span>
            <a
              href={opportunity.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-primary hover:underline focus-ring"
            >
              Official page{host ? ` · ${host}` : ""}
              <ExternalLinkIcon className="size-3" aria-hidden />
              <span className="sr-only">(opens in a new tab)</span>
            </a>
            {opportunity.proofStrength ? (
              <span>
                Checked from: {PROOF_LABEL[opportunity.proofStrength]}
              </span>
            ) : null}
          </div>
        </aside>
      </div>
    </>
  );
}

export function OpportunityDetail({
  opportunityId,
}: {
  opportunityId: string;
}) {
  const opportunity = useApi(
    () =>
      client.GET("/opportunities/{opportunityId}", {
        params: { path: { opportunityId } },
      }),
    [opportunityId],
    "We could not load this opportunity.",
  );
  return (
    <div className="motion-stagger mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 @3xl:px-8">
      {opportunity.phase === "loading" ? (
        <DetailSkeleton label="Loading event" />
      ) : null}
      {opportunity.phase === "error" && opportunity.status === 404 ? (
        <EmptyState
          title="This event is not here"
          description="It may have closed or moved."
          action={
            <Button
              size="sm"
              nativeButton={false}
              render={<Link href="/trends" />}
            >
              Back to Explore
            </Button>
          }
        />
      ) : null}
      {opportunity.phase === "error" && opportunity.status !== 404 ? (
        <ErrorState message={opportunity.message} onRetry={opportunity.retry} />
      ) : null}
      {opportunity.phase === "done" ? (
        <Body opportunity={opportunity.data} />
      ) : null}
    </div>
  );
}
