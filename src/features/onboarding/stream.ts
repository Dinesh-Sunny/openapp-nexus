"use client";

// NDJSON read-idea stream: openapi-fetch cannot stream, so this is the one
// documented exception to the typed client rule (same as read-link).
import { IDEA_FIELD_BY_WIRE, type ReadIdeaEvent } from "./events.ts";
import type { IdeaField, IdeaQuestion } from "./schema.ts";

export type IdeaFieldState = {
  status: "found" | "not_found";
  value: string | null;
  source: { quote: string } | null;
};

export type IdeaStepState = {
  step: string;
  status: "start" | "done" | "failed";
  label: string;
};

export type IdeaPhase = "streaming" | "done" | "error";

export interface IdeaState {
  phase: IdeaPhase;
  fields: Partial<Record<IdeaField, IdeaFieldState>>;
  questions: IdeaQuestion[];
  steps: IdeaStepState[];
  error: { code: string; message: string } | null;
  result: {
    spaceId: string;
    agentRunId: string;
    knowledgeItemIds: string[];
  } | null;
  model: string | null;
}

export const INITIAL_IDEA_STATE: IdeaState = {
  phase: "streaming",
  fields: {},
  questions: [],
  steps: [],
  error: null,
  result: null,
  model: null,
};

function applyEvent(current: IdeaState, event: ReadIdeaEvent): IdeaState {
  if (event.type === "step") {
    return {
      ...current,
      steps: [
        ...current.steps.filter((item) => item.step !== event.step),
        { step: event.step, status: event.status, label: event.label },
      ],
    };
  }
  if (event.type === "field") {
    const field = IDEA_FIELD_BY_WIRE[event.field];
    return {
      ...current,
      fields: {
        ...current.fields,
        [field]: {
          status: event.status,
          value: event.value,
          source: event.source,
        },
      },
    };
  }
  if (event.type === "question") {
    const id = IDEA_FIELD_BY_WIRE[event.id];
    const question: IdeaQuestion = {
      id,
      prompt: event.prompt,
      options: event.options,
    };
    return {
      ...current,
      questions: [
        ...current.questions.filter((item) => item.id !== id),
        question,
      ],
    };
  }
  if (event.type === "done") {
    return {
      ...current,
      phase: "done",
      model: event.model ?? current.model,
      result: {
        spaceId: event.spaceId,
        agentRunId: event.agentRunId,
        knowledgeItemIds: event.knowledgeItemIds ?? [],
      },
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

/** Streams the read-idea NDJSON and yields the accumulated state after each event. */
export async function* readIdeaStream(
  spaceId: string,
  text: string,
  signal?: AbortSignal,
): AsyncGenerator<IdeaState> {
  let state: IdeaState = { ...INITIAL_IDEA_STATE };
  try {
    const response = await fetch("/api/spaces/read-idea", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ spaceId, text: text.trim() }),
      signal,
    });
    if (!response.ok || !response.body) {
      let message = "We could not read your idea. Try again.";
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
        state = applyEvent(state, JSON.parse(line) as ReadIdeaEvent);
        yield state;
      }
    }
    if (buffer.trim()) {
      state = applyEvent(state, JSON.parse(buffer) as ReadIdeaEvent);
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
