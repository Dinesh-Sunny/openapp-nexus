// A light section: small heading row and content, no box of its own.
// Parents decide whether sections sit in a shared strip or on the page.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Panel({
  icon,
  title,
  caption,
  action,
  className,
  children,
}: {
  icon: ReactNode;
  title: string;
  caption?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const id = `panel-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
  return (
    <section
      aria-labelledby={id}
      className={cn("flex min-w-0 flex-col gap-3", className)}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="text-primary" aria-hidden>
            {icon}
          </span>
          <h2 id={id} className="truncate text-sm font-medium">
            {title}
          </h2>
          {caption ? (
            <span className="truncate text-xs text-muted-foreground">
              · {caption}
            </span>
          ) : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
