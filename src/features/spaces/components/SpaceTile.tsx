"use client";

// Compact Space tile used on the Studio home Spaces row.
import { FolderIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import { isDemoSpace, SPACE_TYPE_LABEL } from "../constants.ts";

type Space = Schema<"Space">;

export function SpaceTile({
  space,
  current,
  busy,
  onSelect,
}: {
  space: Space;
  current: boolean;
  busy: boolean;
  onSelect: () => void;
}) {
  return (
    <Button
      variant="ghost"
      onClick={onSelect}
      aria-disabled={busy}
      aria-pressed={current}
      className="group motion-lift h-auto flex-col items-stretch gap-2 rounded-xl p-0 text-left hover:bg-transparent aria-disabled:opacity-60 dark:hover:bg-transparent"
    >
      <span
        className={cn(
          "motion-colors flex aspect-video w-full items-center justify-center rounded-xl border bg-card group-hover:border-ring",
          current ? "border-primary" : "border-border",
        )}
      >
        <span className="flex size-10 items-center justify-center rounded-xl bg-muted text-base font-medium text-muted-foreground">
          {space.name.trim().charAt(0).toUpperCase() || (
            <FolderIcon aria-hidden />
          )}
        </span>
      </span>
      <span className="flex min-w-0 items-center justify-between gap-2 px-0.5">
        <span className="min-w-0">
          <span className="block truncate text-ui font-medium">
            {space.name}
          </span>
          <span className="block truncate text-xs font-normal text-muted-foreground">
            {isDemoSpace(space.id) ? "Demo" : SPACE_TYPE_LABEL[space.type]}
          </span>
        </span>
        {current ? <Badge>Current</Badge> : null}
      </span>
    </Button>
  );
}
