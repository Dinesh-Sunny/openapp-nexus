// Shared screen states so every list says the same thing the same way:
// a skeleton while loading, a calm empty state, an error with a retry.
import type { ReactNode } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function ListSkeleton({
  rows = 3,
  className,
  rowClassName = "h-24 rounded-2xl",
  label = "Loading",
}: {
  rows?: number;
  className?: string;
  /** Size and shape of one placeholder: match the real card or row. */
  rowClassName?: string;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn("grid gap-3", className)}
    >
      {Array.from({ length: rows }, (_, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders.
        <Skeleton key={index} className={rowClassName} />
      ))}
    </div>
  );
}

/** Rows inside one bordered card: the shape of every table and list page. */
export function TableSkeleton({
  rows = 6,
  label = "Loading",
  rowClassName = "h-14",
  header = true,
  className,
}: {
  rows?: number;
  label?: string;
  rowClassName?: string;
  header?: boolean;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card",
        className,
      )}
    >
      {header ? (
        <div className="border-b border-border px-4 py-3">
          <Skeleton className="h-3 w-1/3" />
        </div>
      ) : null}
      {Array.from({ length: rows }, (_, index) => (
        <div
          // biome-ignore lint/suspicious/noArrayIndexKey: static placeholders.
          key={index}
          className={cn(
            "flex items-center gap-3 border-b border-border px-4 last:border-b-0",
            rowClassName,
          )}
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
          <Skeleton className="h-3.5 w-16" />
        </div>
      ))}
    </div>
  );
}

/** A detail page: title, meta line, then the main card and the next one. */
export function DetailSkeleton({
  label = "Loading",
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label}
      className={cn("flex flex-col gap-4", className)}
    >
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
      </div>
      <Skeleton className="h-36 w-full rounded-2xl" />
      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="motion-fade flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
      {icon ? (
        <span className="mb-1 text-muted-foreground" aria-hidden>
          {icon}
        </span>
      ) : null}
      <p className="text-sm font-medium">{title}</p>
      {description ? (
        <p className="max-w-sm text-ui text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  // Signed out is not an error: say what to do instead of "went wrong".
  if (/^sign in/i.test(message))
    return (
      <Alert className="motion-fade">
        <AlertTitle>Sign in to continue</AlertTitle>
        <AlertDescription>
          {message} Use Sign in at the bottom of the sidebar - no password, we
          email you a code, and new accounts start with 1,000 free credits.
        </AlertDescription>
      </Alert>
    );
  return (
    <Alert variant="destructive" className="motion-fade">
      <AlertTitle>Something went wrong</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
        <span>{message}</span>
        {onRetry ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>
            Try again
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
