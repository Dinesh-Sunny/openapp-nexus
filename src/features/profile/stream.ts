"use client";

// NDJSON read-link stream: openapi-fetch cannot stream, so this is the one
// documented exception to the typed client rule. Shared by the thread adapter.
import { PROFILE_FIELD_BY_WIRE, type ReadLinkEvent } from "./events.ts";
import type { Profile, ProfileField } from "./schema.ts";

export type FieldState = {
  status: "found" | "not_found";
  value: Profile[ProfileField]["value"];
  source: Profile[ProfileField]["source"];
};

export type StepState = {
  step: string;
  status: "start" | "done" | "failed";
  label: string;
};

export type ReadPhase = "streaming" | "done" | "error";

export interface ReadLinkState {
  phase: ReadPhase;
  fields: Partial<Record<ProfileField, FieldState>>;
  steps: StepState[];
  error: { code: string; message: string } | null;
  result: { spaceId: string; agentRunId: string } | null;
}

export const INITIAL_READ_LINK_STATE: ReadLinkState = {
  phase: "streaming",
  fields: {},
  steps: [],
  error: null,
  result: null,
};

function applyEvent(
  current: ReadLinkState,
  event: ReadLinkEvent,
): ReadLinkState {
  if (event.type === "step") {
    return {
      ...current,
      steps: [
        ...current.steps.filter((item) => item.step !== event.step),
        { step: event.step, status: event.status, label: event.label },
      ],
    };
  }
  if (event.type === "reset") return { ...current, fields: {} };
  if (event.type === "field") {
    const field = PROFILE_FIELD_BY_WIRE[event.field];
    return {
      ...current,
      fields: {
        ...current.fields,
        [field]: {
          status: event.status,
          value: event.value,
          source: event.source,
        } as FieldState,
      },
    };
  }
  if (event.type === "done") {
    return {
      ...current,
      phase: "done",
      result: { spaceId: event.spaceId, agentRunId: event.agentRunId },
    };
  }
  if (event.type === "error") {
    return {
      ...current,
      phase: "error",
      error: { code: event.code, message: event.message },
    };
  }
  return current;
}

/** Streams the read-link NDJSON and yields the accumulated state after each event. */
export async function* readLinkStream(
  target: string,
  signal?: AbortSignal,
  spaceId?: string,
): AsyncGenerator<ReadLinkState> {
  const trimmed = target.trim();
  let state: ReadLinkState = { ...INITIAL_READ_LINK_STATE };
  try {
    const body = spaceId ? { url: trimmed, spaceId } : { url: trimmed };
    const response = await fetch("/api/spaces/read-link", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    if (!response.ok || !response.body) {
      let message = "We could not read that link. Try again.";
      try {
        const problem = (await response.json()) as {
          detail?: string;
          message?: string;
        };
        message = problem.detail ?? problem.message ?? message;
      } catch {
        // Keep the generic message when the body is not JSON.
      }
      yield {
        ...state,
        phase: "error",
        error: { code: "request_failed", message },
      };
      return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        state = applyEvent(state, JSON.parse(line) as ReadLinkEvent);
        yield state;
      }
    }
    if (buffer.trim()) {
      state = applyEvent(state, JSON.parse(buffer) as ReadLinkEvent);
      yield state;
    }
  } catch {
    if (signal?.aborted) return;
    yield {
      ...state,
      phase: "error",
      error: {
        code: "network_error",
        message:
          "We could not reach Openapp. Check your connection and try again.",
      },
    };
  }
}
