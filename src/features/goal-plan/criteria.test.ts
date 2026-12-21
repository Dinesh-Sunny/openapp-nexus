// Plans from criteria (OOUX 20 Dec 2026): each Task keeps its criterion, its
// agent and a "done when" line; a missing or out-of-range index leaves no link.
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPlannerPrompt } from "./agent.ts";
import {
  type PlannerPlan,
  planRequestSchema,
  taskDraftSchema,
} from "./schema.ts";
import { clampDue, planTaskRows } from "./server/service.ts";

const draft = (extra: Partial<PlannerPlan["tasks"][number]> = {}) =>
  taskDraftSchema.parse({
    title: "Read the rules",
    brief: "Read every rule and list the deadlines",
    channel: "web",
    costCredits: 0,
    dueOn: "2026-12-30",
    ...extra,
  });

test("tasks keep their criterion, agent and done-when line", () => {
  const plan: PlannerPlan = {
    tasks: [
      draft({ criterion: 1, agent: "scout", doneWhen: "every date is listed" }),
      draft({ agent: "owner" }),
      draft({ criterion: 9 }),
    ],
    nextPlan: "Read the rules first",
  };
  const rows = planTaskRows(plan, {
    spaceId: "spc",
    playbookId: "pbk",
    taskIds: ["t0", "t1", "t2"],
    runId: "run",
    criterionIds: ["crt_a", "crt_b"],
  });
  assert.equal(rows[0]?.criterionId, "crt_b");
  assert.deepEqual(rows[0]?.assignee, { type: "agent", agentId: "scout" });
  assert.equal(rows[0]?.checklist?.[0]?.text, "Done when every date is listed");
  assert.deepEqual(rows[1]?.assignee, { type: "owner" });
  assert.equal(rows[1]?.criterionId, null);
  assert.equal(rows[2]?.criterionId, null);
  assert.deepEqual(rows[2]?.assignee, { type: "agent", agentId: "creator" });
});

test("planning needs no picked Playbook", () => {
  assert.equal(planRequestSchema.safeParse({}).success, true);
});

test("the planner sees the criteria by index and no pattern", () => {
  const prompt = buildPlannerPrompt({
    goal: {
      title: "Win the prize",
      targetUnit: "USD",
      targetValue: 400000,
      dueOn: "2027-01-05",
      maxCreditsPerCheckIn: 60,
    },
    playbook: null,
    criteria: ["Submit before 5 Jan", "Demo video with a human voice"],
    profile: [],
    rules: [],
  });
  assert.match(prompt, /"index": 1,\s+"text": "Demo video with a human voice"/);
  assert.match(prompt, /"pattern": null/);
});

test("task due dates stay between today and the Goal's due date", () => {
  const range = { from: "2026-12-20", to: "2027-01-05" };
  assert.equal(clampDue("2026-08-15", range), "2026-12-20");
  assert.equal(clampDue("2027-03-01", range), "2027-01-05");
  assert.equal(clampDue("2026-12-28", range), "2026-12-28");
});
