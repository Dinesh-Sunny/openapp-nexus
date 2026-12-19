// Integration against real Neon rows: a goal, playbook, tasks, approval and
// run created in Space B are invisible to list/get handlers with Space A's
// cookie; selecting Space B (contract selectSpace Set-Cookie) makes them
// visible. Cleans its own rows.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, describe, it } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { closeDb } from "../../db/index.ts";
import * as schema from "../../db/schema/index.ts";
import { SPACE_COOKIE } from "../spaces/constants.ts";
import { handleSelectSpace } from "../spaces/server/spaces.ts";
import type { PlannerInput, PlannerRunResult } from "./agent.ts";
import {
  handleCreateGoal,
  handleGetGoal,
  handleListAgentRuns,
  handleListApprovals,
  handleListTasks,
} from "./server/handlers.ts";
import { planGoal } from "./server/service.ts";

const url = process.env.DATABASE_URL;

function stubPlanner(input: PlannerInput): Promise<PlannerRunResult> {
  const now = new Date().toISOString();
  return Promise.resolve({
    plan: {
      tasks: [
        {
          title: "Film three Saturday clips",
          brief:
            "Hook: fresh bakes. Format: 20s vertical. Deliverable: 3 clips.",
          channel: "instagram",
          costCredits: 10,
          dueOn: input.goal.dueOn,
          waitsFor: [],
        },
        {
          title: "Send the win-back email",
          brief:
            "Hook: we saved your table. Format: 120 words. Deliverable: one email.",
          channel: "email",
          costCredits: 5,
          dueOn: input.goal.dueOn,
          waitsFor: [],
        },
      ],
      nextPlan: "Run the two tasks and review results.",
    },
    model: "stub-planner",
    steps: [],
    usedCredits: 1,
    startedAt: now,
    endedAt: now,
  });
}

function cookieHeader(spaceId: string): string {
  return `${SPACE_COOKIE}=${spaceId}`;
}

