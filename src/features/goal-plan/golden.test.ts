// Golden fixture recorded 2026-12-19 by running the real planner Deep Agent once
// with FIREWORKS_API_KEY (model accounts/fireworks/models/deepseek-v4p1-flash)
// on the loyalty playbook + café profile, saving the structured result to
// __fixtures__/planner.golden.json.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { overCreditCap } from "../../lib/goal-loop/rails.ts";
import type { Goal } from "../../lib/goal-loop/types.ts";
import { type PlannerInput, runPlannerAgent } from "./agent.ts";
import { planSchema, validatePlan } from "./schema.ts";
import {
  planBudget,
  planDependencyRows,
  planTaskRows,
} from "./server/service.ts";

interface Fixture {
  input: PlannerInput;
  result: {
    plan: unknown;
    model: string;
    steps: { action: string; because: string; tool?: string }[];
    usedCredits: number;
    startedAt: string;
    endedAt: string;
  };
}

const fixture = JSON.parse(
  readFileSync(
    new URL("./__fixtures__/planner.golden.json", import.meta.url),
    "utf8",
  ),
) as Fixture;

const goal = (): Goal => ({
  id: "gol_golden",
  spaceId: "spc_cafe",
  title: fixture.input.goal.title,
  target: {
    unit: fixture.input.goal.targetUnit,
    value: fixture.input.goal.targetValue,
  },
  dueOn: fixture.input.goal.dueOn,
  status: "planned",
  isInFocus: true,
  createdAt: fixture.result.startedAt,
  updatedAt: fixture.result.startedAt,
  etag: "1",
  checkInEvery: "weekly",
  maxCheckIns: 12,
  noProgressCheckIns: 3,
  maxCreditsPerCheckIn: fixture.input.goal.maxCreditsPerCheckIn,
});

describe("Golden planner fixture", () => {
  it("should validate the recorded plan and map it to tasks, dependencies and one budget when replayed", () => {
    const plan = validatePlan(planSchema.parse(fixture.result.plan));
    assert.ok(plan.tasks.length >= 3 && plan.tasks.length <= 6);
    const budget = planBudget(goal(), plan);
    assert.equal(budget.overCap, false);
    assert.equal(
      budget.totalCredits,
      plan.tasks.reduce((sum, task) => sum + task.costCredits, 0),
    );
    assert.ok(budget.totalCredits <= fixture.input.goal.maxCreditsPerCheckIn);
    assert.equal(
      overCreditCap(
        { ...goal(), maxCreditsPerCheckIn: budget.totalCredits - 1 },
        budget.actions,
      ),
      true,
    );

    const ids = {
      spaceId: "spc_cafe",
      playbookId: "pbk_golden",
      taskIds: plan.tasks.map((_, index) => `tsk_${index}`),
      runId: "run_golden",
    };
    const rows = planTaskRows(plan, ids);
    assert.equal(rows.length, plan.tasks.length);
    rows.forEach((row, index) => {
      const draft = plan.tasks[index];
      assert.ok(draft);
      assert.equal(row.title, draft.title);
      assert.equal(row.brief, draft.brief);
      assert.equal(row.channel, draft.channel);
      assert.equal(row.estimatedCredits, draft.costCredits);
      assert.equal(row.status, "planned");
      assert.equal(row.requiresApproval, true);
      assert.equal(row.isPaid, draft.costCredits > 0);
      assert.equal(row.dueAt?.toISOString().slice(0, 10), draft.dueOn);
    });

    const expectedDependencies = plan.tasks.reduce(
      (sum, task) => sum + (task.waitsFor ?? []).length,
      0,
    );
    const dependencies = planDependencyRows(plan, ids, () => "dep_x");
    assert.equal(dependencies.length, expectedDependencies);
    for (const dependency of dependencies) {
      assert.equal(dependency.waiterType, "task");
      assert.equal(dependency.status, "active");
      assert.ok(ids.taskIds.includes(dependency.waiterId));
      assert.ok(ids.taskIds.includes(dependency.waitsForTaskId));
    }
    assert.equal(fixture.result.steps.length >= 2, true);
    assert.ok(
      fixture.result.steps.some((step) => step.tool === "get_playbook"),
    );
    assert.ok(fixture.result.model.length > 0);
  });

  it("should produce a schema-valid plan when the live planner runs on the fixture input", {
    skip:
      !process.env.FIREWORKS_API_KEY &&
      "FIREWORKS_API_KEY not set; live golden run skipped",
  }, async () => {
    const result = await runPlannerAgent(fixture.input);
    const parsed = planSchema.safeParse(result.plan);
    assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
    const plan = validatePlan(parsed.data);
    assert.ok(plan.tasks.length >= 3 && plan.tasks.length <= 6);
    for (const task of plan.tasks) {
      assert.ok(Number.isInteger(task.costCredits) && task.costCredits >= 0);
    }
    assert.ok(result.model.length > 0);
  });
});
