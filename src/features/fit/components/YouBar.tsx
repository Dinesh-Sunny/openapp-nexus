"use client";

// "You" at the top of Explore (and anywhere a list is checked against you):
// who you are matched as, your rules as chips you can switch off right here,
// a one-line box to add to your fit in your own words, and the fit counts
// that narrow the list. Without a profile it is just the one-line box.
import { ChevronRightIcon, PlusIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { FIT_STATUS, type FitStatus } from "../lib/eligibility.ts";
import { factLine } from "../lib/merge.ts";
import { type FitRule, hasProfile, ruleLabel } from "../lib/rules.ts";
import { saveFitProfile, useFitProfile } from "../lib/use-fit-profile.ts";
import { FIT_ICON, FIT_TONE } from "./FitBadge.tsx";
import { TalkBox } from "./TalkBox.tsx";

export function YouBar({
  counts,
  active,
  onFilter,
}: {
  counts: { status: FitStatus; count: number }[];
  active?: string;
  onFilter: (status: FitStatus | undefined) => void;
}) {
  const { phase, profile } = useFitProfile();
  const [adding, setAdding] = useState(false);
  if (phase === "loading") return null;

  if (!hasProfile(profile)) {
    return (
      <section
        aria-label="Your profile"
        className="flex flex-col gap-2 rounded-3xl bg-muted/60 p-4"
      >
        <p className="text-sm">
          <span className="font-medium">See what you qualify for.</span>{" "}
          <span className="text-muted-foreground">
            Say who you are and what to skip. We check every win and opportunity
            for you.
          </span>
        </p>
        <TalkBox
          profile={profile}
          compact
          placeholder="e.g. solo developer in London, online only, skip crypto"
        />
      </section>
    );
  }

  const toggle = (rule: FitRule) =>
    void saveFitProfile({
      ...profile,
      rules: profile.rules.map((r) =>
        r.id === rule.id
          ? { ...r, status: r.status === "on" ? "paused" : "on" }
          : r,
      ),
    });
  const initials = profile.facts.name?.trim().slice(0, 1).toUpperCase();

  return (
    <section
      aria-label="Your profile"
      className="flex flex-col gap-3 rounded-3xl border border-border p-4"
    >
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/fit"
          className="group flex min-w-0 items-center gap-3 focus-ring"
          aria-label="Open your profile"
        >
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary ring-2 ring-primary ring-offset-2 ring-offset-background"
            aria-hidden
          >
            {initials ?? <UserIcon className="size-4" />}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="flex items-center gap-1 text-sm font-medium">
              Matched to {profile.facts.name ?? "you"}
              <ChevronRightIcon
                className="motion-colors size-3.5 text-muted-foreground group-hover:text-foreground"
                aria-hidden
              />
            </span>
            <span className="truncate text-xs text-muted-foreground">
              {factLine(profile) || "Add facts about you"}
            </span>
          </span>
        </Link>
        <ul
          className="ml-auto flex flex-wrap gap-1.5"
          aria-label="Filter by how you match"
        >
          {counts.map(({ status, count }) => {
            const on = active === status;
            const Icon = FIT_ICON[status];
            if (count === 0 && !on) return null;
            return (
              <li key={status}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onFilter(on ? undefined : status)}
                  className={cn(
                    "motion-colors inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-ui focus-ring",
                    on
                      ? "bg-primary text-primary-foreground"
                      : cn(FIT_TONE[status], "hover:opacity-80"),
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {FIT_STATUS[status].short}
                  <span className="font-semibold tabular-nums">{count}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-muted-foreground">Your rules</span>
        {profile.rules.map((rule) => {
          const on = rule.status === "on";
          return (
            <button
              key={rule.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(rule)}
              className={cn(
                "motion-colors inline-flex h-7 items-center gap-1 rounded-full border px-3 text-xs focus-ring",
                on
                  ? rule.strength === "must"
                    ? "border-primary text-primary"
                    : "border-dashed border-primary/60 text-primary"
                  : "border-border text-muted-foreground line-through",
              )}
            >
              {ruleLabel(rule)}
            </button>
          );
        })}
        <button
          type="button"
          aria-expanded={adding}
          onClick={() => setAdding((v) => !v)}
          className="motion-colors inline-flex h-7 items-center gap-1 rounded-full border border-dashed border-border px-3 text-xs text-muted-foreground hover:text-foreground focus-ring"
        >
          <PlusIcon className="size-3" aria-hidden />
          Add in your words
        </button>
      </div>
      {adding ? (
        <TalkBox
          profile={profile}
          compact
          autoFocus
          placeholder="e.g. prizes over £1k, nothing needing a team"
        />
      ) : null}
    </section>
  );
}
