// Integration against real Neon rows: create goal -> plan (stub planner) ->
// tasks and one budget Approval waiting -> approve -> tasks queued and Approval
// consumed once; expired, raced, tampered and declined approvals behave; a
// separate live planner run skips without FIREWORKS_API_KEY. Cleans its rows.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, describe, it } from "node:test";
import { and, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "../../db/schema/index.ts";
import { actionDigest } from "../../lib/goal-loop/approvals.ts";
import type { PlannerInput, PlannerRunResult } from "./agent.ts";
import {
  createGoal,
  decideApproval,
  PlanError,
  planGoal,
} from "./server/service.ts";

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
          title: "Post the launch carousel",
          brief:
            "Hook: five reasons to visit. Format: carousel. Deliverable: 5 slides.",
          channel: "instagram",
          costCredits: 15,
          dueOn: input.goal.dueOn,
          waitsFor: [0],
        },
        {
          title: "Send the win-back email",
          brief:
            "Hook: we saved your table. Format: 120 words. Deliverable: one email.",
          channel: "email",
          costCredits: 5,
          dueOn: input.goal.dueOn,
          waitsFor: [0],
        },
      ],
      nextPlan: "Run the three tasks and review results.",
    },
    model: "stub-planner",
    steps: [
      {
        action: "Called get_playbook",
        because: "Read the chosen playbook",
        tool: "get_playbook",
        occurredAt: now,
      },
      {
        action: "Wrote the plan with stub-planner",
        because: "Three tasks within the cap",
        tool: "submit_plan",
        occurredAt: now,
      },
    ],
    usedCredits: 1,
    startedAt: now,
    endedAt: now,
  });
}

