// Integration: real Neon rows + real planner model run. create goal -> plan ->
// tasks and one budget Approval waiting -> approve -> tasks queued and Approval
// consumed -> second approve refused. Cleans up its own Space rows.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, describe, it } from "node:test";
import { and, eq, isNotNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "../../db/schema/index.ts";
import {
  createGoal,
  decideApproval,
  PlanError,
  planGoal,
} from "./server/service.ts";

const url = process.env.DATABASE_URL;
// Needs both the database and a live Fireworks key (the planner is a real model run).
const skip =
  !url || !process.env.FIREWORKS_API_KEY
    ? "DATABASE_URL and FIREWORKS_API_KEY are required for the live planner flow"
    : false;

describe("Goal plan to budget approval against Neon", { skip }, () => {
  const client = postgres(url ?? "");
  const db = drizzle(client, { schema });
  const spaceIds: string[] = [];

  after(async () => {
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

  it("should create a goal, plan tasks and one budget Approval, then queue tasks once approved", async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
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

    const [template] = await db
      .select({ id: schema.playbookTemplates.id })
      .from(schema.playbookTemplates)
      .where(
        and(
          eq(schema.playbookTemplates.status, "live"),
          isNotNull(schema.playbookTemplates.embedding),
        ),
      )
      .limit(1);
    assert.ok(template, "seed a live playbook template first");

    const goal = await createGoal(db, {
      spaceId,
      title: "40 extra brunch covers a week",
      target: { unit: "covers_per_week", value: 40 },
      dueOn: "2027-03-31",
      maxCreditsPerCheckIn: 60,
      checkInEvery: "weekly",
      isInFocus: true,
    });
    assert.equal(goal.status, "planned");

    const started = Date.now();
    const run = await planGoal(db, goal.id, template.id);
    const elapsedMs = Date.now() - started;
    assert.equal(run.kind, "plan");
    assert.equal(run.agentId, "planner");
    assert.equal(run.status, "waiting");
    assert.equal(run.waitingFor?.type, "approval");
    assert.ok(run.modelVersion.length > 0);
    assert.ok(run.steps && run.steps.length >= 2);
    assert.ok(run.nextPlan && run.nextPlan.length > 0);

    const tasks = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.spaceId, spaceId));
    assert.ok(tasks.length >= 3 && tasks.length <= 6);
    assert.ok(tasks.every((task) => task.status === "planned"));
    assert.ok(tasks.every((task) => task.brief && task.channel));
    assert.ok(tasks.every((task) => Number.isInteger(task.estimatedCredits)));
    const totalCredits = tasks.reduce(
      (sum, task) => sum + (task.estimatedCredits ?? 0),
      0,
    );
    assert.ok(totalCredits <= goal.maxCreditsPerCheckIn);

    const approvalId = run.waitingFor?.id;
    assert.ok(approvalId);
    const [approval] = await db
      .select()
      .from(schema.approvals)
      .where(eq(schema.approvals.id, approvalId));
    assert.equal(approval?.status, "waiting_for_you");
    assert.equal(approval?.kind, "pay");
    assert.equal(approval?.costCredits, totalCredits);
    assert.equal(
      approval?.what,
      `Budget: ${totalCredits} credits for ${tasks.length} tasks`,
    );
    assert.ok(approval?.actionDigest);

    const requested = await db
      .select()
      .from(schema.events)
      .where(
        and(
          eq(schema.events.spaceId, spaceId),
          eq(schema.events.type, "approval.requested"),
        ),
      );
    assert.equal(requested.length, 1);

    const approved = await decideApproval(db, {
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
    const [playbook] = await db
      .select()
      .from(schema.playbooks)
      .where(eq(schema.playbooks.spaceId, spaceId));
    assert.equal(playbook?.status, "running");
    const [finishedRun] = await db
      .select()
      .from(schema.agentRuns)
      .where(eq(schema.agentRuns.id, run.id));
    assert.equal(finishedRun?.status, "done");
    assert.equal(finishedRun?.waitingFor, null);

    await assert.rejects(
      () => decideApproval(db, { approvalId, decision: "approve" }),
      (error: unknown) =>
        error instanceof PlanError && error.code === "approval_used",
    );
    console.log(`[goal-plan] live plan took ${elapsedMs} ms`);
  });

  it("should void a budget Approval when the stored actionDigest does not match", async () => {
    const spaceId = `spc_test_${randomUUID().slice(0, 8)}`;
    await db.insert(schema.spaces).values({
      id: spaceId,
      name: "Digest Café",
      type: "business",
      agentMode: "ask_first",
      allowPromotion: false,
      status: "active",
    });
    spaceIds.push(spaceId);
    const approvalId = `apv_${randomUUID().slice(0, 8)}`;
    await db.insert(schema.approvals).values({
      id: approvalId,
      spaceId,
      subject: { type: "task", id: "tsk_missing" },
      kind: "pay",
      what: "Budget: 55 credits for 6 tasks",
      why: "Tampered after creation",
      costCredits: 55,
      actionDigest: "0".repeat(64),
      expiresAt: new Date(Date.now() + 60_000),
      status: "waiting_for_you",
    });
    await assert.rejects(
      () => decideApproval(db, { approvalId, decision: "approve" }),
      (error: unknown) =>
        error instanceof PlanError && error.code === "approval_changed",
    );
    const [voided] = await db
      .select()
      .from(schema.approvals)
      .where(eq(schema.approvals.id, approvalId));
    assert.equal(voided?.status, "voided");
  });
});
