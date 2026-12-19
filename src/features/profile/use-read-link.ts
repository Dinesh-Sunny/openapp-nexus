"use client";

// Feature hook for the NDJSON read-link stream. openapi-fetch cannot stream,
// so this is the one documented exception to the typed client rule.
import { useRef, useState } from "react";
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

export type ReadPhase = "idle" | "streaming" | "done" | "error";

export interface ReadLinkState {
  phase: ReadPhase;
  fields: Partial<Record<ProfileField, FieldState>>;
  steps: StepState[];
  error: { code: string; message: string } | null;
  result: { spaceId: string; agentRunId: string } | null;
}

const INITIAL: ReadLinkState = {
  phase: "idle",
  fields: {},
  steps: [],
  error: null,
  result: null,
};

export function useReadLink() {
  const [state, setState] = useState<ReadLinkState>(INITIAL);
  const abortRef = useRef<AbortController | null>(null);

  const applyEvent = (event: ReadLinkEvent) => {
    if (event.type === "step") {
      setState((current) => ({
        ...current,
        steps: [
          ...current.steps.filter((item) => item.step !== event.step),
          { step: event.step, status: event.status, label: event.label },
        ],
      }));
      return;
    }
    if (event.type === "reset") {
      setState((current) => ({ ...current, fields: {} }));
      return;
    }
    if (event.type === "field") {
      const field = PROFILE_FIELD_BY_WIRE[event.field];
      setState((current) => ({
        ...current,
        fields: {
          ...current.fields,
          [field]: {
            status: event.status,
            value: event.value,
            source: event.source,
          } as FieldState,
        },
      }));
      return;
    }
    if (event.type === "done") {
      setState((current) => ({
        ...current,
        phase: "done",
        result: { spaceId: event.spaceId, agentRunId: event.agentRunId },
      }));
      return;
    }
    if (event.type === "error") {
      setState((current) => ({
        ...current,
        phase: "error",
        error: { code: event.code, message: event.message },
      }));
    }
  };

  const read = async (target: string) => {
    const trimmed = target.trim();
    if (!trimmed) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ ...INITIAL, phase: "streaming" });

    try {
      const response = await fetch("/api/spaces/read-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: trimmed }),
        signal: controller.signal,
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
        setState((current) => ({
          ...current,
          phase: "error",
          error: { code: "request_failed", message },
        }));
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
          if (line.trim()) applyEvent(JSON.parse(line) as ReadLinkEvent);
        }
      }
      if (buffer.trim()) applyEvent(JSON.parse(buffer) as ReadLinkEvent);
    } catch {
      if (controller.signal.aborted) return;
      setState((current) => ({
        ...current,
        phase: "error",
        error: {
          code: "network_error",
          message:
            "We could not reach Openapp. Check your connection and try again.",
        },
      }));
    }
  };

  return { ...state, read };
}
