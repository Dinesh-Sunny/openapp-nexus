"use client";

// LocalRuntime adapter for the goal side panel: a rule typed in the composer
// calls steerGoal (POST /goals/{goalId}/steer) and shows the call in-thread.
import type { ChatModelAdapter, ThreadMessage } from "@assistant-ui/react";
import { client } from "@/lib/api/client";
import type { Problem } from "@/lib/api/index.ts";

export const GOAL_STEER_TOOL = "steer_goal";
export const GOAL_PLAN_EVENT = "goal-plan:changed";

export type GoalSteerToolArgs = { rule: string };
export type GoalSteerToolResult = {
  rule: string;
  status: "saved" | "error";
  message: string;
};

const EMPTY_GUIDANCE =
  "Tell me a rule for this goal, like “No discount offers before January”. I save it to the goal and the planner reads it at its next run.";

function lastUserText(messages: readonly ThreadMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role !== "user") continue;
    return message.content
      .filter(
        (part): part is Extract<typeof part, { type: "text" }> =>
          part.type === "text",
      )
      .map((part) => part.text)
      .join("\n");
  }
  return "";
}

export function createGoalSteerAdapter(goalId: string): ChatModelAdapter {
  return {
    async *run({ messages }) {
      const rule = lastUserText(messages).trim().slice(0, 500);
      if (!rule) {
        yield { content: [{ type: "text", text: EMPTY_GUIDANCE }] };
        return;
      }
      const toolCallId = `steer_goal_${Date.now()}`;
      const args: GoalSteerToolArgs = { rule };
      const argsText = JSON.stringify(args);

      const { data: goal } = await client.GET("/goals/{goalId}", {
        params: { path: { goalId } },
      });
      let result: GoalSteerToolResult;
      if (!goal) {
        result = {
          rule,
          status: "error",
          message:
            "We could not load this goal. Reload the page and try again.",
        };
      } else {
        const { data, error } = await client.POST("/goals/{goalId}/steer", {
          params: {
            path: { goalId },
            header: {
              "If-Match": goal.etag,
              "Idempotency-Key": crypto.randomUUID(),
            },
          },
          body: { rule },
        });
        result = data
          ? {
              rule,
              status: "saved",
              message:
                "Saved your rule for this goal. The planner reads it at its next run.",
            }
          : {
              rule,
              status: "error",
              message:
                (error as Problem | undefined)?.detail ??
                "We could not save that rule. Try again.",
            };
      }

      const part = (final: boolean) => ({
        type: "tool-call" as const,
        toolCallId,
        toolName: GOAL_STEER_TOOL,
        args,
        argsText,
        result,
        isPreliminary: !final,
        isError: result.status === "error",
      });

      yield { content: [part(false)] };
      if (result.status === "saved" && typeof window !== "undefined") {
        window.dispatchEvent(new Event(GOAL_PLAN_EVENT));
      }
      yield {
        content: [part(true), { type: "text", text: result.message }],
      };
    },
  };
}
