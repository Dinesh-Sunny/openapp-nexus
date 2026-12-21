// Where a fact came from, always in the same place and the same look: the
// link icon on cards and rows (host on hover), or a labelled link on a
// detail page. Opens in a new tab.
// Use it on every card, row and page that shows outside data.
import { ExternalLinkIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function sourceHost(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

export function SourceLink({
  url,
  label,
  checkedOn,
  className,
  /** Inside another link (a card): render text only, the card opens it. */
  plain,
}: {
  url: string | undefined | null;
  label?: string;
  checkedOn?: string;
  className?: string;
  plain?: boolean;
}) {
  if (!url) return null;
  const host = sourceHost(url);
  if (!host) return null;
  const when = checkedOn
    ? new Date(checkedOn).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      })
    : null;
  const body = (
    <>
      <ExternalLinkIcon className="size-3 shrink-0" aria-hidden />
      <span className="truncate">{label}</span>
      {when ? (
        <span className="shrink-0 text-muted-foreground">· checked {when}</span>
      ) : null}
    </>
  );
  // No label: just the link icon (cards and rows). The host shows on hover.
  if (!label) {
    const iconLook = cn(
      "motion-colors inline-flex size-8 pointer-coarse:size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-primary focus-ring",
      className,
    );
    const icon = <ExternalLinkIcon className="size-4" aria-hidden />;
    if (plain) return <span className={iconLook}>{icon}</span>;
    return (
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        title={`Source: ${host}${when ? `, checked ${when}` : ""}`}
        aria-label={`Source: ${host} (opens in a new tab)`}
        className={iconLook}
      >
        {icon}
      </a>
    );
  }
  const look = cn(
    "inline-flex min-w-0 max-w-full items-center gap-1 text-xs",
    className,
  );
  if (plain) return <span className={look}>{body}</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={url}
      className={cn(
        look,
        "motion-colors rounded-sm text-primary underline-offset-2 hover:underline focus-ring",
      )}
    >
      {body}
      <span className="sr-only">(opens in a new tab)</span>
    </a>
  );
}
