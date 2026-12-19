"use client";

// Follow-up question card for an idea profile (at most 2 per thread). Picking
// an option saves the answer as a KnowledgeItem on the Space and leaves a
// receipt in the card.
import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { CheckIcon, LoaderIcon } from "lucide-react";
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
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import type { IdeaField } from "../schema.ts";
import type {
  IdeaQuestionToolArgs,
  IdeaQuestionToolResult,
} from "../tool-types.ts";

const ANSWER_KIND: Record<IdeaField, Schema<"KnowledgeItem">["kind"]> = {
  what: "brief",
  whoFor: "fact",
  stage: "note",
};

export const IdeaQuestionCard: ToolCallMessagePartComponent<
  IdeaQuestionToolArgs,
  IdeaQuestionToolResult
> = ({ result }) => {
  const [picked, setPicked] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!result) return null;
  const { spaceId, question } = result;
  const options = question.options.slice(0, 3);

  const choose = async (option: string) => {
    if (picked || pending) return;
    setPending(true);
    setError(null);
    const { data, error: problem } = await client.POST("/knowledge-items", {
      params: { header: { "Idempotency-Key": crypto.randomUUID() } },
      body: {
        spaceId,
        kind: ANSWER_KIND[question.id],
        scope: "space",
        scopeId: spaceId,
        text: `${question.prompt} ${option}`.slice(0, 2_000),
        source: "owner",
        evidence: option.slice(0, 500),
        isPrivate: false,
        isEstimated: false,
      },
    });
    setPending(false);
    if (!data) {
      setError(
        (problem as Problem | undefined)?.detail ??
          "We could not save that answer. Try again.",
      );
      return;
    }
    setPicked(option);
    setSaved(true);
  };

  return (
    <div className="my-2 space-y-3">
      <Card>
        <CardHeader>
          <p className="label text-muted-foreground">Quick question</p>
          <CardTitle>{question.prompt}</CardTitle>
          {saved ? (
            <CardDescription className="flex items-center gap-1.5">
              <CheckIcon className="size-4" aria-hidden />
              Saved to this Space.
            </CardDescription>
          ) : null}
        </CardHeader>
        <CardContent className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {options.map((option, index) => (
            <Button
              key={option}
              type="button"
              variant={index === 0 ? "default" : "outline"}
              className="min-h-11 rounded-full"
              disabled={picked !== null || pending}
              onClick={() => void choose(option)}
            >
              {pending ? (
                <LoaderIcon className="animate-spin" aria-hidden />
              ) : null}
              {picked === option ? <CheckIcon aria-hidden /> : null}
              {option}
              {index === 0 ? (
                <Badge variant="secondary">Recommended</Badge>
              ) : null}
            </Button>
          ))}
        </CardContent>
      </Card>
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Could not save your answer</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}
    </div>
  );
};
