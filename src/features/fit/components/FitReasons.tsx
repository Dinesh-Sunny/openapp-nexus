"use client";

// How this item fits you: status, every reason as a chip (met, missing with
// the fix, outside a rule, to check), and a link to change your fit.
import {
  CheckIcon,
  CircleHelpIcon,
  InfoIcon,
  ListFilterIcon,
  ScaleIcon,
  StepForwardIcon,
  XIcon,
} from "lucide-react";
import Link from "next/link";
import {
  type Fit,
  FitPill,
  hasProfile,
  useFitProfile,
} from "@/features/fit/client";
import { cn } from "@/lib/utils";

const CHIP = {
  met: { icon: CheckIcon, tone: "text-primary" },
  gap: { icon: StepForwardIcon, tone: "text-highlight" },
  rule: { icon: ListFilterIcon, tone: "text-muted-foreground" },
  blocker: { icon: XIcon, tone: "text-destructive" },
  check: { icon: CircleHelpIcon, tone: "text-muted-foreground" },
  note: { icon: InfoIcon, tone: "text-muted-foreground" },
  prefer: { icon: ScaleIcon, tone: "text-muted-foreground" },
} as const;

export function FitReasons({ fit }: { fit: Fit }) {
  const { profile } = useFitProfile();
  if (!hasProfile(profile)) {
    return (
      <Link
        href="/fit"
        className="motion-colors flex items-center gap-2 self-start rounded-full bg-muted/60 px-3 py-1.5 text-ui hover:bg-muted focus-ring"
      >
        <ScaleIcon className="size-3.5 text-primary" aria-hidden />
        Check if you qualify
      </Link>
    );
  }
  return (
    <section
      aria-label="How you match"
      className="flex flex-wrap items-center gap-2"
    >
      <FitPill status={fit.status} className="text-ui" />
      {fit.checks.map((check, index) => {
        const { icon: Icon, tone } = CHIP[check.state];
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: checks have no id and keep their order.
            key={index}
            className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs"
          >
            <Icon className={cn("size-3", tone)} aria-hidden />
            <span>{check.label}</span>
            {check.fix && check.state !== "met" ? (
              <span className="font-medium">→ {check.fix}</span>
            ) : null}
          </span>
        );
      })}
      <Link
        href="/fit"
        className="text-xs text-primary hover:underline focus-ring"
      >
        Edit profile
      </Link>
    </section>
  );
}
