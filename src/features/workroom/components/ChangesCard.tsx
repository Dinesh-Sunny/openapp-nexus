"use client";

// The main agent's proposed changes, shown in the shell thread. Apply writes
// them through the Workroom store (logged in Activity with Undo); rules are
// also sent to the planner so its next run follows them.
import type { ToolCallMessagePartComponent } from "@assistant-ui/react";
import { CheckIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { client } from "@/lib/api/client";
import type {
  WorkroomChangesArgs,
  WorkroomChangesResult,
} from "../lib/agent-adapter.ts";
import { useWorkroomStore } from "./WorkroomProvider.tsx";

export const ChangesCard: ToolCallMessagePartComponent<
  WorkroomChangesArgs,
  WorkroomChangesResult
> = ({ args }) => {
  const store = useWorkroomStore();
  const [state, setState] = useState<"open" | "applied" | "dismissed">("open");
  const [error, setError] = useState<string | null>(null);
  const changes = args?.changes ?? [];
  if (!changes.length || state === "dismissed" || !store) return null;

  const apply = async () => {
    const failed = store.getState().apply(changes, "agent");
    if (failed) return setError(failed);
    setState("applied");
    const { goalId, goal } = store.getState();
    const rules = changes
      .filter((c) => c.sectionId === "rules" && c.op === "add_item" && c.item)
      .map((c) => c.item?.title ?? "");
    for (const rule of rules) {
      if (!goal) break;
      await client.POST("/goals/{goalId}/steer", {
        params: {
          path: { goalId },
          header: {
            "If-Match": goal.etag,
            "Idempotency-Key": crypto.randomUUID(),
          },
        },
        body: { rule: rule.slice(0, 500) },
      });
    }
  };

  return (
    <Card size="sm" className="my-2">
      <CardHeader>
        <p className="label text-muted-foreground">
          {changes.length === 1
            ? "Suggested change"
            : `${changes.length} suggested changes`}
        </p>
        <CardTitle>
          <ul className="flex flex-col gap-1">
            {changes.map((c) => (
              <li key={`${c.op}-${c.sectionId}-${c.itemId}-${c.label}`}>
                {c.label}
              </li>
            ))}
          </ul>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center gap-2">
        {state === "applied" ? (
          <span className="flex items-center gap-1 text-sm text-muted-foreground">
            <CheckIcon className="size-4" aria-hidden />
            Applied. Undo it in Activity.
          </span>
        ) : (
          <>
            <Button
              variant="outline"
              className="min-h-11 rounded-full px-4"
              onClick={() => void apply()}
            >
              Apply
            </Button>
            <Button
              variant="ghost"
              className="min-h-11 rounded-full px-4"
              onClick={() => setState("dismissed")}
            >
              No thanks
            </Button>
          </>
        )}
        {error ? (
          <p className="w-full text-sm text-destructive">{error}</p>
        ) : null}
      </CardContent>
    </Card>
  );
};
