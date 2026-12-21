"use client";

import type { ChatModelAdapter, ThreadMessage } from "@assistant-ui/react";
import { currentFitProfile } from "@/features/fit/client";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";
// Thread adapter for the main agent panel: sends the question with the page
// and the person's fit, shows a thinking card, then the answer text and a
// card with event rows and action buttons.
import { refreshCredits } from "@/lib/auth/use-credits";

export const ASSISTANT_TOOL = "assistant_answer";

export type AssistantCardArgs = { message: string };
export type AssistantCardResult =
  { phase: "thinking" } | { phase: "done"; answer: Schema<"AssistantAnswer"> };

/** Message text plus the text of any attached files. */
function textOf(message: ThreadMessage): string {
  const own = message.content
    .filter((p): p is Extract<typeof p, { type: "text" }> => p.type === "text")
    .map((p) => p.text);
  const files = (message.attachments ?? []).flatMap((a) =>
    (a.content ?? [])
      .filter(
        (p): p is Extract<typeof p, { type: "text" }> => p.type === "text",
      )
      .map((p) => p.text),
  );
  return [...own, ...files].join("\n");
}

function card(
  id: string,
  args: AssistantCardArgs,
  result: AssistantCardResult,
  preliminary: boolean,
) {
  return {
    type: "tool-call" as const,
    toolCallId: id,
    toolName: ASSISTANT_TOOL,
    args,
    argsText: JSON.stringify(args),
    result,
    isPreliminary: preliminary,
  };
}

export function createAssistantAdapter(): ChatModelAdapter {
  return {
    async *run({ messages, abortSignal }) {
      const last = [...messages].reverse().find((m) => m.role === "user");
      const message = (last ? textOf(last) : "").trim().slice(0, 9000);
      if (!message) return;
      const id = `${ASSISTANT_TOOL}_${Date.now()}`;
      const args = { message };
      yield { content: [card(id, args, { phase: "thinking" }, true)] };
      const history = messages
        .slice(0, -1)
        .slice(-12)
        .map((m) => ({
          role: m.role === "user" ? ("you" as const) : ("agent" as const),
          text: textOf(m).slice(0, 1500),
        }))
        .filter((m) => m.text);
      const { data, error: problem } = await client
        .POST("/assistant/ask", {
          body: {
            message,
            page: window.location.pathname,
            fitProfile: currentFitProfile(),
            history,
          },
          signal: abortSignal,
        })
        .catch(() => ({ data: undefined, error: undefined }));
      if (abortSignal.aborted) return;
      refreshCredits();
      const detail = (problem as { detail?: string } | undefined)?.detail;
      if (!data && detail) {
        yield { content: [{ type: "text", text: detail }] };
        return;
      }
      if (!data) {
        yield {
          content: [
            {
              type: "text",
              text: "I couldn't reach Openapp. Check your connection and try again.",
            },
          ],
        };
        return;
      }
      const extra = data.rows.length > 0 || data.actions.length > 0;
      yield {
        content: [
          { type: "text", text: data.reply },
          ...(extra
            ? [card(id, args, { phase: "done", answer: data }, false)]
            : []),
        ],
      };
    },
  };
}
