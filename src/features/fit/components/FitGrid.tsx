// Tiles of everything checked, in the chosen tab. Flat cards, same language as
// Explore: what it is, the title, then value, fit and source. 24 at a time.
import { CalendarClockIcon, FlameIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState } from "react";
import { SourceLink } from "@/components/page/SourceLink";
import { Button } from "@/components/ui/button";
import { formatMoney } from "../../../lib/money.ts";
import { type Fit, headline } from "../lib/eligibility.ts";
import { FitPill } from "./FitBadge.tsx";

export type FitTile = {
  id: string;
  href: string;
  type: "trend" | "open";
  title: string;
  value?: { amount: number; currency: string };
  meta?: string;
  /** Official page, for opportunities. */
  source?: string;
  fit: Fit;
};

const PAGE = 24;

function why(fit: Fit): string | undefined {
  if (fit.status === "qualify")
    return fit.checks.find((c) => c.state === "note")?.label;
  const top = headline(fit);
  if (!top) return undefined;
  return top.fix && fit.status !== "blocked"
    ? `${top.label} → ${top.fix}`
    : top.label;
}

export function FitGrid({ tiles }: { tiles: FitTile[] }) {
  const [shown, setShown] = useState(PAGE);
  const visible = tiles.slice(0, shown);
  return (
    <div className="flex flex-col gap-4">
      <ul className="motion-stagger grid grid-cols-1 gap-3 @xl:grid-cols-2 @5xl:grid-cols-3">
        {visible.map((tile) => {
          const reason = why(tile.fit);
          const Icon = tile.type === "trend" ? FlameIcon : CalendarClockIcon;
          return (
            <li key={`${tile.type}-${tile.id}`} className="min-w-0">
              <div className="group motion-lift relative flex h-full min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4 hover:border-primary/40">
                <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className={
                      tile.type === "trend"
                        ? "flex size-7 shrink-0 items-center justify-center rounded-lg bg-highlight/10 text-highlight"
                        : "flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"
                    }
                  >
                    <Icon className="size-3.5" aria-hidden />
                  </span>
                  <span className="truncate">
                    {tile.meta ?? (tile.type === "trend" ? "Trend" : "Open")}
                  </span>
                </span>
                <Link
                  href={tile.href as Route}
                  className="line-clamp-2 text-sm leading-snug font-medium break-words after:absolute after:inset-0 after:rounded-2xl focus-ring"
                >
                  {tile.title}
                </Link>
                {reason ? (
                  <span className="line-clamp-1 text-xs text-muted-foreground">
                    {reason}
                  </span>
                ) : null}
                <span className="mt-auto flex items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="truncate text-base font-semibold tracking-tight tabular-nums">
                    {tile.value
                      ? formatMoney(tile.value, { compact: true })
                      : tile.type === "trend"
                        ? "Trend"
                        : ""}
                  </span>
                  <span className="flex shrink-0 items-center gap-1.5">
                    <FitPill status={tile.fit.status} />
                    <SourceLink
                      url={tile.source}
                      className="relative z-10 -my-1"
                    />
                  </span>
                </span>
              </div>
            </li>
          );
        })}
      </ul>
      {tiles.length > shown ? (
        <Button
          variant="outline"
          className="h-11 self-center rounded-full px-5"
          onClick={() => setShown((n) => n + PAGE)}
        >
          Show {Math.min(PAGE, tiles.length - shown)} more
          <span className="text-muted-foreground tabular-nums">
            of {tiles.length - shown}
          </span>
        </Button>
      ) : null}
    </div>
  );
}
