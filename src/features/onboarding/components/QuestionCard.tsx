"use client";

// One question card in the thread (wireframe 1.3 pattern): max 3 options,
// recommended first. Picking an option sends it as the reply so the flow
// resumes (use existing Space or create a new one).
import { type ToolCallMessagePartComponent, useAui } from "@assistant-ui/react";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { AskSpaceToolArgs, AskSpaceToolResult } from "../tool-types.ts";

export const QuestionCard: ToolCallMessagePartComponent<
  AskSpaceToolArgs,
  AskSpaceToolResult
> = ({ result }) => {
  const aui = useAui();
  const [picked, setPicked] = useState<string | null>(null);

  if (!result) return null;
  const options = result.options.slice(0, 3);

  const choose = (label: string) => {
    if (picked) return;
    setPicked(label);
    aui.thread.append(label);
  };

  return (
    <div className="my-2">
      <Card>
        <CardHeader>
          <p className="label text-muted-foreground">One question</p>
          <CardTitle>{result.question}</CardTitle>
          <CardDescription>{result.reason}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {options.map((option, index) => (
            <Button
              key={option.value}
              type="button"
              variant={index === 0 ? "default" : "outline"}
              className="min-h-11 rounded-full"
              disabled={picked !== null}
              onClick={() => choose(option.label)}
            >
              {picked === option.label ? <CheckIcon aria-hidden /> : null}
              {option.label}
              {index === 0 ? (
                <Badge variant="secondary">Recommended</Badge>
              ) : null}
            </Button>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
