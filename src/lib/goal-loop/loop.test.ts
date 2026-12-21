import assert from "node:assert/strict";
import { describe, it } from "node:test";
// The planner and executor are scripted stand-ins until a real model run is recorded as a golden fixture.
// TODO(t3): replace scripted planner/executor with a recorded golden run.
import { ApprovalError, ApprovalStore } from "./approvals.ts";
import { GoalLoop } from "./loop.ts";
import type {
  Executor,
  Goal,
  PlanInput,
  Planner,
  PlanResult,
  ProposedAction,
} from "./types.ts";

const START = new Date("2027-01-04T09:00:00Z");

const goal = (overrides: Partial<Goal> = {}): Goal =>
  Object.assign(
    {
      id: "gol_test",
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
    } satisfies Goal,
    overrides,
  );

const draft = (what: string, costCredits = 10): ProposedAction => ({
  kind: "draft",
  taskId: "tsk_posts",
  what,
  because: "Brunch posts brought covers last month",
  costCredits,
});

const boost: ProposedAction = {
  kind: "pay",
  taskId: "tsk_boost",
  what: "Boost the Saturday brunch post",
  because: "Organic reach dropped",
  costCredits: 5,
  amount: { amount: 2500, currency: "GBP" },
};

class ScriptedPlanner implements Planner {
  readonly seen: PlanInput[] = [];
  readonly #script: (input: PlanInput) => ProposedAction[];
  constructor(script: (input: PlanInput) => ProposedAction[]) {
    this.#script = script;
  }
  async plan(input: PlanInput): Promise<PlanResult> {
    this.seen.push(input);
    return {
      nextPlan: `Check-in ${input.checkInNumber}`,
      actions: this.#script(input),
    };
  }
}

