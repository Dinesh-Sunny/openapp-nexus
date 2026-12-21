"use client";

// Light by default, dark on request, or follow the device ("system").
// Stored in localStorage; the class on <html> is set before first paint by
// THEME_SCRIPT in the root layout, so there is no flash.
import { useSyncExternalStore } from "react";

export type ThemeChoice = "light" | "dark" | "system";
export const THEME_KEY = "openapp:theme";
const listeners = new Set<() => void>();

function read(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "dark" || v === "system" ? v : "light";
  } catch {
    return "light";
  }
}

const prefersDark = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-color-scheme: dark)").matches;

/** The theme that is actually showing. */
export function resolved(choice: ThemeChoice): "light" | "dark" {
  return choice === "system" ? (prefersDark() ? "dark" : "light") : choice;
}

function apply(choice: ThemeChoice) {
  const dark = resolved(choice) === "dark";
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";
}

export function setTheme(choice: ThemeChoice) {
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    // private mode: still switch for this page
  }
  apply(choice);
  for (const l of listeners) l();
}

function subscribe(l: () => void) {
  listeners.add(l);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onMedia = () => {
    if (read() === "system") apply("system");
    l();
  };
  media.addEventListener("change", onMedia);
  window.addEventListener("storage", l);
  return () => {
    listeners.delete(l);
    media.removeEventListener("change", onMedia);
    window.removeEventListener("storage", l);
  };
}

export function useTheme(): ThemeChoice {
  return useSyncExternalStore(subscribe, read, () => "light");
}

/** Runs in <head> before paint: same rules as apply(). */
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;if(d)r.classList.add("dark");r.style.colorScheme=d?"dark":"light"}catch(e){}`;
