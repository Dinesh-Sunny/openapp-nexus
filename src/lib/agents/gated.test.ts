import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ApprovalError, ApprovalStore } from "../goal-loop/approvals.ts";
import type { ProposedAction } from "../goal-loop/types.ts";
import {
  assertConsumedApproval,
  GATED_INTERRUPTS,
  GATED_KINDS,
} from "./gated.ts";
import { createActionTools } from "./tools.ts";

const START = new Date("2027-01-04T09:00:00Z");

const gated = (kind: ProposedAction["kind"]): ProposedAction => ({
  kind,
  taskId: "tsk_boost",
  what: `Do ${kind} for Saturday brunch`,
  because: "Organic reach dropped",
  costCredits: 5,
  amount: { amount: 2500, currency: "GBP" },
});

function approvedStore(action: ProposedAction, runId: string) {
  const approvals = new ApprovalStore();
  const approval = approvals.request("spc_cafe", runId, action, START);
  approvals.decide(approval.id, "approved", "usr_owner", START);
  approvals.consume(approval.id, "spc_cafe", action, runId, START);
  return approvals;
}

describe("Gated tool guard", () => {
  it("should refuse every gated kind when no Approval has been consumed", () => {
    const gate = {
      approvals: new ApprovalStore(),
      spaceId: "spc_cafe",
      runId: "run_1",
    };
    for (const kind of GATED_KINDS) {
      assert.throws(
        () => assertConsumedApproval(gate, gated(kind)),
        (error: unknown) =>
          error instanceof ApprovalError && error.code === "approval_required",
      );
    }
  });

  it("should refuse a gated kind when the Approval was only requested, not consumed", () => {
    const action = gated("pay");
    const approvals = new ApprovalStore();
    const approval = approvals.request("spc_cafe", "run_1", action, START);
    approvals.decide(approval.id, "approved", "usr_owner", START);
    assert.throws(
      () =>
        assertConsumedApproval(
          { approvals, spaceId: "spc_cafe", runId: "run_1" },
          action,
        ),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_required",
    );
  });

  it("should allow a gated kind when this run consumed the Approval for the exact action", () => {
    const action = gated("book");
    const approvals = approvedStore(action, "run_1");
    assert.doesNotThrow(() =>
      assertConsumedApproval(
        { approvals, spaceId: "spc_cafe", runId: "run_1" },
        action,
      ),
    );
  });

  it("should refuse a consumed Approval from another run or for a changed action", () => {
    const action = gated("post");
    const approvals = approvedStore(action, "run_1");
    assert.throws(
      () =>
        assertConsumedApproval(
          { approvals, spaceId: "spc_cafe", runId: "run_2" },
          action,
        ),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_required",
    );
    assert.throws(
      () =>
        assertConsumedApproval(
          { approvals, spaceId: "spc_cafe", runId: "run_1" },
          { ...action, what: "Post something else" },
        ),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_required",
    );
  });

  it("should let draft actions run without an Approval", () => {
    assert.doesNotThrow(() =>
      assertConsumedApproval(
        { approvals: new ApprovalStore(), spaceId: "spc_cafe", runId: "run_1" },
        { ...gated("draft"), amount: undefined },
      ),
    );
  });

  it("should configure a human-in-the-loop interrupt for every gated tool", () => {
    assert.deepEqual(
      Object.keys(GATED_INTERRUPTS).sort(),
      [...GATED_KINDS].sort(),
    );
    for (const kind of GATED_KINDS) {
      assert.deepEqual(GATED_INTERRUPTS[kind].allowedDecisions, [
        "approve",
        "reject",
      ]);
    }
  });

  it("should refuse a gated tool call without a consumed Approval and never perform it", async () => {
    const performed: ProposedAction[] = [];
    const tools = createActionTools({
      approvals: new ApprovalStore(),
      spaceId: "spc_cafe",
      runId: "run_1",
      perform: async (action) => {
        performed.push(action);
        return { outputId: "out_1" };
      },
    });
    const pay = tools.find((candidate) => candidate.name === "pay");
    assert.ok(pay);
    await assert.rejects(
      () =>
        pay.invoke({
          taskId: "tsk_boost",
          what: "Boost Saturday brunch",
          because: "Organic reach dropped",
          costCredits: 5,
          amount: { amount: 2500, currency: "GBP" },
        }),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_required",
    );
    assert.equal(performed.length, 0);
  });

  it("should perform a gated tool call when the Approval is consumed", async () => {
    const action = gated("pay");
    const performed: ProposedAction[] = [];
    const tools = createActionTools({
      approvals: approvedStore(action, "run_1"),
      spaceId: "spc_cafe",
      runId: "run_1",
      perform: async (ran) => {
        performed.push(ran);
        return { outputId: "out_1" };
      },
    });
    const pay = tools.find((candidate) => candidate.name === "pay");
    assert.ok(pay);
    const result = await pay.invoke({
      taskId: action.taskId,
      what: action.what,
      because: action.because,
      costCredits: action.costCredits,
      amount: action.amount,
    });
    assert.equal(result, "done:out_1");
    assert.equal(performed.length, 1);
  });
});
