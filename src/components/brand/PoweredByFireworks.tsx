// "Powered by Fireworks Nexus": the same small credit as the home hero, for
// app pages where models are chosen or shown. Picks the wordmark for the theme.
import { cn } from "@/lib/utils";

export function PoweredByFireworks({ className }: { className?: string }) {
  return (
    <a
      href="https://fireworks.ai/"
      target="_blank"
      rel="noreferrer"
      className={cn(
        "motion-colors focus-ring inline-flex w-fit items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      Powered by
      {/* biome-ignore lint/performance/noImgElement: partner wordmark SVG */}
      <img
        src="/brand/partners/fireworks-wordmark-ink.svg"
        alt="Fireworks AI"
        width={74}
        height={12}
        className="h-2.5 w-auto dark:hidden"
      />
      {/* biome-ignore lint/performance/noImgElement: partner wordmark SVG */}
      <img
        src="/brand/partners/fireworks-wordmark-white.svg"
        alt=""
        width={74}
        height={12}
        className="hidden h-2.5 w-auto dark:inline"
      />
      <span className="font-medium text-foreground">Nexus</span>
    </a>
  );
}
