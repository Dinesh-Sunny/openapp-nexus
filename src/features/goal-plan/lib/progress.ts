// How far a Goal has come, from its baseline to its target (0 to 100).
import type { Schema } from "@/lib/api/index.ts";

export function goalProgressPercent(goal: Schema<"Goal">): number {
  const start = goal.baseline?.value ?? 0;
  const now = goal.progress?.value ?? start;
  const span = goal.target.value - start;
  if (span === 0) return now >= goal.target.value ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round(((now - start) / span) * 100)));
}

const MONEY = new Set(["usd", "gbp", "eur", "inr", "sales_pence", "pence"]);

/** A prize from an Opportunity is all or nothing: you don't earn it in parts. */
export function isPrizeGoal(goal: Schema<"Goal">): boolean {
  // A target in a bare currency code (USD, GBP) is a prize amount; earning
  // goals use a running measure such as sales_pence.
  return (
    /^[A-Z]{3}$/.test(goal.target.unit) ||
    (Boolean(goal.opportunityId) && MONEY.has(goal.target.unit.toLowerCase()))
  );
}

export function prizeLabel(goal: Schema<"Goal">): string {
  const unit = goal.target.unit.toUpperCase();
  const value =
    unit.length === 3
      ? new Intl.NumberFormat("en-GB", {
          style: "currency",
          currency: unit,
          maximumFractionDigits: 0,
        }).format(goal.target.value)
      : `${goal.target.value} ${goal.target.unit}`;
  return `Prize up to ${value}`;
}

export type GoalPulse = {
  /** 0..1 */
  share: number;
  /** Short, for a ring or a card footer: "2 of 5 steps" or "12 of 40 covers". */
  label: string;
  /** Longer, for a tooltip. */
  detail: string;
};

/**
 * How a Goal is going, measured the right way for its kind: a prize goal by
 * the steps done toward entering (the prize itself is all or nothing), any
 * other goal by its measure from baseline to target.
 */
export function goalPulse(
  goal: Schema<"Goal">,
  steps?: { done: number; total: number; criteria?: boolean; unit?: string },
): GoalPulse {
  if (isPrizeGoal(goal)) {
    const prize = prizeLabel(goal);
    if (!steps || steps.total === 0)
      return {
        share: 0,
        label: "Not started",
        detail: `${prize}, all or nothing. Progress shows once you agree what winning takes.`,
      };
    if (steps.criteria)
      return {
        share: steps.done / steps.total,
        label: `${steps.done} of ${steps.total} met`,
        detail: `${steps.done} of ${steps.total} things winning takes are met. ${prize}, all or nothing.`,
      };
    return {
      share: steps.done / steps.total,
      label: `${steps.done} of ${steps.total} ${steps.unit ?? "steps"} done`,
      detail: `${steps.done} of ${steps.total} ${steps.unit ?? "steps"} done. ${prize}, all or nothing.`,
    };
  }
  const percent = goalProgressPercent(goal);
  const now = goal.progress?.value ?? goal.baseline?.value ?? 0;
  return {
    share: percent / 100,
    label: `${now} of ${goal.target.value}`,
    detail: `${now} of ${goal.target.value} ${goal.target.unit.replaceAll("_", " ")} (${percent}%)`,
  };
}

/**
 * Older Workrooms ask the owner to pick a Playbook; nobody picks one now
 * (the plan comes from what winning takes), so those decisions are hidden.
 */
export function isPlaybookPick(item: { title: string; action?: string }) {
  return /playbook|way to win|how to go for it/i.test(
    `${item.title} ${item.action ?? ""}`,
  );
}
