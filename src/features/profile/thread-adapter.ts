"use client";

// LocalRuntime adapter for the home thread: a pasted link runs the S1 profile
// read as a read_link tool call whose result streams into the tool UI.
import type {
  ChatModelAdapter,
  ThreadAssistantMessagePart,
  ThreadMessage,
} from "@assistant-ui/react";
import { client } from "@/lib/api/client";
import { SPACE_CHANGED_EVENT } from "@/lib/workspace-events";
import {
  INITIAL_READ_LINK_STATE,
  type ReadLinkState,
  readLinkStream,
} from "./stream.ts";

export const READ_LINK_TOOL = "read_link";

export const NON_LINK_GUIDANCE =
  "I can read a business link for you right now. Paste your website or Instagram URL and I will pull out what you sell, who it is for and how you sound, with quotes from the page. Goals and playbooks come next.";

export type ReadLinkToolArgs = { url: string };

export type ReadLinkToolResult = {
  url: string;
  phase: ReadLinkState["phase"];
  fields: ReadLinkState["fields"];
  steps: ReadLinkState["steps"];
  error: ReadLinkState["error"];
  saved: ReadLinkState["result"];
};

const URL_PATTERN =
  /(?:https?:\/\/|www\.)[^\s<>"']+|(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/[^\s<>"']*)?/i;

/** Finds the first link in a message and normalises it to an http(s) URL. */
export function findLink(text: string): string | null {
  const match = URL_PATTERN.exec(text);
  if (!match) return null;
  const raw = match[0].replace(/[.,;:!?)\]]+$/, "");
  if (!raw) return null;
  return /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
}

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

function toResult(url: string, state: ReadLinkState): ReadLinkToolResult {
  return {
    url,
    phase: state.phase,
    fields: state.fields,
    steps: state.steps,
    error: state.error,
    saved: state.result,
  };
}

export const readLinkAdapter: ChatModelAdapter = {
  async *run({ messages, abortSignal }) {
    const url = findLink(lastUserText(messages));
    if (!url) {
      yield { content: [{ type: "text", text: NON_LINK_GUIDANCE }] };
      return;
    }

    const toolCallId = `read_link_${Date.now()}`;
    const args: ReadLinkToolArgs = { url };
    const argsText = JSON.stringify(args);
    const part = (
      state: ReadLinkState,
      preliminary: boolean,
    ): ThreadAssistantMessagePart => ({
      type: "tool-call",
      toolCallId,
      toolName: READ_LINK_TOOL,
      args,
      argsText,
      result: toResult(url, state),
      isPreliminary: preliminary,
      isError: state.phase === "error",
    });

    let state: ReadLinkState = { ...INITIAL_READ_LINK_STATE };
    yield { content: [part(state, true)] };
    for await (const next of readLinkStream(url, abortSignal)) {
      state = next;
      if (abortSignal.aborted) return;
      yield { content: [part(state, state.phase === "streaming")] };
    }
    const newSpaceId = state.phase === "done" ? state.result?.spaceId : null;
    if (newSpaceId) {
      // The stream cannot set cookies after it starts, so select the new Space
      // with a follow-up call; the shell refreshes its Space name on the event.
      await client.POST("/spaces/{spaceId}/select", {
        params: { path: { spaceId: newSpaceId } },
      });
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(SPACE_CHANGED_EVENT, {
            detail: { spaceId: newSpaceId },
          }),
        );
      }
    }
    const summary =
      state.phase === "error"
        ? "We could not read that link. Check the address and try again."
        : "Saved to your workspace.";
    yield {
      content: [part(state, false), { type: "text", text: summary }],
    };
  },
};
