"use client";

// Sidebar Space switcher (board 8.0 sidebar header): shows the current Space
// name and lists every Space, Demo labelled, with a check on the current one.
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  FolderIcon,
  PlusIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Schema } from "@/lib/api/index.ts";
import { isDemoSpace, SPACE_TYPE_LABEL } from "../constants.ts";
import { selectSpace } from "../lib/select-space.ts";

type Space = Schema<"Space">;

export function SpaceSwitcher({
  spaces,
  currentSpaceId,
  variant = "card",
}: {
  spaces: Space[];
  currentSpaceId: string | null;
  /** "plain": name + chevron only (Studio sidebar header). */
  variant?: "card" | "plain";
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = spaces.find((space) => space.id === currentSpaceId) ?? null;

  const switchTo = async (spaceId: string) => {
    if (pending || spaceId === currentSpaceId) return;
    setPending(true);
    setError(null);
    const ok = await selectSpace(spaceId);
    setPending(false);
    if (!ok) setError("Could not switch Space. Try again.");
  };

  return (
    <div className="space-y-1">
      <DropdownMenu>
        {variant === "plain" ? (
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                className="h-8 max-w-full justify-start gap-1 rounded-xl px-2.5 text-left text-sm font-medium"
                aria-label="Switch Space"
                disabled={pending}
              />
            }
          >
            <span className="truncate">{current?.name ?? "No Space yet"}</span>
            <ChevronDownIcon
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
          </DropdownMenuTrigger>
        ) : (
          <DropdownMenuTrigger
            render={
              <Button
                variant="outline"
                className="h-auto w-full justify-start gap-2 rounded-lg px-2 py-2 text-left"
                aria-label="Switch Space"
                disabled={pending}
              />
            }
          >
            <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted">
              <FolderIcon className="size-4" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">
                {current?.name ?? "No Space yet"}
              </span>
              <span className="block truncate text-xs text-muted-foreground">
                {current
                  ? isDemoSpace(current.id)
                    ? "Demo"
                    : SPACE_TYPE_LABEL[current.type]
                  : "Add a Space"}
              </span>
            </span>
            <ChevronsUpDownIcon
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
          </DropdownMenuTrigger>
        )}
        <DropdownMenuContent align="start" className="min-w-56">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Spaces</DropdownMenuLabel>
            {spaces.map((space) => {
              const selected = space.id === currentSpaceId;
              return (
                <DropdownMenuItem
                  key={space.id}
                  onClick={() => switchTo(space.id)}
                >
                  <FolderIcon aria-hidden />
                  <span className="min-w-0 flex-1 truncate">{space.name}</span>
                  {isDemoSpace(space.id) ? (
                    <span className="text-xs text-muted-foreground">Demo</span>
                  ) : null}
                  {selected ? (
                    <>
                      <CheckIcon aria-hidden />
                      <span className="sr-only">Current</span>
                    </>
                  ) : null}
                </DropdownMenuItem>
              );
            })}
            {spaces.length === 0 ? (
              <DropdownMenuItem disabled>No Spaces yet</DropdownMenuItem>
            ) : null}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem render={<Link href="/spaces/new" />}>
            <PlusIcon aria-hidden />
            Add a Space
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {error ? (
        <p role="alert" className="px-1 text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
