/**
 * The only action kind that runs without an Approval. An allowlist, so any kind the
 * contract adds later (like `activate`) is gated by default.
 */
export const UNGATED_KIND = "draft";

/** How long an Approval request stays open before the safe default (do nothing) applies. */
export const APPROVAL_TTL_MS = 48 * 60 * 60 * 1000;

/** Contract defaults for Goal loop stops (docs/api/openapi.yaml, Goal schema). */
export const LOOP_DEFAULTS = {
  maxCheckIns: 12,
  noProgressCheckIns: 3,
  maxCreditsPerCheckIn: 60,
} as const;

export const ID_PREFIX = {
  run: "run_",
  approval: "apv_",
} as const;
