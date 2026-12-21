"use client";
// Plan and credit balance for the signed-in person, shared across the shell.
// Call refreshCredits() after anything that changes them (sign-in, a run,
// a payment) and every component using useCredits() updates.
import { useEffect, useState } from "react";

export type Credits = {
  plan: "free" | "grow" | "pro";
  planName: string;
  balance: number;
  usedThisMonth: number;
  monthlyCap: number | null;
  nearLimit: boolean;
};

const EVENT = "openapp:credits";

export function refreshCredits(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
}

export function useCredits(signedIn: boolean): Credits | null {
  const [credits, setCredits] = useState<Credits | null>(null);
  useEffect(() => {
    if (!signedIn) {
      setCredits(null);
      return;
    }
    let alive = true;
    const load = async () => {
      try {
        const res = await fetch("/api/me/credits", { cache: "no-store" });
        const body = (await res.json()) as Partial<Credits> & {
          signedIn?: boolean;
        };
        if (!alive) return;
        setCredits(
          body.signedIn
            ? {
                plan: body.plan ?? "free",
                planName: body.planName ?? "Free",
                balance: body.balance ?? 0,
                usedThisMonth: body.usedThisMonth ?? 0,
                monthlyCap: body.monthlyCap ?? null,
                nearLimit: Boolean(body.nearLimit),
              }
            : null,
        );
      } catch {
        // Keep the last known value.
      }
    };
    void load();
    window.addEventListener(EVENT, load);
    window.addEventListener("focus", load);
    return () => {
      alive = false;
      window.removeEventListener(EVENT, load);
      window.removeEventListener("focus", load);
    };
  }, [signedIn]);
  return credits;
}

export async function setMonthlyCap(
  cap: number | null,
): Promise<string | null> {
  const res = await fetch("/api/me/credits", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ monthlyCap: cap }),
  });
  if (res.ok) {
    refreshCredits();
    return null;
  }
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  return body.error ?? "Couldn't save the cap.";
}
