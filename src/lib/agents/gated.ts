// Gated actions spend, book, post, ask again or activate: the owner's yes is enforced in
// code here and at the tool boundary, never left to the model or the prompt alone.
import { ApprovalError, type ApprovalStore } from "../goal-loop/approvals.ts";
import type { ApprovalKind, ProposedAction } from "../goal-loop/types.ts";

export const GATED_KINDS = [
  "book",
  "pay",
  "post",
  "re_ask",
  "activate",
] as const satisfies readonly ApprovalKind[];

export type GatedKind = (typeof GATED_KINDS)[number];

/** Deep Agents human-in-the-loop config: every gated tool interrupts for the owner. */
export const GATED_INTERRUPTS = Object.fromEntries(
  GATED_KINDS.map((kind) => [
    kind,
    { allowedDecisions: ["approve", "reject"] },
  ]),
) as Record<GatedKind, { allowedDecisions: ("approve" | "reject")[] }>;

export interface GateContext {
  approvals: ApprovalStore;
  spaceId: string;
  runId: string;
}

export function isGatedKind(kind: string): kind is GatedKind {
  return (GATED_KINDS as readonly string[]).includes(kind);
}

/** Throws unless this run consumed an Approval for this exact action in this Space. */
export function assertConsumedApproval(
  gate: GateContext,
  action: ProposedAction,
): void {
  if (!isGatedKind(action.kind)) return;
  const approval = gate.approvals.findConsumed(
    gate.spaceId,
    action,
    gate.runId,
  );
  if (!approval) {
    throw new ApprovalError(
      "approval_required",
      `${action.kind} for ${action.taskId} needs a consumed Approval`,
    );
  }
}
