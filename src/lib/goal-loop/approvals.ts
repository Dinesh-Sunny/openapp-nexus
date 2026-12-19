import { createHash, randomUUID } from "node:crypto";
import { APPROVAL_TTL_MS, ID_PREFIX, UNGATED_KIND } from "./config.ts";
import type { Approval, ProposedAction } from "./types.ts";

export type ApprovalErrorCode =
  | "approval_required"
  | "approval_mismatch"
  | "approval_used"
  | "approval_expired";

export class ApprovalError extends Error {
  readonly code: ApprovalErrorCode;

  constructor(code: ApprovalErrorCode, message: string) {
    super(message);
    this.name = "ApprovalError";
    this.code = code;
  }
}

/**
 * Hash of the exact action in a fixed field order; any change (Space, task, wording,
 * cost or amount) voids the Approval. Key order in the input never matters.
 */
export function actionDigest(spaceId: string, action: ProposedAction): string {
  const items = action.items
    ? [...action.items]
        .map((item) => [item.taskId, item.costCredits] as const)
        .sort(([left], [right]) => left.localeCompare(right))
    : null;
  const fields = [
    spaceId,
    action.kind,
    action.taskId,
    action.what,
    action.costCredits,
    action.amount?.amount ?? null,
    action.amount?.currency ?? null,
    items,
    action.matchId ?? null,
    action.providerId ?? null,
  ];
  return createHash("sha256").update(JSON.stringify(fields)).digest("hex");
}

/** In-memory stand-in for the approvals table; the rules mirror decideApproval and gated calls. */
export class ApprovalStore {
  readonly #items = new Map<string, Approval>();
  /** Approvals already used for one execution; the atomic performedAt flip. */
  readonly #performed = new Set<string>();

  /** Restores a persisted Approval (DB row) into the in-memory store for gated checks. */
  restore(approval: Approval): void {
    this.#items.set(approval.id, approval);
  }

  request(
    spaceId: string,
    runId: string,
    action: ProposedAction,
    now: Date,
  ): Approval {
    if (action.kind === UNGATED_KIND) throw new Error("drafts are never gated");
    const at = now.toISOString();
    const approval: Approval = {
      id: `${ID_PREFIX.approval}${randomUUID().slice(0, 8)}`,
      spaceId,
      subject: { type: "task", id: action.taskId },
      kind: action.kind,
      what: action.what,
      status: "waiting_for_you",
      actionDigest: actionDigest(spaceId, action),
      costCredits: action.costCredits,
      ...(action.amount ? { amount: action.amount } : {}),
      requestedByRunId: runId,
      expiresAt: new Date(now.getTime() + APPROVAL_TTL_MS).toISOString(),
      createdAt: at,
      updatedAt: at,
      etag: "1",
    };
    this.#items.set(approval.id, approval);
    return approval;
  }

  decide(
    id: string,
    decision: "approved" | "declined",
    ownerId: string,
    now: Date,
  ): Approval {
    const approval = this.#expireIfDue(this.#get(id), now);
    if (approval.status === "expired")
      throw new ApprovalError("approval_expired", `${id} expired`);
    if (approval.status !== "waiting_for_you")
      throw new Error(`approval ${id} is ${approval.status}`);
    return this.#update(approval, {
      status: decision,
      decidedAt: now.toISOString(),
      decidedBy: { type: "user", id: ownerId },
    });
  }

  /** Approved, unused and unexpired Approval for this exact action in this Space, if any. */
  findUsable(
    spaceId: string,
    action: ProposedAction,
    now: Date,
  ): Approval | undefined {
    return this.#find(spaceId, action, "approved", now);
  }

  /** Open request for this exact action; an expired one is closed so the owner is asked again. */
  pendingFor(
    spaceId: string,
    action: ProposedAction,
    now: Date,
  ): Approval | undefined {
    return this.#find(spaceId, action, "waiting_for_you", now);
  }

  /** The gated call's check: right action, still valid, used once. A real store does this in the action's transaction. */
  consume(
    id: string,
    spaceId: string,
    action: ProposedAction,
    runId: string,
    now: Date,
  ): Approval {
    const approval = this.#expireIfDue(this.#get(id), now);
    if (approval.status === "consumed")
      throw new ApprovalError("approval_used", `${id} was already used`);
    if (approval.status === "expired")
      throw new ApprovalError("approval_expired", `${id} expired`);
    if (approval.status !== "approved")
      throw new ApprovalError(
        "approval_required",
        `${id} is ${approval.status}`,
      );
    if (
      approval.spaceId !== spaceId ||
      approval.actionDigest !== actionDigest(spaceId, action)
    ) {
      this.#update(approval, { status: "voided" });
      throw new ApprovalError(
        "approval_mismatch",
        `${id} was for a different action`,
      );
    }
    return this.#update(approval, {
      status: "consumed",
      consumedAt: now.toISOString(),
      consumedByRunId: runId,
    });
  }

  get(id: string): Approval {
    return this.#get(id);
  }

  /** Consumed Approval for this exact action in this Space by this run, if any. */
  findConsumed(
    spaceId: string,
    action: ProposedAction,
    runId: string,
  ): Approval | undefined {
    const digest = actionDigest(spaceId, action);
    for (const item of this.#items.values()) {
      if (item.spaceId !== spaceId || item.actionDigest !== digest) continue;
      if (item.status === "consumed" && item.consumedByRunId === runId)
        return item;
    }
    return undefined;
  }

  /** Claims a consumed Approval for its single execution; a second call is refused. */
  claimExecution(
    id: string,
    spaceId: string,
    action: ProposedAction,
    runId: string,
  ): Approval {
    const approval = this.#get(id);
    if (approval.status !== "consumed")
      throw new ApprovalError(
        "approval_required",
        `${id} is ${approval.status}`,
      );
    if (
      approval.spaceId !== spaceId ||
      approval.actionDigest !== actionDigest(spaceId, action) ||
      approval.consumedByRunId !== runId
    )
      throw new ApprovalError(
        "approval_mismatch",
        `${id} was for a different action`,
      );
    if (this.#performed.has(id))
      throw new ApprovalError("approval_used", `${id} was already used`);
    this.#performed.add(id);
    return approval;
  }

  #find(
    spaceId: string,
    action: ProposedAction,
    status: Approval["status"],
    now: Date,
  ): Approval | undefined {
    const digest = actionDigest(spaceId, action);
    for (const item of this.#items.values()) {
      if (item.spaceId !== spaceId || item.actionDigest !== digest) continue;
      const current = this.#expireIfDue(item, now);
      if (current.status === status) return current;
    }
    return undefined;
  }

  #expireIfDue(approval: Approval, now: Date): Approval {
    const open =
      approval.status === "waiting_for_you" || approval.status === "approved";
    if (!open || Date.parse(approval.expiresAt) > now.getTime())
      return approval;
    return this.#update(approval, { status: "expired" });
  }

  #get(id: string): Approval {
    const approval = this.#items.get(id);
    if (!approval) throw new Error(`approval ${id} not found`);
    return approval;
  }

  #update(approval: Approval, patch: Partial<Approval>): Approval {
    const next: Approval = {
      ...approval,
      ...patch,
      updatedAt: patch.consumedAt ?? patch.decidedAt ?? approval.updatedAt,
      etag: String(Number(approval.etag) + 1),
    };
    this.#items.set(next.id, next);
    return next;
  }
}