describe("Space scoping of goal-plan handlers against Neon", {
  skip: !url && "DATABASE_URL not set",
}, () => {
  const client = postgres(url ?? "");
  const db = drizzle(client, { schema });
  const spaceIds: string[] = [];
  const goalIds: string[] = [];

  after(async () => {
    if (goalIds.length > 0) {
      await db
        .delete(schema.idempotencyKeys)
        .where(inArray(schema.idempotencyKeys.scopeId, goalIds));
    }
    if (spaceIds.length > 0) {
      await db
        .delete(schema.idempotencyKeys)
        .where(inArray(schema.idempotencyKeys.scopeId, spaceIds));
      for (const spaceId of spaceIds) {
        await db
          .delete(schema.events)
          .where(eq(schema.events.spaceId, spaceId));
        await db
          .delete(schema.dependencies)
          .where(eq(schema.dependencies.spaceId, spaceId));
        await db.delete(schema.tasks).where(eq(schema.tasks.spaceId, spaceId));
        await db
          .delete(schema.approvals)
          .where(eq(schema.approvals.spaceId, spaceId));
        await db
          .delete(schema.agentRuns)
          .where(eq(schema.agentRuns.spaceId, spaceId));
        await db
          .delete(schema.playbooks)
          .where(eq(schema.playbooks.spaceId, spaceId));
        await db.delete(schema.goals).where(eq(schema.goals.spaceId, spaceId));
        await db
          .delete(schema.knowledgeItems)
          .where(eq(schema.knowledgeItems.spaceId, spaceId));
        await db.delete(schema.spaces).where(eq(schema.spaces.id, spaceId));
      }
    }
    await client.end();
    await closeDb();
  });

  async function makeSpace(createdAt: string): Promise<string> {
    const spaceId = `spc_test_${randomUUID().slice(0, 8)}`;
    await db.insert(schema.spaces).values({
      id: spaceId,
      name: "Test Space",
      type: "business",
      agentMode: "ask_first",
      allowPromotion: false,
      status: "active",
      createdAt: new Date(createdAt),
      updatedAt: new Date(createdAt),
    });
    spaceIds.push(spaceId);
    return spaceId;
  }

  async function liveTemplateId(): Promise<string> {
    const [template] = await db
      .select({ id: schema.playbookTemplates.id })
      .from(schema.playbookTemplates)
      .where(eq(schema.playbookTemplates.status, "live"))
      .limit(1);
    assert.ok(template, "seed a live playbook template first");
    return template.id;
  }

  it("should hide Space B goal, playbook tasks, approval and run from Space A and show them after selecting B", async () => {
    const tag = randomUUID().slice(0, 8);
    const spaceA = await makeSpace("2025-01-01T00:00:00Z");
    const spaceB = await makeSpace("2025-06-01T00:00:00Z");

    const createResponse = await handleCreateGoal(
      new Request("http://localhost/api/goals", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "idempotency-key": `goal-key-${tag}`,
          cookie: cookieHeader(spaceB),
        },
        body: JSON.stringify({
          title: "40 extra brunch covers a week",
          target: { unit: "covers_per_week", value: 40 },
          dueOn: "2027-03-31",
          maxCreditsPerCheckIn: 60,
          checkInEvery: "weekly",
          isInFocus: true,
        }),
      }),
    );
    assert.equal(createResponse.status, 201);
    const goal = (await createResponse.json()) as {
      id: string;
      spaceId: string;
    };
    assert.equal(goal.spaceId, spaceB);
    goalIds.push(goal.id);

    const templateId = await liveTemplateId();
    const run = await planGoal(db, spaceB, goal.id, templateId, {
      runPlanner: stubPlanner,
      idempotencyKey: `plan-key-${tag}`,
    });
    assert.equal(run.kind, "plan");
    const approvalId = run.waitingFor?.id;
    assert.ok(approvalId);

    const [playbook] = await db
      .select({ id: schema.playbooks.id })
      .from(schema.playbooks)
      .where(eq(schema.playbooks.goalId, goal.id))
      .limit(1);
    assert.ok(playbook, "planner created the playbook in Space B");
    const bTasks = await db
      .select({ id: schema.tasks.id })
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceB));
    assert.equal(bTasks.length, 2);

    async function listIds(
      path: string,
      spaceId: string,
    ): Promise<{ items: { id: string }[] }> {
      const request = new Request(
        `http://localhost/api/${path}?spaceId=${spaceId}`,
        { headers: { cookie: cookieHeader(spaceId) } },
      );
      const response =
        path === "tasks"
          ? await handleListTasks(request)
          : path === "approvals"
            ? await handleListApprovals(request)
            : await handleListAgentRuns(request);
      assert.equal(response.status, 200);
      return (await response.json()) as { items: { id: string }[] };
    }

    // With Space A's cookie, Space B's rows are invisible.
    assert.deepEqual((await listIds("tasks", spaceA)).items, []);
    assert.deepEqual((await listIds("approvals", spaceA)).items, []);
    assert.deepEqual((await listIds("agent-runs", spaceA)).items, []);
    const crossGoal = await handleGetGoal(
      new Request(`http://localhost/api/goals/${goal.id}`, {
        headers: { cookie: cookieHeader(spaceA) },
      }),
      goal.id,
    );
    assert.equal(crossGoal.status, 404);

    // Switch to B through the contract select op and reuse its Set-Cookie.
    const selectResponse = await handleSelectSpace(
      new Request(`http://localhost/api/spaces/${spaceB}/select`, {
        method: "POST",
        headers: { cookie: cookieHeader(spaceA) },
      }),
      spaceB,
    );
    assert.equal(selectResponse.status, 204);
    const setCookie = selectResponse.headers.get("set-cookie");
    assert.ok(setCookie);
    const selectedCookie = setCookie.split(";")[0] ?? "";
    assert.equal(selectedCookie, cookieHeader(spaceB));

    const tasksRequest = new Request(
      `http://localhost/api/tasks?spaceId=${spaceB}`,
      { headers: { cookie: selectedCookie } },
    );
    const tasks = (await (await handleListTasks(tasksRequest)).json()) as {
      items: { id: string }[];
    };
    assert.deepEqual(
      tasks.items.map((task) => task.id).sort(),
      bTasks.map((task) => task.id).sort(),
    );

    const approvalsRequest = new Request(
      `http://localhost/api/approvals?spaceId=${spaceB}`,
      { headers: { cookie: selectedCookie } },
    );
    const approvals = (await (
      await handleListApprovals(approvalsRequest)
    ).json()) as { items: { id: string }[] };
    assert.deepEqual(
      approvals.items.map((approval) => approval.id),
      [approvalId],
    );

    const runsRequest = new Request(
      `http://localhost/api/agent-runs?spaceId=${spaceB}`,
      { headers: { cookie: selectedCookie } },
    );
    const runs = (await (await handleListAgentRuns(runsRequest)).json()) as {
      items: { id: string }[];
    };
    assert.ok(runs.items.some((entry) => entry.id === run.id));

    const ownGoal = await handleGetGoal(
      new Request(`http://localhost/api/goals/${goal.id}`, {
        headers: { cookie: selectedCookie },
      }),
      goal.id,
    );
    assert.equal(ownGoal.status, 200);
  });
});
