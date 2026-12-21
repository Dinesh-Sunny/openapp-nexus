// Labels and helpers for fit rules and facts, shared by the engine and UI.
import type { Schema } from "@/lib/api/index.ts";
import { formatMoney } from "../../../lib/money.ts";

export type FitProfile = Schema<"FitProfile">;
export type FitRule = Schema<"FitRule">;
export type FitFacts = Schema<"FitFacts">;
export type FitRuleKind = Schema<"FitRuleKind">;
export type FitRole = Schema<"FitRole">;

export const ROLE_LABEL = {
  student: "Student",
  working: "Working",
  business_owner: "Business owner",
  other: "Other",
} as const satisfies Record<FitRole, string>;

export const RULE_KIND = {
  online_only: { label: "Online only", needs: "none" },
  near_me: { label: "In person only near…", needs: "text" },
  min_prize: { label: "Prize at least…", needs: "amount" },
  max_cost: { label: "Cost to start at most…", needs: "amount" },
  skip_topic: { label: "Skip anything about…", needs: "text" },
  max_difficulty: { label: "No harder than…", needs: "difficulty" },
  free_text: { label: "Anything else (AI checks it)", needs: "text" },
} as const satisfies Record<
  FitRuleKind,
  { label: string; needs: "none" | "text" | "amount" | "difficulty" }
>;

const DIFFICULTY_WORD = {
  beginner: "beginner",
  intermediate: "intermediate",
  advanced: "advanced",
} as const;

/** The rule as a short sentence, e.g. "Skip crypto" or "Prize at least £1k". */
export function ruleLabel(rule: FitRule): string {
  switch (rule.kind) {
    case "online_only":
      return "Online only";
    case "near_me":
      return `In person only near ${rule.text ?? "me"}`;
    case "min_prize":
      return `Prize at least ${rule.amount ? formatMoney(rule.amount, { compact: true }) : "…"}`;
    case "max_cost":
      return `Cost to start at most ${rule.amount ? formatMoney(rule.amount, { compact: true }) : "…"}`;
    case "skip_topic":
      return `Skip ${rule.text ?? "…"}`;
    case "max_difficulty":
      return `No harder than ${rule.difficulty ? DIFFICULTY_WORD[rule.difficulty] : "…"}`;
    case "free_text":
      return rule.text ?? "…";
  }
}

export function activeRules(profile: FitProfile, category?: string): FitRule[] {
  return profile.rules.filter(
    (r) => r.status === "on" && (!r.category || r.category === category),
  );
}

/** True when the person has told us anything at all. */
export function hasProfile(profile: FitProfile): boolean {
  return (
    profile.rules.length > 0 ||
    Object.values(profile.facts).some((v) => v !== undefined && v !== "")
  );
}
