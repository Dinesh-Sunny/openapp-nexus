// Guard tests for the gated `accept` action on the S3 rails: single consume,
// second accept refused, unknown kind gated by default, digest mismatch voids.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertConsumedApproval,
  GATED_KINDS,
  isGatedKind,
} from "../../lib/agents/gated.ts";
import {
  ApprovalError,
  ApprovalStore,
  actionDigest,
  buildAcceptAction,
} from "../../lib/goal-loop/index.ts";
import type { ProposedAction } from "../../lib/goal-loop/types.ts";

const SPACE = "spc_cafe";
const RUN = "run_accept_1";
const NOW = new Date("2026-12-19T10:00:00.000Z");

function acceptAction() {
  return buildAcceptAction({
    matchId: "mat_brunch",
    providerId: "prv_maya",
    taskId: "tsk_brunch",
    taskTitle: "Brunch photo shoot",
    providerName: "Maya Okafor",
    providerRate: { amount: 12_000, currency: "GBP" },
    costCredits: 10,
    spaceName: "Brew & Bloom",
  });
}

describe("Accept approval rails", () => {
  it("should consume an accept approval once and refuse the second accept", () => {
    const store = new ApprovalStore();
    const action = acceptAction();
    const approval = store.request(SPACE, RUN, action, NOW);
    store.decide(approval.id, "approved", "prv_maya", NOW);
    const consumed = store.consume(approval.id, SPACE, action, RUN, NOW);
    assert.equal(consumed.status, "consumed");

    const gate = { approvals: store, spaceId: SPACE, runId: RUN };
    assertConsumedApproval(gate, action, approval.id);
    assert.throws(
      () => assertConsumedApproval(gate, action, approval.id),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_used",
    );
    assert.throws(
      () => store.consume(approval.id, SPACE, action, RUN, NOW),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_used",
    );
  });

  it("should gate accept and unknown kinds when no consumed approval exists", () => {
    const store = new ApprovalStore();
    const gate = { approvals: store, spaceId: SPACE, runId: RUN };
    assert.equal(isGatedKind("accept"), true);
    assert.ok((GATED_KINDS as readonly string[]).includes("accept"));
    assert.throws(
      () => assertConsumedApproval(gate, acceptAction()),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_required",
    );
    const future = {
      ...acceptAction(),
      kind: "future_action",
    } as unknown as ProposedAction;
    assert.equal(isGatedKind(future.kind), false);
    assert.throws(
      () => assertConsumedApproval(gate, future),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_required",
    );
  });

  it("should pin the match and provider in the digest", () => {
    const action = acceptAction();
    const otherMatch = actionDigest(SPACE, {
      ...action,
      matchId: "mat_other",
    });
    const otherProvider = actionDigest(SPACE, {
      ...action,
      providerId: "prv_priya",
    });
    assert.notEqual(otherMatch, actionDigest(SPACE, action));
    assert.notEqual(otherProvider, actionDigest(SPACE, action));
  });

  it("should void an approval when the digest does not match the exact action", () => {
    const store = new ApprovalStore();
    const action = acceptAction();
    const approval = store.request(SPACE, RUN, action, NOW);
    store.decide(approval.id, "approved", "prv_maya", NOW);
    const tampered: ProposedAction = {
      ...action,
      amount: { amount: 1_000, currency: "GBP" },
    };
    assert.notEqual(actionDigest(SPACE, tampered), actionDigest(SPACE, action));
    assert.throws(
      () => store.consume(approval.id, SPACE, tampered, RUN, NOW),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_mismatch",
    );
    assert.equal(store.get(approval.id).status, "voided");
    assert.throws(
      () => store.consume(approval.id, SPACE, action, RUN, NOW),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_required",
    );
  });
});
