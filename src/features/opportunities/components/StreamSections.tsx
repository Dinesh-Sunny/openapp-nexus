"use client";
// The parts of an opportunity page that only earning streams have (note 134):
// the requirements as a checklist with where you stand, the rule that decides
// what agents may do, and who does what. Every rule links to its source.
import {
  BadgeCheckIcon,
  BotIcon,
  CircleDashedIcon,
  CircleIcon,
  ShieldAlertIcon,
  UserRoundIcon,
} from "lucide-react";
import Link from "next/link";
import { SourceLink } from "@/components/page/SourceLink";
import { useFitProfile } from "@/features/fit/client";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import { AUTOMATION_LABEL } from "../../trends/lib/streams.ts";

type Stream = Schema<"EarningStream">;
type Requirement = Schema<"StreamRequirement">;

/** What we can say about one requirement from your Profile today. */
function standing(
  r: Requirement,
  age: number | undefined,
): { state: "met" | "not_met" | "unknown"; note: string } {
  if (r.metric === "age" && r.threshold) {
    if (age === undefined) return { state: "unknown", note: "Add your age" };
    return age >= r.threshold
      ? { state: "met", note: `You're ${age}` }
      : { state: "not_met", note: `You're ${age}` };
  }
  if (
    r.metric === "followers" ||
    r.metric === "verified_followers" ||
    r.metric === "impressions" ||
    r.metric === "verified_impressions" ||
    r.metric === "views" ||
    r.metric === "subscribers"
  )
    return { state: "unknown", note: "Connect the account to check" };
  return { state: "unknown", note: "Check yourself" };
}

const ICON = {
  met: BadgeCheckIcon,
  not_met: CircleIcon,
  unknown: CircleDashedIcon,
};

export function StreamSections({ stream }: { stream: Stream }) {
  const { profile } = useFitProfile();
  const age = profile.facts.age;
  const automation = stream.automation;
  return (
    <>
      <section aria-labelledby="stream-needs" className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <h2 id="stream-needs" className="text-lg font-semibold">
            What it needs
          </h2>
          <Link
            href="/connections"
            className="text-sm text-muted-foreground underline"
          >
            Connect accounts
          </Link>
        </div>
        <ul className="divide-y divide-border rounded-2xl border border-border">
          {stream.requirements.map((r) => {
            const s = standing(r, age);
            const Icon = ICON[s.state];
            return (
              <li
                key={r.id}
                className="flex min-h-14 items-center gap-3 px-4 py-2"
              >
                <Icon
                  className={cn(
                    "size-5 shrink-0",
                    s.state === "met"
                      ? "text-primary"
                      : "text-muted-foreground",
                  )}
                  aria-hidden
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-sm font-medium">{r.label}</span>
                  <span className="text-xs text-muted-foreground">
                    {[r.window, s.note].filter(Boolean).join(" · ")}
                    {r.sourceQuote ? ` · "${r.sourceQuote}"` : ""}
                  </span>
                </span>
                {r.sourceUrl ? <SourceLink url={r.sourceUrl} /> : null}
              </li>
            );
          })}
        </ul>
        {stream.startCostNote || stream.regions ? (
          <p className="text-sm text-muted-foreground">
            {[stream.startCostNote, stream.regions].filter(Boolean).join(". ")}.
          </p>
        ) : null}
      </section>

      <section
        aria-labelledby="stream-rule"
        className={cn(
          "flex gap-3 rounded-2xl p-4",
          automation.mode === "allowed" ? "bg-muted/60" : "bg-highlight/10",
        )}
      >
        <ShieldAlertIcon
          className="mt-0.5 size-5 shrink-0 text-highlight"
          aria-hidden
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 id="stream-rule" className="font-semibold">
            {AUTOMATION_LABEL[automation.mode]}
          </h2>
          <p className="text-sm">{automation.rule}</p>
        </div>
        {automation.sourceUrl ? (
          <SourceLink url={automation.sourceUrl} />
        ) : null}
      </section>

      {stream.agentsDo?.length || stream.youDo?.length ? (
        <section aria-labelledby="stream-who" className="flex flex-col gap-3">
          <h2 id="stream-who" className="text-lg font-semibold">
            Who does what
          </h2>
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {(stream.agentsDo ?? []).map((line) => (
              <li
                key={`a-${line}`}
                className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm"
              >
                <BotIcon className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="flex-1">{line}</span>
                <span className="text-xs text-muted-foreground">
                  Your agents
                </span>
              </li>
            ))}
            {(stream.youDo ?? []).map((line) => (
              <li
                key={`y-${line}`}
                className="flex min-h-12 items-center gap-3 px-4 py-2 text-sm"
              >
                <UserRoundIcon className="size-4 shrink-0" aria-hidden />
                <span className="flex-1">{line}</span>
                <span className="text-xs text-muted-foreground">You</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="stream-earn" className="flex flex-col gap-2">
        <h2 id="stream-earn" className="text-lg font-semibold">
          What people earn
        </h2>
        {stream.typicalEarnings ? (
          <p className="text-sm">
            Typical month from {stream.typicalEarnings.sampleSize} public
            reports ({stream.typicalEarnings.proofStrength.replace("_", " ")}).
            Results vary a lot; these are not promises.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">
            Not proven yet. We only show earnings once we have at least 3 public
            reports, and we label how each is proven.
          </p>
        )}
        {stream.payoutRule ? (
          <p className="text-sm text-muted-foreground">{stream.payoutRule}</p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Rules checked on {stream.checkedOn}. Openapp takes no cut of what the
          platform pays you.
        </p>
      </section>
    </>
  );
}
