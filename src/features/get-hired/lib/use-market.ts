"use client";
// Loads Get hired data and refreshes it quietly (no loading flash) when the
// marketplace changes: a reply lands, an offer is answered, the tab regains
// focus, or every few seconds on a live thread.
import { type DependencyList, useEffect, useRef, useState } from "react";
import type { Problem } from "@/lib/api/index.ts";

export const MARKET_EVENT = "openapp:market";

export function marketChanged() {
  if (typeof window !== "undefined")
    window.dispatchEvent(new Event(MARKET_EVENT));
}

type Result<T> = { data?: T; error?: unknown };
export type MarketState<T> =
  | { phase: "loading" }
  | { phase: "done"; data: T }
  | { phase: "error"; message: string; status?: number };

export function useMarket<T>(
  load: () => Promise<Result<T>>,
  deps: DependencyList,
  fallback: string,
  pollMs?: number,
): MarketState<T> & { reload: () => void } {
  const [state, setState] = useState<MarketState<T>>({ phase: "loading" });
  const [tick, setTick] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener(MARKET_EVENT, bump);
    window.addEventListener("focus", bump);
    const timer = pollMs ? window.setInterval(bump, pollMs) : undefined;
    return () => {
      window.removeEventListener(MARKET_EVENT, bump);
      window.removeEventListener("focus", bump);
      if (timer) window.clearInterval(timer);
    };
  }, [pollMs]);

  // A new subject (deps) shows loading; a refresh keeps what is on screen.
  const subject = JSON.stringify(deps);
  const shown = useRef(subject);

  // biome-ignore lint/correctness/useExhaustiveDependencies: subject and tick re-run the load
  useEffect(() => {
    let live = true;
    if (shown.current !== subject) {
      shown.current = subject;
      setState({ phase: "loading" });
    }
    loadRef
      .current()
      .then(({ data, error }) => {
        if (!live) return;
        if (error || data === undefined) {
          const p = error as Problem | undefined;
          setState({
            phase: "error",
            message: p?.detail ?? fallback,
            status: p?.status,
          });
        } else setState({ phase: "done", data });
      })
      .catch(() => live && setState({ phase: "error", message: fallback }));
    return () => {
      live = false;
    };
  }, [subject, tick]);

  return { ...state, reload: () => setTick((n) => n + 1) };
}

/** "2h ago", "3d ago", "just now" */
export function ago(iso: string): string {
  const mins = Math.round((Date.now() - Date.parse(iso)) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((w) => /^\p{L}/u.test(w));
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}
