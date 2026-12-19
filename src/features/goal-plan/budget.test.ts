// Budget guard: one consumed Approval per exact action, fail-closed credit cap,
// unknown kinds gated, and a changed action voids the Approval.
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertConsumedApproval } from "../../lib/agents/gated.ts";
import { ApprovalError, ApprovalStore } from "../../lib/goal-loop/approvals.ts";
import {
  isValidCost,
  overCreditCap,
  stopBeforeCheckIn,
} from "../../lib/goal-loop/rails.ts";
import type { Goal, ProposedAction } from "../../lib/goal-loop/types.ts";
import { planBudget } from "./server/service.ts";

const START = new Date("2027-01-04T09:00:00Z");

const goal = (): Goal => ({
  id: "gol_budget",
  spaceId: "spc_cafe",
  title: "40 extra brunch covers a week",
  target: { unit: "covers_per_week", value: 40 },
  dueOn: "2027-03-31",
  status: "planned",
  isInFocus: true,
  createdAt: START.toISOString(),
  updatedAt: START.toISOString(),
  etag: "1",
  checkInEvery: "weekly",
  maxCheckIns: 12,
  noProgressCheckIns: 3,
  maxCreditsPerCheckIn: 60,
});

const budget: ProposedAction = {
  kind: "pay",
  taskId: "tsk_brunch",
  what: "Budget: 55 credits for 6 tasks",
  because: "Loyalty and win-back campaign",
  costCredits: 55,
};

describe("Budget approval guard", () => {
  it("should consume a budget Approval once and refuse a second approve when replayed", () => {
    const approvals = new ApprovalStore();
    const approval = approvals.request("spc_cafe", "run_plan", budget, START);
    approvals.decide(approval.id, "approved", "usr_owner", START);
    const consumed = approvals.consume(
      approval.id,
      "spc_cafe",
      budget,
      "run_plan",
      START,
    );
    assert.equal(consumed.status, "consumed");

    const gate = {
      approvals,
      spaceId: "spc_cafe",
      runId: "run_plan",
    };
    assert.doesNotThrow(() =>
      assertConsumedApproval(gate, budget, approval.id),
    );
    assert.throws(
      () => assertConsumedApproval(gate, budget, approval.id),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_used",
    );
    assert.throws(
      () =>
        approvals.consume(approval.id, "spc_cafe", budget, "run_plan", START),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_used",
    );
  });

  it("should fail closed when a plan is over the credit cap or has an invalid cost", () => {
    const sixTasks = {
      tasks: Array.from({ length: 6 }, (_, index) => ({
        title: `Task ${index + 1}`,
        brief: "Concrete brief",
        channel: "instagram",
        costCredits: 11,
        dueOn: "2027-03-01",
        waitsFor: [],
      })),
      nextPlan: "Run the loyalty campaign",
    };
    const over = planBudget(goal(), sixTasks);
    assert.equal(over.overCap, true);
    assert.equal(over.totalCredits, 66);
    assert.equal(
      overCreditCap(
        goal(),
        sixTasks.tasks.map((task) => ({
          kind: "pay" as const,
          taskId: "tsk_1",
          what: task.title,
          because: task.brief,
          costCredits: task.costCredits,
        })),
      ),
      true,
    );
    assert.equal(isValidCost(11), true);
    assert.equal(isValidCost(-1), false);
    assert.equal(isValidCost(1.5), false);
    assert.equal(isValidCost(Number.NaN), false);

    const invalid = {
      ...sixTasks,
      tasks: sixTasks.tasks.map((task, index) => ({
        ...task,
        costCredits: index === 0 ? 1.5 : 1,
      })),
    };
    assert.equal(planBudget(goal(), invalid).overCap, true);

    const within = {
      ...sixTasks,
      tasks: sixTasks.tasks.map((task) => ({ ...task, costCredits: 10 })),
    };
    const allowed = planBudget(goal(), within);
    assert.equal(allowed.overCap, false);
    assert.equal(allowed.totalCredits, 60);
  });

  it("should gate every unknown action kind without a consumed Approval", () => {
    const gate = {
      approvals: new ApprovalStore(),
      spaceId: "spc_cafe",
      runId: "run_plan",
    };
    for (const kind of [
      "pay",
      "book",
      "post",
      "re_ask",
      "activate",
      "wire_money",
    ]) {
      assert.throws(
        () =>
          assertConsumedApproval(gate, {
            ...budget,
            kind: kind as ProposedAction["kind"],
          }),
        (error: unknown) =>
          error instanceof ApprovalError && error.code === "approval_required",
      );
    }
  });

  it("should void the Approval when the actionDigest does not match the consumed action", () => {
    const approvals = new ApprovalStore();
    const approval = approvals.request("spc_cafe", "run_plan", budget, START);
    approvals.decide(approval.id, "approved", "usr_owner", START);
    assert.throws(
      () =>
        approvals.consume(
          approval.id,
          "spc_cafe",
          {
            ...budget,
            costCredits: 90,
            what: "Budget: 90 credits for 6 tasks",
          },
          "run_plan",
          START,
        ),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_mismatch",
    );
    assert.equal(approvals.get(approval.id).status, "voided");
  });

  it("should include sorted task costs in the digest and void when the items change", () => {
    const items = [
      { taskId: "tsk_a", costCredits: 10 },
      { taskId: "tsk_b", costCredits: 20 },
    ];
    const withItems: ProposedAction = { ...budget, items };
    const reordered: ProposedAction = {
      ...budget,
      items: [...items].reverse(),
    };
    const changed: ProposedAction = {
      ...budget,
      items: [
        { taskId: "tsk_a", costCredits: 10 },
        { taskId: "tsk_b", costCredits: 25 },
      ],
    };
    const approvals = new ApprovalStore();
    const approval = approvals.request(
      "spc_cafe",
      "run_plan",
      withItems,
      START,
    );
    assert.equal(
      approval.actionDigest,
      approvals.request("spc_cafe", "run_plan2", reordered, START).actionDigest,
    );
    assert.notEqual(
      approval.actionDigest,
      approvals.request("spc_cafe", "run_plan3", changed, START).actionDigest,
    );
    approvals.decide(approval.id, "approved", "usr_owner", START);
    assert.throws(
      () =>
        approvals.consume(approval.id, "spc_cafe", changed, "run_plan", START),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_mismatch",
    );
    assert.equal(approvals.get(approval.id).status, "voided");
  });

  it("should stop before planning when the goal is paused or past its due date", () => {
    const paused = { ...goal(), status: "paused" as const };
    assert.equal(
      stopBeforeCheckIn(paused, { checkIns: 0, checkInsWithoutGain: 0 }, START),
      "owner",
    );
    const late = new Date("2027-04-01T09:00:00Z");
    assert.equal(
      stopBeforeCheckIn(goal(), { checkIns: 0, checkInsWithoutGain: 0 }, late),
      "due_passed",
    );
    assert.equal(
      stopBeforeCheckIn(
        goal(),
        { checkIns: 12, checkInsWithoutGain: 0 },
        START,
      ),
      "max_check_ins",
    );
    assert.equal(
      stopBeforeCheckIn(goal(), { checkIns: 3, checkInsWithoutGain: 3 }, START),
      "no_progress",
    );
  });
});
