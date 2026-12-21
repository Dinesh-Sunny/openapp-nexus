// The win posts as compact rows: result first, then who, where and when.
// The proof quote and summary fold away so the list stays scannable.
import {
  BadgeCheckIcon,
  ChevronDownIcon,
  ExternalLinkIcon,
  TrophyIcon,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import type { Schema } from "@/lib/api/index.ts";
import { formatMoney } from "@/lib/money.ts";
import { cn } from "@/lib/utils";
import { CLAIM_SOURCE_LABEL } from "../../lib/claims.ts";
import type { TrendData } from "./types.ts";

const STRONG = new Set<Schema<"WinPost">["claimSource"]>([
  "official_list",
  "public_dashboard",
  "press_article",
]);

function domain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function WinRow({ post }: { post: Schema<"WinPost"> }) {
  const strong = STRONG.has(post.claimSource);
  const posted = new Date(post.postedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
  return (
    <li>
      <Collapsible>
        <div className="flex items-start gap-3 py-3">
          <span
            className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-highlight/15 text-highlight"
            aria-hidden
          >
            <TrophyIcon className="size-4" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              {post.resultValue ? (
                <span className="text-sm font-semibold tabular-nums">
                  {formatMoney(post.resultValue, { compact: true })}
                </span>
              ) : null}
              <span className="line-clamp-1 text-sm">{post.claimedResult}</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="font-medium text-foreground">
                {post.authorHandle}
              </span>
              <span aria-hidden>·</span>
              <span>{domain(post.url)}</span>
              <span aria-hidden>·</span>
              <span>{posted}</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5",
                  strong ? "bg-primary/10 text-primary" : "bg-muted",
                )}
              >
                {strong ? (
                  <BadgeCheckIcon className="size-3" aria-hidden />
                ) : null}
                {CLAIM_SOURCE_LABEL[post.claimSource]}
              </span>
            </div>
          </div>
          <CollapsibleTrigger
            aria-label="Show details"
            className="motion-colors group flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-ring"
          >
            <ChevronDownIcon
              className="motion-colors size-4 group-data-panel-open:rotate-180"
              aria-hidden
            />
          </CollapsibleTrigger>
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open the post by ${post.authorHandle} (opens in a new tab)`}
            className="motion-colors flex size-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground focus-ring"
          >
            <ExternalLinkIcon className="size-4" aria-hidden />
          </a>
        </div>
        <CollapsibleContent className="flex flex-col gap-2 pb-3 pl-12 text-sm text-muted-foreground">
          <p className="leading-relaxed">{post.summary}</p>
          {post.evidence ? (
            <blockquote className="border-l-2 border-primary pl-3 text-foreground">
              &ldquo;{post.evidence.quote}&rdquo;
            </blockquote>
          ) : null}
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

export function WinList({ data, limit }: { data: TrendData; limit?: number }) {
  const posts = [...data.posts]
    .sort((a, b) => b.postedAt.localeCompare(a.postedAt))
    .slice(0, limit);
  if (posts.length === 0) return null;
  return (
    <ul className="divide-y divide-border">
      {posts.map((post) => (
        <WinRow key={post.id} post={post} />
      ))}
    </ul>
  );
}
