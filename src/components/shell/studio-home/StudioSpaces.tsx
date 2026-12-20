"use client";

// Studio home "Spaces" row (Recraft's Projects row): title with add button,
// View all link, and up to four Space cards; clicking a card makes it current.
import { ChevronRightIcon, PlusIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SpaceTile, selectSpace } from "@/features/spaces/client";
import { useWorkspace } from "../workspace-context";

const MAX_CARDS = 4;

export function StudioSpaces() {
  const { spaces, spaceId } = useWorkspace();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Current Space first, then the rest in list order.
  const ordered = [...spaces].sort(
    (a, b) => Number(b.id === spaceId) - Number(a.id === spaceId),
  );
  const shown = ordered.slice(0, MAX_CARDS);

  const choose = async (id: string) => {
    if (pending || id === spaceId) return;
    setPending(id);
    setError(null);
    const ok = await selectSpace(id);
    setPending(null);
    if (!ok) setError("Could not switch Space. Try again.");
  };

  return (
    <section aria-labelledby="studio-spaces" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <h2 id="studio-spaces" className="text-base font-medium">
            Spaces
          </h2>
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full"
            aria-label="Add a Space"
            nativeButton={false}
            render={<Link href="/spaces/new" />}
          >
            <PlusIcon aria-hidden />
          </Button>
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="gap-1 rounded-full text-ui text-muted-foreground"
          nativeButton={false}
          render={<Link href="/spaces" />}
        >
          View all
          <ChevronRightIcon aria-hidden />
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-4">
        {shown.map((space) => (
          <SpaceTile
            key={space.id}
            space={space}
            current={space.id === spaceId}
            busy={pending !== null}
            onSelect={() => choose(space.id)}
          />
        ))}
        {shown.length < MAX_CARDS ? (
          <Button
            variant="ghost"
            nativeButton={false}
            render={<Link href="/spaces/new" />}
            className="group motion-lift h-auto flex-col items-stretch gap-2 rounded-xl p-0 text-left hover:bg-transparent dark:hover:bg-transparent"
          >
            <span className="motion-colors flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border text-muted-foreground group-hover:border-ring group-hover:text-foreground">
              <PlusIcon aria-hidden />
              <span className="text-ui">Add a Space</span>
            </span>
            <span className="px-0.5 text-xs font-normal text-muted-foreground">
              A business, app or you as a creator
            </span>
          </Button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
