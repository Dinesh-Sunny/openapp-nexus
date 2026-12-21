// One public win post: who, where, what they said and how the claim is backed.
import { ExternalLinkIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { Schema } from "@/lib/api/index.ts";
import { CLAIM_SOURCE_LABEL } from "../lib/claims.ts";

export function WinPostCard({ post }: { post: Schema<"WinPost"> }) {
  const posted = new Date(post.postedAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });
  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        <Avatar className="size-7">
          <AvatarFallback className="text-xs">
            {post.authorHandle.replace("@", "").slice(0, 1).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-ui font-medium">
            {post.authorHandle}
          </span>
          <span className="text-xs text-muted-foreground">
            {post.platform} · {posted}
          </span>
        </div>
      </div>
      <Badge
        variant="secondary"
        className="h-auto self-start py-0.5 whitespace-normal"
      >
        {post.claimedResult}
      </Badge>
      <p className="text-sm leading-relaxed">{post.summary}</p>
      {post.evidence ? (
        <blockquote className="border-l-2 border-border pl-3 text-ui text-muted-foreground">
          &ldquo;{post.evidence.quote}&rdquo;
          <span className="block text-xs">
            Checked{" "}
            {new Date(post.evidence.fetchedAt).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
            })}
          </span>
        </blockquote>
      ) : null}
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{CLAIM_SOURCE_LABEL[post.claimSource]}</span>
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="motion-colors inline-flex items-center gap-1 hover:text-foreground focus-ring"
        >
          Open post
          <ExternalLinkIcon className="size-3" aria-hidden />
          <span className="sr-only">(opens in a new tab)</span>
        </a>
      </div>
    </article>
  );
}
