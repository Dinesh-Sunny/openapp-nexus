"use client";

import type { SourceMessagePartComponent } from "@assistant-ui/react";
import { cva, type VariantProps } from "class-variance-authority";
import { FileTextIcon } from "lucide-react";
import {
  type ComponentProps,
  forwardRef,
  memo,
  useCallback,
  useState,
} from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { hostOf, safeHref } from "../utils/href";

const sourceVariants = cva(
  "inline-flex items-center justify-center gap-1 rounded-md text-xs font-medium transition-colors motion-reduce:transition-none [&_svg]:size-3 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        outline:
          "border-input text-muted-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground border bg-transparent",
        secondary:
          "bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/80",
        muted:
          "bg-muted text-muted-foreground [a&]:hover:bg-muted/80 [a&]:hover:text-foreground",
        ghost:
          "text-muted-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground bg-transparent",
        info: "bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/80",
        warning: "bg-ash text-ink [a&]:hover:bg-ash/80",
        success: "bg-muted text-foreground [a&]:hover:bg-muted/80",
        destructive:
          "bg-destructive text-destructive-foreground [a&]:hover:bg-destructive/80",
      },
      size: {
        sm: "px-1.5 py-0.5",
        default: "px-2 py-1",
        lg: "px-2.5 py-1.5 text-sm",
      },
    },
    defaultVariants: {
      variant: "outline",
      size: "default",
    },
  },
);

/**
 * Favicons from DuckDuckGo's icon service. Not used by default: each lookup
 * sends the cited domain to DuckDuckGo. Pass it as `faviconUrl` to opt in.
 */
export const duckDuckGoFaviconUrl = (domain: string) =>
  `https://icons.duckduckgo.com/ip3/${encodeURIComponent(domain)}.ico`;

const SourceIcon = forwardRef<
  HTMLSpanElement,
  ComponentProps<"span"> & {
    url: string;
    /**
     * Resolves a domain to its favicon URL. Without it the icon is the
     * domain initial and nothing is fetched.
     */
    faviconUrl?: ((domain: string) => string) | undefined;
  }
>(function SourceIcon({ url, className, faviconUrl, ...props }, ref) {
  const domain = hostOf(url);
  const src =
    domain === undefined || faviconUrl === undefined
      ? undefined
      : faviconUrl(domain);
  const [errorSrc, setErrorSrc] = useState<string | undefined>(undefined);
  const hasError = src === undefined || errorSrc === src;
  const imageRef = useCallback(
    (el: HTMLImageElement | null) => {
      // A server-rendered image that fails before hydration never fires onError.
      if (el?.complete && el.naturalWidth === 0) setErrorSrc(src);
      if (typeof ref === "function") return ref(el);
      if (ref) ref.current = el;
    },
    [ref, src],
  );

  if (hasError) {
    return (
      <span
        ref={ref}
        aria-hidden
        data-slot="source-icon-fallback"
        className={cn(
          "bg-muted flex size-3 shrink-0 items-center justify-center rounded-sm text-xs font-medium",
          className,
        )}
        {...props}
      >
        {domain?.charAt(0).toUpperCase() || "?"}
      </span>
    );
  }

  return (
    // A picture wrapper marks a deliberate native img for the Next.js lint, because
    // next/image needs per-host config for runtime URLs and only exists in Next.js.
    <picture className="contents">
      <img
        data-slot="source-icon"
        src={src}
        alt=""
        className={cn("size-3 shrink-0 rounded-sm", className)}
        onError={() => setErrorSrc(src)}
        {...(props as ComponentProps<"img">)}
        ref={imageRef}
      />
    </picture>
  );
});

function SourceTitle({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="source-title"
      className={cn("max-w-37.5 truncate", className)}
      {...props}
    />
  );
}

function DocumentSourceIcon({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="source-document-icon"
      className={cn(
        "text-muted-foreground flex size-3 shrink-0 items-center justify-center",
        className,
      )}
      {...props}
    >
      <FileTextIcon className="size-3" />
    </span>
  );
}

export type SourceProps = ComponentProps<"a"> &
  VariantProps<typeof sourceVariants>;

function Source({
  className,
  variant,
  size,
  target = "_blank",
  rel = "noopener noreferrer",
  ...props
}: SourceProps) {
  return (
    <a
      data-slot="source"
      className={cn(
        sourceVariants({ variant, size }),
        "focus-visible:border-ring focus-visible:ring-ring/50 outline-none focus-visible:ring-1",
        className,
      )}
      target={target}
      rel={rel}
      {...props}
    />
  );
}

const SourcesImpl: SourceMessagePartComponent = (part) => {
  // History from storage can carry fields of the wrong type; only strings
  // are rendered.
  const title =
    typeof part.title === "string" && part.title.trim()
      ? part.title
      : undefined;
  if (part.sourceType === "url" && typeof part.url === "string" && part.url) {
    const href = safeHref(part.url);
    const domain = hostOf(part.url);
    const displayTitle = title || domain || part.url;
    const content = (
      <>
        <SourceIcon url={part.url} />
        <SourceTitle>{displayTitle}</SourceTitle>
      </>
    );

    return href ? (
      <Source href={href}>{content}</Source>
    ) : (
      <span
        data-slot="source"
        className={cn(sourceVariants(), "cursor-default")}
      >
        {content}
      </span>
    );
  }

  if (part.sourceType === "document") {
    return (
      <Badge
        variant="secondary"
        className="focus-visible:border-ring focus-visible:ring-ring/50 outline-none focus-visible:ring-1"
      >
        <span data-slot="source" className="inline-flex items-center gap-1.5">
          <DocumentSourceIcon />
          {title && <SourceTitle>{title}</SourceTitle>}
        </span>
      </Badge>
    );
  }

  return null;
};

const Sources = memo(SourcesImpl) as unknown as SourceMessagePartComponent & {
  Root: typeof Source;
  Icon: typeof SourceIcon;
  Title: typeof SourceTitle;
};

Sources.displayName = "Sources";
Sources.Root = Source;
Sources.Icon = SourceIcon;
Sources.Title = SourceTitle;

export { Source, SourceIcon, Sources, SourceTitle, sourceVariants };
