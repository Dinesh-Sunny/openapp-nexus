// Gated actions spend, book, post, ask again or activate: the owner's yes is enforced in
// code here and at the tool boundary, never left to the model or the prompt alone.
import { ApprovalError, type ApprovalStore } from "../goal-loop/approvals.ts";
import { UNGATED_KIND } from "../goal-loop/config.ts";
import type { ApprovalKind, ProposedAction } from "../goal-loop/types.ts";

export const GATED_KINDS = [
  "book",
  "pay",
  "post",
  "re_ask",
  "activate",
  "accept",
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

/**
 * Deny by default: only a draft is ungated. Any other kind, including ones the
 * contract adds later, needs an Approval consumed by this run for this exact action.
 * The Approval is claimed for one execution, so a second call with the same Approval is refused.
 */
export function assertConsumedApproval(
  gate: GateContext,
  action: ProposedAction,
  approvalId?: string,
): void {
  if (action.kind === UNGATED_KIND) return;
  const approval = approvalId
    ? gate.approvals.get(approvalId)
    : gate.approvals.findConsumed(gate.spaceId, action, gate.runId);
  if (!approval) {
    throw new ApprovalError(
      "approval_required",
      `${action.kind} for ${action.taskId} needs a consumed Approval`,
    );
  }
  gate.approvals.claimExecution(approval.id, gate.spaceId, action, gate.runId);
}
