"use client";

// Loads one typed-client call and tracks its real state for the screen:
// loading, done (with data) or error (with the contract's problem detail).
import { type DependencyList, useCallback, useEffect, useState } from "react";
import type { Problem } from "@/lib/api/index.ts";

type Result<T> = { data?: T; error?: unknown };

export type ApiState<T> =
  | { phase: "loading" }
  | { phase: "done"; data: T }
  | { phase: "error"; message: string; status?: number };

export function useApi<T>(
  load: () => Promise<Result<T>>,
  deps: DependencyList,
  fallbackMessage: string,
): ApiState<T> & { retry: () => void } {
  const [state, setState] = useState<ApiState<T>>({ phase: "loading" });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: callers pass their own deps; attempt re-runs on retry.
  useEffect(() => {
    let cancelled = false;
    setState({ phase: "loading" });
    load()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || data === undefined) {
          const problem = error as Problem | undefined;
          setState({
            phase: "error",
            message: problem?.detail ?? fallbackMessage,
            status: problem?.status,
          });
          return;
        }
        setState({ phase: "done", data });
      })
      .catch(() => {
        if (!cancelled) setState({ phase: "error", message: fallbackMessage });
      });
    return () => {
      cancelled = true;
    };
  }, [...deps, attempt]);

  return { ...state, retry };
}
