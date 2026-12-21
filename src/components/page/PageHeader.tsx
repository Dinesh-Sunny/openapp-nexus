// One page header for every screen: who/what this page is on the left (title,
// an optional count and badge, one line of help), the page's own actions on
// the right. Stacks on narrow screens. Put a StageBar or back link above it.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  count,
  badge,
  description,
  actions,
  className,
}: {
  title: ReactNode;
  /** A number beside the title, e.g. how many Spaces. */
  count?: number;
  /** A small chip beside the title, e.g. "Demo". */
  badge?: ReactNode;
  description?: ReactNode;
  /** Buttons, search or sort for this page. */
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "flex flex-col gap-3 @3xl:flex-row @3xl:items-end @3xl:justify-between",
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <h1 className="text-2xl font-medium tracking-tight text-balance">
            {title}
          </h1>
          {count !== undefined ? (
            <span className="text-base text-muted-foreground tabular-nums">
              {count}
            </span>
          ) : null}
          {badge}
        </div>
        {description ? (
          <p className="max-w-prose text-sm text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
        </div>
      ) : null}
    </header>
  );
}
