"use client";

// Card for a Space the resolver created: "New Space: <name>" with inline
// Rename (updateSpace PATCH with If-Match) and Undo (archiveSpace, then switch
// back to the previous Space).
import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { CheckIcon, LoaderIcon, PencilIcon, RotateCcwIcon } from "lucide-react";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { SPACE_CHANGED_EVENT } from "@/lib/workspace-events";
import { selectSpace } from "../../spaces/client.ts";
import { SPACE_TYPE_LABEL } from "../../spaces/constants.ts";
import type { SpaceCardToolArgs, SpaceCardToolResult } from "../tool-types.ts";

export const NewSpaceCard: ToolCallMessagePartComponent<
  SpaceCardToolArgs,
  SpaceCardToolResult
> = ({ result }) => {
  const [space, setSpace] = useState<Schema<"Space"> | null>(
    result?.space ?? null,
  );
  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState(result?.space?.name ?? "");
  const [pending, setPending] = useState<"rename" | "undo" | null>(null);
  const [archived, setArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!space || !result) return null;

  const announce = () => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent(SPACE_CHANGED_EVENT, {
          detail: { spaceId: space.id },
        }),
      );
    }
  };

  const saveRename = async () => {
    const name = nameInput.trim();
    if (!name || name === space.name) {
      setRenaming(false);
      return;
    }
    setPending("rename");
    setError(null);
    const { data, error: problem } = await client.PATCH("/spaces/{spaceId}", {
      params: {
        path: { spaceId: space.id },
        header: { "If-Match": space.etag },
      },
      body: { name },
    });
    setPending(null);
    if (!data) {
      setError(
        (problem as Problem | undefined)?.detail ??
          "We could not rename that Space. Try again.",
      );
      return;
    }
    setSpace(data);
    setNameInput(data.name);
    setRenaming(false);
    announce();
  };

  const undo = async () => {
    setPending("undo");
    setError(null);
    const { data, error: problem } = await client.POST(
      "/spaces/{spaceId}/archive",
      {
        params: {
          path: { spaceId: space.id },
          header: { "If-Match": space.etag },
        },
      },
    );
    if (!data) {
      setPending(null);
      setError(
        (problem as Problem | undefined)?.detail ??
          "We could not undo that Space. Try again.",
      );
      return;
    }
    setArchived(true);
    if (result.previousSpaceId) {
      const switched = await selectSpace(result.previousSpaceId);
      if (!switched) {
        setPending(null);
        setError(
          "Space archived, but we could not switch back. Pick a Space on the Spaces page.",
        );
        return;
      }
    } else {
      announce();
    }
    setPending(null);
  };

  return (
    <div className="my-2 space-y-3">
      <Card>
        <CardHeader>
          <p className="label text-muted-foreground">New Space</p>
          {renaming ? (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={nameInput}
                onChange={(event) => setNameInput(event.target.value)}
                maxLength={120}
                aria-label="Space name"
                className="max-w-xs"
              />
              <Button
                type="button"
                size="sm"
                className="rounded-full"
                disabled={pending === "rename"}
                onClick={() => void saveRename()}
              >
                {pending === "rename" ? (
                  <LoaderIcon className="animate-spin" aria-hidden />
                ) : (
                  <CheckIcon aria-hidden />
                )}
                Save
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="rounded-full"
                disabled={pending === "rename"}
                onClick={() => {
                  setNameInput(space.name);
                  setRenaming(false);
                }}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <CardTitle>
              New Space: <span data-testid="new-space-name">{space.name}</span>
            </CardTitle>
          )}
          <CardDescription className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{SPACE_TYPE_LABEL[space.type]}</Badge>
            {result.oneLine ? <span>{result.oneLine}</span> : null}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {archived ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <RotateCcwIcon className="size-4" aria-hidden />
              Undone.{" "}
              {result.previousSpaceId ? "Switched back." : "Space archived."}
            </p>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="rounded-full"
                disabled={pending !== null}
                onClick={() => setRenaming(true)}
              >
                <PencilIcon aria-hidden />
                Rename
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="rounded-full"
                disabled={pending !== null}
                onClick={() => void undo()}
              >
                {pending === "undo" ? (
                  <LoaderIcon className="animate-spin" aria-hidden />
                ) : (
                  <RotateCcwIcon aria-hidden />
                )}
                Undo
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not update the Space</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
};
