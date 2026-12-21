// Status pill plus the one reason that matters, for cards and rows.
import {
  BadgeCheckIcon,
  CircleHelpIcon,
  CircleSlashIcon,
  ListFilterIcon,
  StepForwardIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  FIT_STATUS,
  type Fit,
  type FitStatus,
  headline,
} from "../lib/eligibility.ts";

export const FIT_TONE = {
  qualify: "bg-primary/10 text-primary",
  unknown: "bg-muted text-foreground",
  almost: "bg-highlight/15 text-highlight",
  rules: "bg-muted text-muted-foreground",
  blocked: "bg-destructive/10 text-destructive",
} as const satisfies Record<FitStatus, string>;

export const FIT_ICON = {
  qualify: BadgeCheckIcon,
  unknown: CircleHelpIcon,
  almost: StepForwardIcon,
  rules: ListFilterIcon,
  blocked: CircleSlashIcon,
} as const satisfies Record<FitStatus, typeof BadgeCheckIcon>;

export function FitPill({
  status,
  className,
}: {
  status: FitStatus;
  className?: string;
}) {
  const Icon = FIT_ICON[status];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
        FIT_TONE[status],
        className,
      )}
    >
      <Icon className="size-3" aria-hidden />
      {FIT_STATUS[status].short}
    </span>
  );
}

/** Pill + "why" + "what would change it", in one line. */
export function FitLine({ fit }: { fit: Fit }) {
  const top = headline(fit);
  // When you qualify, say something useful: a note about who wins, else a
  // short "fits" line (a passed rule's own label would read like a warning).
  const note = fit.checks.find((c) => c.state === "note");
  const why =
    fit.status === "qualify"
      ? (note?.label ??
        (fit.checks.some((c) => c.state === "met")
          ? "Fits your rules"
          : "Matches your profile"))
      : top?.label;
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs">
      <FitPill status={fit.status} />
      {why ? (
        <span className="truncate text-muted-foreground">{why}</span>
      ) : null}
      {fit.status !== "qualify" && fit.status !== "blocked" && top?.fix ? (
        <span className="truncate font-medium">→ {top.fix}</span>
      ) : null}
    </span>
  );
}
