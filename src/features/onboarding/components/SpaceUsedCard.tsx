"use client";

// Small line shown when the resolver routes a first message into an existing
// Space: "Using Space: X · Change" with Change linking to /spaces.
import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import Link from "next/link";
import type { SpaceCardToolArgs, SpaceCardToolResult } from "../tool-types.ts";

export const SpaceUsedCard: ToolCallMessagePartComponent<
  SpaceCardToolArgs,
  SpaceCardToolResult
> = ({ result }) => {
  if (!result?.space) return null;
  return (
    <p className="my-2 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
      Using Space:{" "}
      <span className="font-medium text-foreground">{result.space.name}</span>
      {" · "}
      <Link
        href="/spaces"
        className="underline underline-offset-4 hover:text-foreground"
      >
        Change
      </Link>
    </p>
  );
};
