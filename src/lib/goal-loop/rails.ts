// Deterministic rails: stop rules are decided here in code, never left to the model's judgement.
import { LOOP_DEFAULTS } from "./config.ts";
import type { Goal, Measure, ProposedAction, StopReason } from "./types.ts";

export interface LoopCounters {
  checkIns: number;
  checkInsWithoutGain: number;
}

/** Goals the loop must never touch again: only the owner moves them out of these states. */
export function isClosed(goal: Goal): boolean {
  return goal.status === "done" || goal.status === "archived";
}

export function isHeld(goal: Goal): boolean {
  return goal.status === "paused" || isClosed(goal);
}

export function gapOf(goal: Goal): Measure {
  const progress = goal.progress?.value ?? 0;
  return {
    unit: goal.target.unit,
    value: Math.max(0, goal.target.value - progress),
  };
}

/** Why the loop must stop before the next Check-in, or null to carry on. */
export function stopBeforeCheckIn(
  goal: Goal,
  counters: LoopCounters,
  now: Date,
): StopReason | null {
  if (goal.status === "paused") return "owner";
  if (gapOf(goal).value === 0) return "target_reached";
  if (now.toISOString().slice(0, 10) > goal.dueOn) return "due_passed";
  if (counters.checkIns >= (goal.maxCheckIns ?? LOOP_DEFAULTS.maxCheckIns))
    return "max_check_ins";
  const noProgressLimit =
    goal.noProgressCheckIns ?? LOOP_DEFAULTS.noProgressCheckIns;
  if (counters.checkInsWithoutGain >= noProgressLimit) return "no_progress";
  return null;
}

/** A credit cost the loop can trust: a whole, non-negative number. */
export function isValidCost(cost: number): boolean {
  return Number.isInteger(cost) && cost >= 0;
}

/** Fails closed: a plan over the cap, or with any cost it can't trust, runs nothing. */
export function overCreditCap(
  goal: Goal,
  actions: readonly ProposedAction[],
): boolean {
  if (actions.some((action) => !isValidCost(action.costCredits))) return true;
  const cap = goal.maxCreditsPerCheckIn ?? LOOP_DEFAULTS.maxCreditsPerCheckIn;
  return actions.reduce((sum, action) => sum + action.costCredits, 0) > cap;
}
