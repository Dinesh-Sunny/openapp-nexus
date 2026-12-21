"use client";

// Interested / not interested marks on Explore events. Kept in this browser
// (localStorage, may be blocked: then marks last for this visit only). Not
// interested hides an event from Explore until you bring it back.
import { useSyncExternalStore } from "react";

export type Mark = "interested" | "hidden";

const KEY = "openapp:event-marks";
let marks: Record<string, Mark> | null = null;
const listeners = new Set<() => void>();
const EMPTY: Record<string, Mark> = {};

function load(): Record<string, Mark> {
  if (marks) return marks;
  try {
    marks = JSON.parse(window.localStorage.getItem(KEY) ?? "{}") as Record<
      string,
      Mark
    >;
  } catch {
    marks = {};
  }
  return marks;
}

/** Set, or clear with null. Tapping the same mark again clears it. */
export function setMark(id: string, mark: Mark | null): void {
  const next = { ...load() };
  if (mark === null || next[id] === mark) delete next[id];
  else next[id] = mark;
  marks = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage blocked: the mark still applies for this visit.
  }
  for (const listener of listeners) listener();
}

export function useEventMarks(): Record<string, Mark> {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    load,
    () => EMPTY,
  );
}
