"use client";

// Open, collapsed (a slim rail) or hidden state for the shell's side panels,
// remembered per browser. One small external store so the shell, the rails
// and keyboard shortcuts all read the same value.
import { useSyncExternalStore } from "react";

export type PanelMode = "open" | "collapsed" | "hidden";
export type PanelSide = "left" | "right";

const KEY: Record<PanelSide, string> = {
  left: "openapp:panel:left",
  right: "openapp:panel:right",
};
const MODES: readonly PanelMode[] = ["open", "collapsed", "hidden"];
// Both side panels start as slim rails; a person's own choice is remembered.
const DEFAULT: PanelMode = "collapsed";
const state: Record<PanelSide, PanelMode> = { left: DEFAULT, right: DEFAULT };
const listeners = new Set<() => void>();
let loaded = false;

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  for (const side of ["left", "right"] as const) {
    try {
      const saved = window.localStorage.getItem(KEY[side]);
      if (saved && (MODES as readonly string[]).includes(saved)) {
        state[side] = saved as PanelMode;
      }
    } catch {
      // Storage can be blocked; keep the default.
    }
  }
}

export function setPanel(side: PanelSide, mode: PanelMode) {
  state[side] = mode;
  try {
    window.localStorage.setItem(KEY[side], mode);
  } catch {
    // Storage can be blocked; the change still applies for this visit.
  }
  for (const listener of listeners) listener();
}

/** Open when closed in any way, otherwise hide. Used by keyboard shortcuts. */
export function togglePanel(side: PanelSide) {
  load();
  setPanel(side, state[side] === "open" ? "hidden" : "open");
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePanel(side: PanelSide): PanelMode {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state[side];
    },
    () => DEFAULT,
  );
}

// Which tab the agent panel shows, so its icon rail can open Chat or Do.
export type RightTab = "chat" | "do";
let rightTab: RightTab = "chat";
const tabListeners = new Set<() => void>();

export function setRightTab(tab: RightTab) {
  rightTab = tab;
  for (const listener of tabListeners) listener();
}

/** Open the agent panel on a given tab (rail icons). */
export function openRight(tab: RightTab) {
  setRightTab(tab);
  setPanel("right", "open");
}

export function useRightTab(): [RightTab, (tab: RightTab) => void] {
  const tab = useSyncExternalStore(
    (listener) => {
      tabListeners.add(listener);
      return () => tabListeners.delete(listener);
    },
    () => rightTab,
    () => "chat" as RightTab,
  );
  return [tab, setRightTab];
}