describe("Goal plan to budget approval against Neon", {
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
    for (const spaceId of spaceIds) {
      await db.delete(schema.events).where(eq(schema.events.spaceId, spaceId));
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
    await client.end();
  });

  async function makeSpace(): Promise<string> {
    const spaceId = `spc_test_${randomUUID().slice(0, 8)}`;
    await db.insert(schema.spaces).values({
      id: spaceId,
      name: "Test Café",
      type: "business",
      agentMode: "ask_first",
      allowPromotion: false,
      status: "active",
    });
    spaceIds.push(spaceId);
    await db.insert(schema.knowledgeItems).values({
      id: `kno_${randomUUID().slice(0, 8)}`,
      spaceId,
      kind: "fact",
      scope: "space",
      scopeId: spaceId,
      text: "Artisan coffee and brunch in Wembley Park, London",
      source: "website",
      isPrivate: false,
      status: "saved",
    });
    return spaceId;
  }

  async function makeGoal(
    spaceId: string,
    maxCreditsPerCheckIn = 60,
  ): Promise<string> {
    const goal = await createGoal(db, spaceId, {
      title: "40 extra brunch covers a week",
      target: { unit: "covers_per_week", value: 40 },
      dueOn: "2027-03-31",
      maxCreditsPerCheckIn,
      checkInEvery: "weekly",
      isInFocus: true,
    });
    goalIds.push(goal.id);
    return goal.id;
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

  it("should create a goal, plan tasks and one budget Approval, replay the plan and queue tasks once approved", async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
    const spaceId = await makeSpace();
    const templateId = await liveTemplateId();
    const goalId = await makeGoal(spaceId);

    const run = await planGoal(db, spaceId, goalId, templateId, {
      runPlanner: stubPlanner,
      idempotencyKey: "plan-key-1",
    });
    assert.equal(run.kind, "plan");
    assert.equal(run.agentId, "planner");
    assert.equal(run.status, "waiting");
    assert.equal(run.waitingFor?.type, "approval");
    assert.equal(run.modelVersion, "stub-planner");

    const tasks = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceId));
    assert.equal(tasks.length, 3);
    assert.ok(tasks.every((task) => task.status === "planned"));
    assert.ok(tasks.every((task) => task.brief && task.channel));
    const totalCredits = tasks.reduce(
      (sum, task) => sum + (task.estimatedCredits ?? 0),
      0,
    );
    assert.equal(totalCredits, 30);

    const approvalId = run.waitingFor?.id;
    assert.ok(approvalId);
    const [approval] = await db
      .select()
      .from(schema.approvals)
      .where(
        and(
          eq(schema.approvals.id, approvalId),
          eq(schema.approvals.spaceId, spaceId),
        ),
      );
    assert.equal(approval?.status, "waiting_for_you");
    assert.equal(approval?.kind, "pay");
    assert.equal(approval?.costCredits, totalCredits);
    assert.equal(approval?.what, `Budget: ${totalCredits} credits for 3 tasks`);
    const expectedDigest = actionDigest(spaceId, {
      kind: "pay",
      taskId: approval?.subject.id ?? "",
      what: approval?.what ?? "",
      because: approval?.why ?? "",
      costCredits: totalCredits,
      items: tasks.map((task) => ({
        taskId: task.id,
        costCredits: task.estimatedCredits ?? 0,
      })),
    });
    assert.equal(approval?.actionDigest, expectedDigest);

    // Replaying the same Idempotency-Key returns the stored run and adds nothing.
    const replay = await planGoal(db, spaceId, goalId, templateId, {
      runPlanner: stubPlanner,
      idempotencyKey: "plan-key-1",
    });
    assert.equal(replay.id, run.id);
    const tasksAfterReplay = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceId));
    assert.equal(tasksAfterReplay.length, 3);
    const approvalsAfterReplay = await db
      .select()
      .from(schema.approvals)
      .where(eq(schema.approvals.spaceId, spaceId));
    assert.equal(approvalsAfterReplay.length, 1);

    // A different key while a budget is waiting is refused.
    await assert.rejects(
      () =>
        planGoal(db, spaceId, goalId, templateId, {
          runPlanner: stubPlanner,
          idempotencyKey: "plan-key-2",
        }),
      (error: unknown) =>
        error instanceof PlanError &&
        error.status === 409 &&
        error.code === "approval_pending",
    );

    const approved = await decideApproval(db, spaceId, {
      approvalId,
      decision: "approve",
    });
    assert.equal(approved.status, "consumed");
    assert.ok(approved.consumedAt);

    const queued = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceId));
    assert.ok(queued.every((task) => task.status === "queued"));
    const [finishedRun] = await db
      .select()
      .from(schema.agentRuns)
      .where(eq(schema.agentRuns.id, run.id));
    assert.equal(finishedRun?.status, "done");
    assert.equal(finishedRun?.waitingFor, null);
    const queuedEvents = await db
      .select()
      .from(schema.events)
      .where(
        and(
          eq(schema.events.spaceId, spaceId),
          eq(schema.events.type, "task.queued"),
        ),
      );
    assert.equal(queuedEvents.length, queued.length);

    await assert.rejects(
      () => decideApproval(db, spaceId, { approvalId, decision: "approve" }),
      (error: unknown) =>
        error instanceof PlanError && error.code === "approval_used",
    );
  });

  it("should refuse an expired Approval and mark it expired for approve and decline", async () => {
    const spaceId = await makeSpace();
    const makeExpired = async () => {
      const id = `apv_${randomUUID().slice(0, 8)}`;
      await db.insert(schema.approvals).values({
        id,
        spaceId,
        subject: { type: "task", id: "tsk_missing" },
        kind: "pay",
        what: "Budget: 30 credits for 3 tasks",
        costCredits: 30,
        actionDigest: "0".repeat(64),
        expiresAt: new Date(Date.now() - 60_000),
        status: "waiting_for_you",
      });
      return id;
    };

    for (const decision of ["approve", "decline"] as const) {
      const approvalId = await makeExpired();
      await assert.rejects(
        () => decideApproval(db, spaceId, { approvalId, decision }),
        (error: unknown) =>
          error instanceof PlanError && error.code === "approval_expired",
      );
      const [expired] = await db
        .select()
        .from(schema.approvals)
        .where(eq(schema.approvals.id, approvalId));
      assert.equal(expired?.status, "expired");
    }
  });

  it("should let exactly one of two concurrent approvals succeed", async () => {
    const spaceId = await makeSpace();
    const templateId = await liveTemplateId();
    const goalId = await makeGoal(spaceId);
    const run = await planGoal(db, spaceId, goalId, templateId, {
      runPlanner: stubPlanner,
    });
    const approvalId = run.waitingFor?.id;
    assert.ok(approvalId);

    const results = await Promise.allSettled([
      decideApproval(db, spaceId, { approvalId, decision: "approve" }),
      decideApproval(db, spaceId, { approvalId, decision: "approve" }),
    ]);
    const fulfilled = results.filter((result) => result.status === "fulfilled");
    const rejected = results.filter(
      (result): result is PromiseRejectedResult => result.status === "rejected",
    );
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    const reason = rejected[0]?.reason;
    assert.ok(
      reason instanceof PlanError && reason.code === "approval_used",
      `expected approval_used, got ${String(reason)}`,
    );

    const [approval] = await db
      .select()
      .from(schema.approvals)
      .where(eq(schema.approvals.id, approvalId));
    assert.equal(approval?.status, "consumed");
    const consumedEvents = await db
      .select()
      .from(schema.events)
      .where(
        and(
          eq(schema.events.spaceId, spaceId),
          eq(schema.events.type, "approval.consumed"),
        ),
      );
    assert.equal(consumedEvents.length, 1);
    const tasks = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceId));
    assert.ok(tasks.every((task) => task.status === "queued"));
  });

  it("should void the Approval when the task costs no longer match the digest", async () => {
    const spaceId = await makeSpace();
    const templateId = await liveTemplateId();
    const goalId = await makeGoal(spaceId);
    const run = await planGoal(db, spaceId, goalId, templateId, {
      runPlanner: stubPlanner,
    });
    const approvalId = run.waitingFor?.id;
    assert.ok(approvalId);
    const [firstTask] = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceId))
      .limit(1);
    assert.ok(firstTask);
    await db
      .update(schema.tasks)
      .set({ estimatedCredits: (firstTask.estimatedCredits ?? 0) + 1 })
      .where(eq(schema.tasks.id, firstTask.id));

    await assert.rejects(
      () => decideApproval(db, spaceId, { approvalId, decision: "approve" }),
      (error: unknown) =>
        error instanceof PlanError && error.code === "approval_mismatch",
    );
    const [voided] = await db
      .select()
      .from(schema.approvals)
      .where(eq(schema.approvals.id, approvalId));
    assert.equal(voided?.status, "voided");
    const tasks = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceId));
    assert.ok(tasks.every((task) => task.status === "planned"));
  });

  it("should fail closed with 422 when the plan is over the credit cap", async () => {
    const spaceId = await makeSpace();
    const templateId = await liveTemplateId();
    const goalId = await makeGoal(spaceId, 10);
    await assert.rejects(
      () =>
        planGoal(db, spaceId, goalId, templateId, { runPlanner: stubPlanner }),
      (error: unknown) =>
        error instanceof PlanError &&
        error.status === 422 &&
        error.code === "over_credit_cap",
    );
    const tasks = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceId));
    assert.equal(tasks.length, 0);
    const runs = await db
      .select()
      .from(schema.agentRuns)
      .where(eq(schema.agentRuns.spaceId, spaceId));
    assert.equal(runs.length, 1);
    assert.equal(runs[0]?.status, "failed");
    assert.equal(runs[0]?.failureClass, "failed_closed");
  });

  it("should decline without spending and stop the planner run", async () => {
    const spaceId = await makeSpace();
    const templateId = await liveTemplateId();
    const goalId = await makeGoal(spaceId);
    const run = await planGoal(db, spaceId, goalId, templateId, {
      runPlanner: stubPlanner,
    });
    const approvalId = run.waitingFor?.id;
    assert.ok(approvalId);
    const declined = await decideApproval(db, spaceId, {
      approvalId,
      decision: "decline",
    });
    assert.equal(declined.status, "declined");
    const tasks = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceId));
    assert.ok(tasks.every((task) => task.status === "planned"));
    const [stoppedRun] = await db
      .select()
      .from(schema.agentRuns)
      .where(eq(schema.agentRuns.id, run.id));
    assert.equal(stoppedRun?.status, "stopped");
    assert.equal(stoppedRun?.waitingFor, null);
  });

  it("should plan with the live planner model when FIREWORKS_API_KEY is set", {
    skip:
      !process.env.FIREWORKS_API_KEY &&
      "FIREWORKS_API_KEY not set; live planner run skipped",
  }, async () => {
    const spaceId = await makeSpace();
    const templateId = await liveTemplateId();
    const goalId = await makeGoal(spaceId);
    const started = Date.now();
    const run = await planGoal(db, spaceId, goalId, templateId);
    console.log(`[goal-plan] live plan took ${Date.now() - started} ms`);
    assert.equal(run.status, "waiting");
    assert.equal(run.waitingFor?.type, "approval");
    const tasks = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceId));
    assert.ok(tasks.length >= 3 && tasks.length <= 6);
    assert.ok(tasks.every((task) => task.status === "planned"));
    const totalCredits = tasks.reduce(
      (sum, task) => sum + (task.estimatedCredits ?? 0),
      0,
    );
    assert.ok(totalCredits <= 60);
  });
});
