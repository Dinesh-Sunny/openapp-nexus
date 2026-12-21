"use client";

// Ask Scout: the shared assistant-ui thread and composer, on a local runtime
// that calls /commit-setup/ask. A suggested change arrives as a tool part
// rendered as a card; it applies only when the person taps Apply.
import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { CheckIcon } from "lucide-react";
import { createContext, useContext, useState } from "react";
import {
  AgentChat,
  type ChatReply,
  type ChatTurn,
} from "@/components/agent-chat/AgentChat";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
import type { Answers } from "../lib/build.ts";

type Suggestion = Schema<"SetupSuggestion">;
type SuggestionResult = {
  suggestion?: Suggestion;
  basis?: Schema<"SetupReply">["basis"];
};
export type AskContext = {
  opportunityIds: string[];
  questions: Schema<"SetupQuestion">[];
  answers: Answers;
  facts: Schema<"FitFacts">;
};

const SUGGEST_TOOL = "setup_suggestion";
const BASIS = {
  rules: "From the official rules",
  reported: "Reported",
  modelled: "Scout's estimate",
} as const;
const ApplyContext = createContext<(s: Suggestion) => void>(() => {});

const SuggestionCard: ToolCallMessagePartComponent<
  Record<string, never>,
  SuggestionResult
> = ({ result }) => {
  const apply = useContext(ApplyContext);
  const [state, setState] = useState<"open" | "applied" | "dismissed">("open");
  if (!result) return null;
  return (
    <div className="my-2 flex flex-col gap-2">
      {result.basis ? (
        <Badge variant="outline" className="self-start">
          {BASIS[result.basis]}
        </Badge>
      ) : null}
      {result.suggestion && state !== "dismissed" ? (
        <Card size="sm">
          <CardHeader>
            <p className="label text-muted-foreground">Suggested change</p>
            <CardTitle>{result.suggestion.label}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {state === "applied" ? (
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                <CheckIcon className="size-4" aria-hidden />
                Applied. Pick another tile to undo.
              </span>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11 rounded-full px-4"
                  onClick={() => {
                    if (result.suggestion) apply(result.suggestion);
                    setState("applied");
                  }}
                >
                  Apply
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="min-h-11 rounded-full px-4"
                  onClick={() => setState("dismissed")}
                >
                  No thanks
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
};

export function AskScout({
  context,
  starters,
  onApply,
}: {
  context: AskContext;
  starters: readonly string[];
  onApply: (s: Suggestion) => void;
}) {
  const send = async (
    message: string,
    history: ChatTurn[],
    signal: AbortSignal,
  ): Promise<ChatReply> => {
    const { opportunityIds, questions, answers, facts } = context;
    const { data } = await client.POST("/commit-setup/ask", {
      body: {
        opportunityIds,
        questions,
        answers: Object.entries(answers).map(([questionId, a]) => ({
          questionId,
          optionIds: a.optionIds,
          value: a.value,
        })),
        facts,
        history: history.map((h) => ({
          role: h.role === "you" ? ("you" as const) : ("scout" as const),
          text: h.text,
        })),
        message,
      },
      signal,
    });
    if (!data)
      return {
        text: "I couldn't reach Openapp. Check your connection and try again.",
      };
    const result: SuggestionResult = {
      suggestion: data.suggestion,
      basis: data.basis,
    };
    return {
      text: data.text,
      cards:
        data.suggestion || data.basis
          ? [{ toolName: SUGGEST_TOOL, result }]
          : [],
    };
  };
  return (
    <ApplyContext.Provider value={onApply}>
      <AgentChat
        send={send}
        cards={{ [SUGGEST_TOOL]: SuggestionCard }}
        starters={starters}
        placeholder="Ask anything, or share an idea"
        emptyText="Ask anything about this opportunity, or tell Scout your idea. Scout suggests; nothing changes until you tap Apply."
      />
    </ApplyContext.Provider>
  );
}
