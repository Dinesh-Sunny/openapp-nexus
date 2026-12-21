"use client";

import { useSyncExternalStore } from "react";
import { client } from "@/lib/api/client";
// One shared fit profile for the whole screen: loaded once, saved through the
// typed client, and every component using it re-renders on change.
import { browserFitProfile } from "@/lib/api/stubs/resources/fit-profile";
import type { FitProfile } from "./rules.ts";

type State = {
  phase: "loading" | "ready" | "error";
  profile: FitProfile;
  saveError?: string;
};

const EMPTY: FitProfile = { facts: {}, rules: [] };
let state: State = { phase: "loading", profile: EMPTY };
let started = false;
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  for (const listener of listeners) listener();
}

function load() {
  if (started) return;
  started = true;
  client.GET("/fit-profile", {}).then(async ({ data, response }) => {
    // First time signed in: hand the Profile kept in this browser over.
    if (data && response.headers.get("x-openapp-empty") === "1") {
      const local = browserFitProfile();
      if (local) {
        const saved = await client.PUT("/fit-profile", { body: local });
        if (saved.data) data = saved.data;
      }
    }
    set(
      data
        ? { phase: "ready", profile: data }
        : { phase: "error", profile: EMPTY },
    );
  });
}

/** Loads the Profile again, e.g. after signing in or out. */
export function reloadFitProfile() {
  started = false;
  load();
}

export async function saveFitProfile(profile: FitProfile): Promise<boolean> {
  const previous = state.profile;
  set({ ...state, profile, saveError: undefined });
  const { data, error } = await client.PUT("/fit-profile", { body: profile });
  if (error || !data) {
    set({
      ...state,
      profile: previous,
      saveError: "We could not save that. Try again.",
    });
    return false;
  }
  set({ phase: "ready", profile: data });
  return true;
}

/** The profile as loaded now, for code outside React (the main agent). */
export function currentFitProfile(): FitProfile {
  load();
  return state.profile;
}

export function useFitProfile(): State {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      load();
      return () => listeners.delete(listener);
    },
    () => state,
    () => state,
  );
}
