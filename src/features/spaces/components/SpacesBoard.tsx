"use client";

// Board 8.0 Spaces in the Agentbase Projects pattern: page header with count,
// subtitle and primary pill, space cards with current/Demo badges and a switch
// button, and an empty state when no Space exists yet.
import {
  CheckIcon,
  FolderIcon,
  GlobeIcon,
  LoaderIcon,
  PlusIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import { isDemoSpace, SPACE_TYPE_LABEL } from "../constants.ts";
import { selectSpace } from "../lib/select-space.ts";

type Space = Schema<"Space">;

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

function SpaceCard({
  space,
  current,
  pending,
  onSwitch,
}: {
  space: Space;
  current: boolean;
  pending: boolean;
  onSwitch: () => void;
}) {
  return (
    <Card
      className={cn("h-full", current && "ring-2 ring-primary")}
      data-current={current ? "true" : undefined}
    >
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">{SPACE_TYPE_LABEL[space.type]}</Badge>
          {isDemoSpace(space.id) ? <Badge variant="outline">Demo</Badge> : null}
          {current ? (
            <Badge>
              <CheckIcon aria-hidden />
              Current
            </Badge>
          ) : null}
        </div>
        <CardTitle>
          <h2>{space.name}</h2>
        </CardTitle>
        <CardDescription>
          Created {DATE_FORMAT.format(new Date(space.createdAt))}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {space.website ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <GlobeIcon className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{space.website}</span>
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">No link added</p>
        )}
      </CardContent>
      <CardFooter>
        <Button
          type="button"
          variant={current ? "secondary" : "default"}
          className="w-full rounded-full"
          disabled={current || pending}
          aria-pressed={current}
          onClick={onSwitch}
        >
          {pending ? <LoaderIcon className="animate-spin" aria-hidden /> : null}
          {current ? "Current Space" : "Switch"}
        </Button>
      </CardFooter>
    </Card>
  );
}

export function SpacesBoard({
  spaces,
  currentSpaceId,
}: {
  spaces: Space[];
  currentSpaceId: string | null;
}) {
  const router = useRouter();
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const switchTo = async (spaceId: string) => {
    setPendingId(spaceId);
    setError(null);
    const ok = await selectSpace(spaceId);
    setPendingId(null);
    if (!ok) {
      setError("Could not switch Space. Try again.");
      return;
    }
    router.refresh();
  };

  return (
    <div className="@container mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">
            Spaces{" "}
            <span className="align-super text-sm font-normal text-muted-foreground">
              {spaces.length}
            </span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Credits are shared across Spaces.
          </p>
        </div>
        <Link
          href="/spaces/new"
          className={cn(buttonVariants({ size: "sm" }), "rounded-full")}
        >
          <PlusIcon aria-hidden />
          New Space
        </Link>
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not switch Space</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {spaces.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-muted">
            <FolderIcon className="size-5 text-muted-foreground" aria-hidden />
          </span>
          <h2 className="text-lg font-medium">No Spaces yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Add a Space to give your goals, playbooks and agents a workspace.
          </p>
          <Link
            href="/spaces/new"
            className={cn(buttonVariants({ size: "sm" }), "rounded-full")}
          >
            New Space
          </Link>
        </div>
      ) : (
        <div className="motion-stagger grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {spaces.map((space) => (
            <SpaceCard
              key={space.id}
              space={space}
              current={space.id === currentSpaceId}
              pending={pendingId === space.id}
              onSwitch={() => switchTo(space.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
