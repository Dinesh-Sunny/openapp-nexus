import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ApprovalError, ApprovalStore } from "../goal-loop/approvals.ts";
import { GoalLoop } from "../goal-loop/loop.ts";
import type {
  ExecuteContext,
  Executor,
  Goal,
  PlanInput,
  Planner,
  PlanResult,
  ProposedAction,
} from "../goal-loop/types.ts";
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

function toolInput(action: ProposedAction) {
  return {
    taskId: action.taskId,
    what: action.what,
    because: action.because,
    costCredits: action.costCredits,
    ...(action.amount ? { amount: action.amount } : {}),
  };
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

  it("should refuse an unknown action kind without an Approval", () => {
    const unknown = {
      ...gated("pay"),
      kind: "wire_money" as ProposedAction["kind"],
    };
    assert.throws(
      () =>
        assertConsumedApproval(
          {
            approvals: new ApprovalStore(),
            spaceId: "spc_cafe",
            runId: "run_1",
          },
          unknown,
        ),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_required",
    );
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
    const result = await pay.invoke(toolInput(action));
    assert.equal(result, "done:out_1");
    assert.equal(performed.length, 1);
  });

  it("should refuse a second pay with the same Approval", async () => {
    const action = gated("pay");
    const approvals = new ApprovalStore();
    const approval = approvals.request("spc_cafe", "run_1", action, START);
    approvals.decide(approval.id, "approved", "usr_owner", START);
    approvals.consume(approval.id, "spc_cafe", action, "run_1", START);
    const performed: ProposedAction[] = [];
    const tools = createActionTools({
      approvals,
      spaceId: "spc_cafe",
      runId: "run_1",
      approvalId: approval.id,
      perform: async (ran) => {
        performed.push(ran);
        return { outputId: "out_1" };
      },
    });
    const pay = tools.find((candidate) => candidate.name === "pay");
    assert.ok(pay);
    assert.equal(await pay.invoke(toolInput(action)), "done:out_1");
    await assert.rejects(
      () => pay.invoke(toolInput(action)),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_used",
    );
    assert.equal(performed.length, 1);
  });
});

const START_GOAL = new Date("2027-01-04T09:00:00Z");

const goal = (): Goal => ({
  id: "gol_test",
  spaceId: "spc_cafe",
  title: "40 extra brunch covers a week",
  target: { unit: "covers_per_week", value: 40 },
  dueOn: "2027-03-31",
  status: "planned",
  isInFocus: true,
  createdAt: START_GOAL.toISOString(),
  updatedAt: START_GOAL.toISOString(),
  etag: "1",
  checkInEvery: "weekly",
  maxCheckIns: 12,
  noProgressCheckIns: 3,
  maxCreditsPerCheckIn: 60,
});

const boost: ProposedAction = {
  kind: "pay",
  taskId: "tsk_boost",
  what: "Boost the Saturday brunch post",
  because: "Organic reach dropped",
  costCredits: 5,
  amount: { amount: 2500, currency: "GBP" },
};

class BoostPlanner implements Planner {
  async plan(input: PlanInput): Promise<PlanResult> {
    return { nextPlan: `Check-in ${input.checkInNumber}`, actions: [boost] };
  }
}

class GatedToolExecutor implements Executor {
  readonly #approvals: ApprovalStore;
  readonly #performed: ProposedAction[];

  constructor(approvals: ApprovalStore, performed: ProposedAction[]) {
    this.#approvals = approvals;
    this.#performed = performed;
  }

  async execute(
    action: ProposedAction,
    context: ExecuteContext,
  ): Promise<{ gain: number; outputId?: string }> {
    if (action.kind === "draft") return { gain: 0 };
    const approval = this.#approvals.findConsumed(
      context.spaceId,
      action,
      context.runId,
    );
    if (!approval) {
      throw new ApprovalError(
        "approval_required",
        `${action.kind} for ${action.taskId} needs a consumed Approval`,
      );
    }
    const tools = createActionTools({
      approvals: this.#approvals,
      spaceId: context.spaceId,
      runId: context.runId,
      approvalId: approval.id,
      perform: async (ran) => {
        this.#performed.push(ran);
        return { outputId: `out_${this.#performed.length}` };
      },
    });
    const tool = tools.find((candidate) => candidate.name === action.kind);
    assert.ok(tool);
    const result = await tool.invoke(toolInput(action));
    const outputId =
      typeof result === "string" && result.startsWith("done:")
        ? result.slice("done:".length)
        : undefined;
    return { gain: 0, ...(outputId ? { outputId } : {}) };
  }
}

describe("Gated tool harness with GoalLoop", () => {
  it("should run across two check-ins and pay once per consumed Approval", async () => {
    const approvals = new ApprovalStore();
    const performed: ProposedAction[] = [];
    const runIds: string[] = [];
    let now = START_GOAL;
    const executor: Executor = {
      execute: async (action, context) => {
        runIds.push(context.runId);
        return new GatedToolExecutor(approvals, performed).execute(
          action,
          context,
        );
      },
    };
    const loop = new GoalLoop(goal(), {
      planner: new BoostPlanner(),
      executor,
      approvals,
      clock: { now: () => now },
      agentId: "agt_growth",
      modelVersion: "test-model",
      promptVersion: "1",
    });

    const first = await loop.checkIn();
    assert.ok(first.kind === "ran" && first.run.status === "waiting");
    const firstApprovalId =
      first.kind === "ran"
        ? (first.run.steps?.find((step) => step.receipt)?.receipt?.id ?? "")
        : "";
    assert.equal(performed.length, 0);

    approvals.decide(firstApprovalId, "approved", "usr_owner", now);
    now = new Date(now.getTime() + 86_400_000);
    const second = await loop.checkIn();
    assert.ok(second.kind === "ran" && second.run.status === "done");
    assert.deepEqual(performed, [boost]);
    assert.equal(second.kind === "ran" && second.run.outputIds?.[0], "out_1");

    now = new Date(now.getTime() + 86_400_000);
    const third = await loop.checkIn();
    assert.ok(third.kind === "ran" && third.run.status === "waiting");
    const thirdApprovalId =
      third.kind === "ran"
        ? (third.run.steps?.find((step) => step.receipt)?.receipt?.id ?? "")
        : "";
    assert.notEqual(thirdApprovalId, firstApprovalId);
    assert.equal(performed.length, 1);

    approvals.decide(thirdApprovalId, "approved", "usr_owner", now);
    now = new Date(now.getTime() + 86_400_000);
    const fourth = await loop.checkIn();
    assert.ok(fourth.kind === "ran" && fourth.run.status === "done");
    assert.equal(performed.length, 2);
    assert.equal(fourth.kind === "ran" && fourth.run.outputIds?.[0], "out_2");
    assert.equal(runIds.length, 2);
    assert.notEqual(runIds[0], runIds[1]);
  });
});