class CountingExecutor implements Executor {
  readonly done: string[] = [];
  readonly #gainPerAction: number;
  constructor(gainPerAction: number) {
    this.#gainPerAction = gainPerAction;
  }
  async execute(action: ProposedAction) {
    this.done.push(action.what);
    return { gain: this.#gainPerAction, outputId: `out_${this.done.length}` };
  }
}

function setup(
  planner: Planner,
  executor: Executor,
  overrides: Partial<Goal> = {},
) {
  let now = START;
  const approvals = new ApprovalStore();
  const loop = new GoalLoop(goal(overrides), {
    planner,
    executor,
    approvals,
    clock: { now: () => now },
    agentId: "agt_growth",
    modelVersion: "test-model",
    promptVersion: "1",
  });
  return {
    loop,
    approvals,
    advanceDays: (days: number) =>
      (now = new Date(now.getTime() + days * 86_400_000)),
  };
}

describe("GoalLoop stop rules", () => {
  it("should stop with target_reached and mark the Goal done when progress meets the target", async () => {
    const { loop } = setup(
      new ScriptedPlanner(() => [draft("Post menu")]),
      new CountingExecutor(20),
    );
    await loop.checkIn();
    await loop.checkIn();
    const result = await loop.checkIn();
    assert.equal(result.kind, "stopped");
    assert.equal(loop.goal.stopReason, "target_reached");
    assert.equal(loop.goal.status, "done");
  });

  it("should stop with no_progress when Check-ins in a row bring no gain", async () => {
    const executor = new CountingExecutor(0);
    const { loop } = setup(
      new ScriptedPlanner(() => [draft("Post menu")]),
      executor,
      { noProgressCheckIns: 2 },
    );
    await loop.checkIn();
    await loop.checkIn();
    const result = await loop.checkIn();
    assert.deepEqual(
      result.kind === "stopped" && result.stopReason,
      "no_progress",
    );
    assert.equal(executor.done.length, 2);
  });

  it("should stop with max_check_ins when the Check-in limit is used up", async () => {
    const { loop } = setup(
      new ScriptedPlanner(() => [draft("Post menu")]),
      new CountingExecutor(1),
      {
        maxCheckIns: 2,
      },
    );
    await loop.checkIn();
    await loop.checkIn();
    assert.equal((await loop.checkIn()).kind, "stopped");
    assert.equal(loop.goal.stopReason, "max_check_ins");
  });

  it("should run nothing when a plan is over the credit cap", async () => {
    const executor = new CountingExecutor(5);
    const { loop } = setup(
      new ScriptedPlanner(() => [draft("Shoot", 50), draft("Edit", 20)]),
      executor,
    );
    const result = await loop.checkIn();
    assert.equal(result.kind, "stopped");
    assert.equal(loop.goal.stopReason, "credit_cap");
    assert.equal(executor.done.length, 0);
  });

  it("should stop with due_passed when the due date is past", async () => {
    const { loop, advanceDays } = setup(
      new ScriptedPlanner(() => []),
      new CountingExecutor(0),
      {
        dueOn: "2027-01-05",
      },
    );
    advanceDays(2);
    assert.equal((await loop.checkIn()).kind, "stopped");
    assert.equal(loop.goal.stopReason, "due_passed");
  });

  it("should run nothing when the owner has paused the Goal", async () => {
    const executor = new CountingExecutor(5);
    const { loop } = setup(
      new ScriptedPlanner(() => [draft("Post menu")]),
      executor,
    );
    loop.pause();
    assert.equal((await loop.checkIn()).kind, "stopped");
    assert.equal(loop.goal.stopReason, "owner");
    assert.equal(executor.done.length, 0);
  });
});

describe("GoalLoop approvals", () => {
  it("should ask once and never pay when no Approval exists", async () => {
    const executor = new CountingExecutor(5);
    const { loop, approvals } = setup(
      new ScriptedPlanner(() => [boost]),
      executor,
    );
    const first = await loop.checkIn();
    const second = await loop.checkIn();
    assert.equal(executor.done.length, 0);
    assert.ok(first.kind === "ran" && first.run.status === "waiting");
    const ids = [first, second].map((r) =>
      r.kind === "ran"
        ? r.run.steps?.find((step) => step.receipt)?.receipt?.id
        : undefined,
    );
    assert.equal(ids[0], ids[1]);
    assert.equal(approvals.get(ids[0] ?? "").status, "waiting_for_you");
  });

  it("should pay once and need a new yes when the owner approved", async () => {
    const executor = new CountingExecutor(5);
    const { loop, approvals } = setup(
      new ScriptedPlanner(() => [boost]),
      executor,
    );
    const first = await loop.checkIn();
    const approvalId =
      first.kind === "ran"
        ? (first.run.steps?.find((step) => step.receipt)?.receipt?.id ?? "")
        : "";
    approvals.decide(approvalId, "approved", "usr_owner", START);

    await loop.checkIn();
    assert.deepEqual(executor.done, [boost.what]);
    assert.equal(approvals.get(approvalId).status, "consumed");

    await loop.checkIn();
    assert.equal(executor.done.length, 1);
  });

  it("should void the Approval when the action changes", () => {
    const approvals = new ApprovalStore();
    const approval = approvals.request("spc_cafe", "run_1", boost, START);
    approvals.decide(approval.id, "approved", "usr_owner", START);
    const bigger = { ...boost, amount: { amount: 9900, currency: "GBP" } };
    assert.throws(
      () => approvals.consume(approval.id, "spc_cafe", bigger, "run_2", START),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_mismatch",
    );
    assert.equal(approvals.get(approval.id).status, "voided");
  });

  it("should refuse the Approval when it has expired", () => {
    const approvals = new ApprovalStore();
    const approval = approvals.request("spc_cafe", "run_1", boost, START);
    approvals.decide(approval.id, "approved", "usr_owner", START);
    const later = new Date(START.getTime() + 3 * 86_400_000);
    assert.throws(
      () => approvals.consume(approval.id, "spc_cafe", boost, "run_2", later),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_expired",
    );
  });
});

describe("GoalLoop steering", () => {
  it("should pass owner rules and the current gap when planning later Check-ins", async () => {
    const planner = new ScriptedPlanner(() => [draft("Post menu")]);
    const { loop } = setup(planner, new CountingExecutor(10));
    await loop.checkIn();
    loop.steer("No discount offers before January");
    await loop.checkIn();
    assert.deepEqual(planner.seen[1]?.rules, [
      "No discount offers before January",
    ]);
    assert.equal(planner.seen[1]?.gap.value, 30);
    assert.equal(loop.runs[1]?.gapAtStart?.value, 30);
  });
});

describe("GoalLoop review fixes", () => {
  it("should ask for an Approval when the action kind is activate", async () => {
    const executor = new CountingExecutor(5);
    const activate: ProposedAction = {
      ...boost,
      kind: "activate",
      what: "Activate the new skill",
      costCredits: 0,
    };
    const { loop } = setup(new ScriptedPlanner(() => [activate]), executor);
    const result = await loop.checkIn();
    assert.equal(executor.done.length, 0);
    assert.ok(result.kind === "ran" && result.run.status === "waiting");
  });

  it("should stop the remaining actions when the owner pauses mid Check-in", async () => {
    const executor = new CountingExecutor(1);
    let loopRef: GoalLoop | undefined;
    const pausing: Executor = {
      async execute(action) {
        loopRef?.pause();
        return executor.execute(action);
      },
    };
    const { loop } = setup(
      new ScriptedPlanner(() => [draft("First"), draft("Second")]),
      pausing,
    );
    loopRef = loop;
    const result = await loop.checkIn();
    assert.deepEqual(executor.done, ["First"]);
    assert.equal(loop.goal.status, "paused");
    assert.ok(result.kind === "ran" && result.run.status === "stopped");
  });

  it("should run nothing when a cost is not a whole non-negative number", async () => {
    for (const bad of [Number.NaN, -500, 1.5]) {
      const executor = new CountingExecutor(5);
      const { loop } = setup(
        new ScriptedPlanner(() => [draft("Shoot", bad), draft("Edit", 500)]),
        executor,
      );
      await loop.checkIn();
      assert.equal(loop.goal.stopReason, "credit_cap");
      assert.equal(executor.done.length, 0);
    }
  });

  it("should void the Approval when the cost or Space changes", () => {
    const approvals = new ApprovalStore();
    const approval = approvals.request("spc_cafe", "run_1", boost, START);
    approvals.decide(approval.id, "approved", "usr_owner", START);
    assert.equal(approvals.findUsable("spc_other", boost, START), undefined);
    assert.throws(
      () =>
        approvals.consume(
          approval.id,
          "spc_cafe",
          { ...boost, costCredits: 9999 },
          "run_2",
          START,
        ),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_mismatch",
    );
  });

  it("should match the Approval when the amount keys come in another order", () => {
    const approvals = new ApprovalStore();
    const approval = approvals.request("spc_cafe", "run_1", boost, START);
    approvals.decide(approval.id, "approved", "usr_owner", START);
    const reordered = { ...boost, amount: { currency: "GBP", amount: 2500 } };
    assert.equal(
      approvals.consume(approval.id, "spc_cafe", reordered, "run_2", START)
        .status,
      "consumed",
    );
  });

  it("should leave a done Goal unchanged when it is checked in again", async () => {
    const { loop } = setup(
      new ScriptedPlanner(() => [draft("Post menu")]),
      new CountingExecutor(40),
    );
    await loop.checkIn();
    await loop.checkIn();
    const result = await loop.checkIn();
    assert.equal(result.kind, "closed");
    assert.equal(loop.goal.status, "done");
    assert.equal(loop.goal.stopReason, "target_reached");
  });

  it("should refuse a late decision and ask again when the request has expired", async () => {
    const executor = new CountingExecutor(5);
    const { loop, approvals, advanceDays } = setup(
      new ScriptedPlanner(() => [boost]),
      executor,
    );
    const first = await loop.checkIn();
    const firstId =
      first.kind === "ran"
        ? (first.run.steps?.find((step) => step.receipt)?.receipt?.id ?? "")
        : "";
    advanceDays(3);
    assert.throws(
      () =>
        approvals.decide(
          firstId,
          "approved",
          "usr_owner",
          new Date(START.getTime() + 3 * 86_400_000),
        ),
      (error: unknown) =>
        error instanceof ApprovalError && error.code === "approval_expired",
    );
    const second = await loop.checkIn();
    const secondId =
      second.kind === "ran"
        ? second.run.steps?.find((step) => step.receipt)?.receipt?.id
        : undefined;
    assert.notEqual(secondId, firstId);
    assert.equal(executor.done.length, 0);
  });

  it("should not count waiting on the owner as no progress", async () => {
    const { loop } = setup(
      new ScriptedPlanner(() => [boost]),
      new CountingExecutor(0),
      { noProgressCheckIns: 2 },
    );
    for (let i = 0; i < 4; i += 1)
      assert.equal((await loop.checkIn()).kind, "ran");
  });
});
