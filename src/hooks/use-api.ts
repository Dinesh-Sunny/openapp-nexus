"use client";

// Loads one typed-client call and tracks its real state for the screen:
// loading, done (with data) or error (with the contract's problem detail).
// Results are kept per call (stale-while-revalidate): coming back to a page,
// or refreshing it, shows what was there and updates it quietly, so the
// skeleton only appears the first time.
import { type DependencyList, useCallback, useEffect, useState } from "react";
import type { Problem } from "@/lib/api/index.ts";

type Result<T> = { data?: T; error?: unknown };

export type ApiState<T> =
  | { phase: "loading" }
  | { phase: "done"; data: T }
  | { phase: "error"; message: string; status?: number };

const cache = new Map<string, unknown>();
const MAX_ENTRIES = 200;

/** Same call (loader code + inputs) = same cached result. */
function hash(text: string): string {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
  return h.toString(36);
}

function keyOf(
  load: () => unknown,
  fallbackMessage: string,
  deps: DependencyList,
): string {
  const call = `${hash(String(load))}|${fallbackMessage}`;
  try {
    return `${call}|${JSON.stringify(deps)}`;
  } catch {
    return `${call}|${deps.map(String).join("|")}`;
  }
}

function remember(key: string, data: unknown) {
  cache.delete(key);
  cache.set(key, data);
  if (cache.size > MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
}

function initial<T>(key: string): ApiState<T> {
  return cache.has(key)
    ? { phase: "done", data: cache.get(key) as T }
    : { phase: "loading" };
}

export function useApi<T>(
  load: () => Promise<Result<T>>,
  deps: DependencyList,
  fallbackMessage: string,
): ApiState<T> & { retry: () => void } {
  const key = keyOf(load, fallbackMessage, deps);
  const [state, setState] = useState<ApiState<T>>(() => initial<T>(key));
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: callers pass their own deps; attempt re-runs on retry.
  useEffect(() => {
    let cancelled = false;
    // Known data stays on screen while it refreshes; only new data loads.
    const known = cache.has(key);
    setState(initial<T>(key));
    load()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error || data === undefined) {
          if (known) return; // keep what is shown; a later refresh retries
          const problem = error as Problem | undefined;
          setState({
            phase: "error",
            message: problem?.detail ?? fallbackMessage,
            status: problem?.status,
          });
          return;
        }
        remember(key, data);
        setState({ phase: "done", data });
      })
      .catch(() => {
        if (!cancelled && !known)
          setState({ phase: "error", message: fallbackMessage });
      });
    return () => {
      cancelled = true;
    };
  }, [...deps, attempt]);

  return { ...state, retry };
}
