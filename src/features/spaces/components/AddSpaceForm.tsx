"use client";

// Board 8.1 Add a Space: pick what it is, then paste a link (same profile read
// flow as Home, which creates and selects the Space) or enter a name only
// (contract createSpace). The new Space becomes current either way.
import { AlertCircleIcon, LoaderIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  findLink,
  INITIAL_READ_LINK_STATE,
  type ReadLinkState,
  readLinkStream,
} from "@/features/profile/client";
import { client } from "@/lib/api/client";
import type { Problem } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import {
  SPACE_TYPE_CHOICE_LABEL,
  SPACE_TYPES,
  type SpaceType,
} from "../constants.ts";
import { selectSpace } from "../lib/select-space.ts";

type Phase = "idle" | "working";

function lastStepLabel(state: ReadLinkState): string {
  const latest = state.steps.at(-1);
  return latest?.label ?? "Reading the page";
}

/** Only same-site paths are followed after creating a Space. */
function safeNext(value: string | null): string {
  return value?.startsWith("/") && !value.startsWith("//") ? value : "/studio";
}

export function AddSpaceForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const [type, setType] = useState<SpaceType>("business");
  const [value, setValue] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [readState, setReadState] = useState<ReadLinkState | null>(null);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const input = value.trim();
    if (!input) {
      setError("Enter a name or a link.");
      return;
    }
    setError(null);
    setPhase("working");
    const link = findLink(input);
    try {
      if (link) {
        let state: ReadLinkState = { ...INITIAL_READ_LINK_STATE };
        setReadState(state);
        for await (const next of readLinkStream(link)) {
          state = next;
          setReadState(state);
        }
        if (state.phase === "error" || !state.result) {
          setError(
            state.error?.message ?? "We could not read that link. Try again.",
          );
          setPhase("idle");
          return;
        }
        await selectSpace(state.result.spaceId);
      } else {
        const { data, error: problem } = await client.POST("/spaces", {
          params: { header: { "Idempotency-Key": crypto.randomUUID() } },
          body: { name: input, type },
        });
        if (!data) {
          setError(
            (problem as Problem | undefined)?.detail ??
              "We could not create that Space. Try again.",
          );
          setPhase("idle");
          return;
        }
        await selectSpace(data.id);
      }
      router.push(next as Route);
      router.refresh();
    } catch (caught) {
      console.error("[spaces] add failed:", caught);
      setError("Something went wrong. Try again.");
      setPhase("idle");
    }
  };

  const working = phase === "working";

  return (
    <div className="@container mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-10 @3xl:px-8">
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">
          <Link href="/spaces" className="hover:text-foreground">
            Spaces
          </Link>{" "}
          › Add a Space
        </p>
        <h1 className="text-2xl font-medium tracking-tight">Add a Space</h1>
        <p className="text-sm text-muted-foreground">
          Setup is free. A Space is your business, app or you.
        </p>
      </div>

      <form className="flex flex-col gap-6" onSubmit={submit}>
        <fieldset className="border-0 p-0" disabled={working}>
          <legend className="mb-2 text-base font-semibold">What is it?</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {SPACE_TYPES.map((option) => (
              <label
                key={option}
                className="flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 text-sm has-checked:border-primary has-checked:ring-2 has-checked:ring-primary"
              >
                <input
                  type="radio"
                  name="space-type"
                  value={option}
                  checked={type === option}
                  onChange={() => setType(option)}
                  className="size-4 accent-primary"
                />
                <span>{SPACE_TYPE_CHOICE_LABEL[option]}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label htmlFor="space-input" className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Name or link</span>
          <Input
            id="space-input"
            name="space-input"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="For example: yourapp.com or @yourhandle"
            autoComplete="off"
            disabled={working}
          />
          <span className="text-xs text-muted-foreground">
            Paste a link to read the business profile, or enter a name to set up
            the Space first.
          </span>
        </label>

        {error ? (
          <Alert variant="destructive">
            <AlertCircleIcon aria-hidden />
            <AlertTitle>We could not add that Space</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        {working && readState ? (
          <p
            role="status"
            aria-live="polite"
            className="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <LoaderIcon className="size-4 animate-spin" aria-hidden />
            <span className="shimmer">{lastStepLabel(readState)}</span>
          </p>
        ) : null}

        <div className="flex items-center gap-3">
          <Button type="submit" disabled={working}>
            {working ? (
              <LoaderIcon className="animate-spin" aria-hidden />
            ) : null}
            Continue
          </Button>
          <Link
            href={(next === "/studio" ? "/spaces" : next) as Route}
            className={cn(buttonVariants({ variant: "ghost" }))}
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
