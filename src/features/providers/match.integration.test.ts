// Integration against real Neon rows with a stub matcher: match -> offer ->
// accept -> Approval kind accept consumed once -> task assigned to the
// provider; a second accept is refused; decline offers the job to the next
// proposed creator. Cleans its own rows.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, describe, it } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "../../db/schema/index.ts";
import { localEmbed } from "../../lib/ai/fallback.ts";
import { EMBEDDING_DIMENSIONS, OFFLINE_MODEL } from "../../lib/ai/models.ts";
import { decideApproval } from "../goal-plan/index.ts";
import type { MatcherInput, MatcherRunResult } from "./agent.ts";
import {
  acceptJob,
  declineJob,
  listProviderJobs,
  MatchError,
  matchTask,
  offerMatch,
} from "./server/service.ts";

const url = process.env.DATABASE_URL;

function offlineEmbed(inputs: string[]) {
  return Promise.resolve({
    vectors: inputs.map((input) => localEmbed(input, EMBEDDING_DIMENSIONS)),
    model: OFFLINE_MODEL,
    offline: true,
  });
}

function stubMatcher(input: MatcherInput): Promise<MatcherRunResult> {
  const now = new Date().toISOString();
  const picks = input.candidates.slice(0, 2).map((candidate, index) => ({
    providerId: candidate.id,
    fitReasons: [
      `Shared niche: ${candidate.niches[0] ?? "food"}`,
      `Near ${candidate.location}`,
    ],
    suggestedAngle:
      index === 0
        ? "Shoot the window seats in morning light."
        : "Film a 20s vertical pour clip.",
  }));
  return Promise.resolve({
    picks,
    model: "stub-matcher",
    steps: [
      {
        action: "Called list_candidates",
        because: "Read the vector-filtered candidate creators",
        tool: "list_candidates",
        occurredAt: now,
      },
      {
        action: "Ranked creators with stub-matcher",
        because: "Pick up to 3 creators by shared niche, location and platform",
        tool: "submit_matches",
        occurredAt: now,
      },
    ],
    usedCredits: 1,
    startedAt: now,
    endedAt: now,
  });
}

describe("Provider match and job accept against Neon", {
  skip: !url && "DATABASE_URL not set",
}, () => {
  const client = postgres(url ?? "");
  const db = drizzle(client, { schema });
  const spaceIds: string[] = [];
  const providerIds: string[] = [];
  const taskIds: string[] = [];
  const goalIds: string[] = [];
  const matchIds: string[] = [];

  after(async () => {
    const scopes = [...taskIds, ...matchIds];
    if (scopes.length > 0) {
      await db
        .delete(schema.idempotencyKeys)
        .where(inArray(schema.idempotencyKeys.scopeId, scopes));
    }
    for (const spaceId of spaceIds) {
      await db
        .delete(schema.idempotencyKeys)
        .where(inArray(schema.idempotencyKeys.scopeId, [spaceId]));
      await db.delete(schema.events).where(eq(schema.events.spaceId, spaceId));
      await db
        .delete(schema.matches)
        .where(eq(schema.matches.spaceId, spaceId));
      await db
        .delete(schema.approvals)
        .where(eq(schema.approvals.spaceId, spaceId));
      await db
        .delete(schema.agentRuns)
        .where(eq(schema.agentRuns.spaceId, spaceId));
      await db.delete(schema.tasks).where(eq(schema.tasks.spaceId, spaceId));
      await db
        .delete(schema.playbooks)
        .where(eq(schema.playbooks.spaceId, spaceId));
      await db.delete(schema.goals).where(eq(schema.goals.spaceId, spaceId));
      await db.delete(schema.spaces).where(eq(schema.spaces.id, spaceId));
    }
    if (providerIds.length > 0) {
      await db
        .delete(schema.providers)
        .where(inArray(schema.providers.id, providerIds));
    }
    await client.end();
  });

  async function makeFixtures() {
    const suffix = randomUUID().slice(0, 8);
    const spaceId = `spc_match_${suffix}`;
    const goalId = `gol_match_${suffix}`;
    const playbookId = `pbk_match_${suffix}`;
    const taskIdsForSpace = [`tsk_match_a_${suffix}`, `tsk_match_b_${suffix}`];
    const providerA = `prv_test_a_${suffix}`;
    const providerB = `prv_test_b_${suffix}`;
    spaceIds.push(spaceId);
    goalIds.push(goalId);
    taskIds.push(...taskIdsForSpace);
    providerIds.push(providerA, providerB);

    await db.insert(schema.spaces).values({
      id: spaceId,
      name: "Test Café",
      type: "business",
      location: "Wembley Park, London",
      agentMode: "ask_first",
      allowPromotion: false,
      status: "active",
    });
    await db.insert(schema.goals).values({
      id: goalId,
      spaceId,
      title: "40 extra brunch covers a week",
      targetUnit: "covers_per_week",
      targetValue: 40,
      dueOn: "2027-03-31",
      status: "running",
    });
    await db.insert(schema.playbooks).values({
      id: playbookId,
      spaceId,
      goalId,
      title: "Loyalty program plus win-back email and text",
      priority: 1,
      status: "running",
    });
    await db.insert(schema.tasks).values(
      taskIdsForSpace.map((id, index) => ({
        id,
        spaceId,
        playbookId,
        title:
          index === 0
            ? "Film three Saturday brunch clips"
            : "Shoot the brunch menu photos",
        type: "content",
        brief:
          "Hook: fresh bakes. Format: 20s vertical. Deliverable: 3 clips for Instagram and TikTok.",
        channel: "instagram",
        assignee: { type: "agent" as const, agentId: "planner" },
        estimatedCredits: 10,
        status: "queued" as const,
      })),
    );
    const providerRows = [
      {
        id: providerA,
        name: "Maya Okafor",
        location: "Wembley Park, London",
        niches: ["food", "cafe", "brunch"],
        platforms: ["instagram", "tiktok"],
        rate: { amount: 12_000, currency: "GBP" },
        verified: true,
        bio: "Café and brunch photographer shooting morning light.",
        isDemo: true,
        embedding: localEmbed(
          "Maya Okafor. Wembley Park, London. Niches: food, cafe, brunch. Platforms: instagram, tiktok. Café and brunch photographer.",
          EMBEDDING_DIMENSIONS,
        ),
        embeddingModel: OFFLINE_MODEL,
      },
      {
        id: providerB,
        name: "Priya Shah",
        location: "Kingsbury, London",
        niches: ["video", "short-form", "food"],
        platforms: ["tiktok", "instagram"],
        rate: { amount: 15_000, currency: "GBP" },
        verified: true,
        bio: "Short-form video producer editing vertical clips.",
        isDemo: true,
        embedding: localEmbed(
          "Priya Shah. Kingsbury, London. Niches: video, short-form, food. Platforms: tiktok, instagram. Short-form video producer.",
          EMBEDDING_DIMENSIONS,
        ),
        embeddingModel: OFFLINE_MODEL,
      },
    ];
    await db.insert(schema.providers).values(providerRows);
    return { spaceId, taskIds: taskIdsForSpace, providerA, providerB };
  }

  it("should match, offer, accept and assign a task, refusing a second accept, and decline to the next creator", async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
    const {
      spaceId,
      taskIds: [taskA, taskB],
      providerA,
    } = await makeFixtures();
    assert.ok(taskA && taskB);

    const matched = await matchTask(db, spaceId, taskA, {
      runMatcher: stubMatcher,
      embed: offlineEmbed,
      idempotencyKey: "match-1",
    });
    assert.equal(matched.run.agentId, "matcher");
    assert.equal(matched.run.kind, "task");
    assert.equal(matched.run.modelVersion, "stub-matcher");
    assert.equal(matched.run.status, "done");
    assert.ok((matched.run.steps ?? []).some((step) => step.tool === "embed"));
    assert.equal(matched.matches.length, 2);
    const [offered, proposed] = matched.matches;
    assert.ok(offered && proposed);
    assert.equal(offered.status, "offered");
    assert.equal(proposed.status, "proposed");
    assert.equal(offered.rank, 1);
    assert.equal(proposed.rank, 2);

    // Idempotent replay returns the same matches.
    const replay = await matchTask(db, spaceId, taskA, {
      runMatcher: stubMatcher,
      embed: offlineEmbed,
      idempotencyKey: "match-1",
    });
    assert.equal(replay.matches[0]?.id, offered.id);

    // Offering the second match withdraws the first offer.
    matchIds.push(offered.id, proposed.id);
    const offeredSecond = await offerMatch(db, spaceId, proposed.id, {
      idempotencyKey: "offer-1",
    });
    assert.equal(offeredSecond.status, "offered");
    const offeredBack = await offerMatch(db, spaceId, offered.id, {
      idempotencyKey: "offer-2",
    });
    assert.equal(offeredBack.status, "offered");

    // Accept creates the gated Approval; approving consumes it once.
    const approval = await acceptJob(db, spaceId, offered.id, {
      idempotencyKey: "accept-1",
    });
    assert.equal(approval.kind, "accept");
    assert.equal(approval.status, "waiting_for_you");
    assert.equal(approval.amount?.amount, 12_000);

    const decided = await decideApproval(db, spaceId, {
      approvalId: approval.id,
      decision: "approve",
    });
    assert.equal(decided.status, "consumed");

    const [taskRow] = await db
      .select()
      .from(schema.tasks)
      .where(eq(schema.tasks.id, taskA));
    assert.equal(taskRow?.status, "booked");
    assert.deepEqual(taskRow?.assignee, {
      type: "provider",
      providerId: providerA,
    });

    // Second accept is refused with approval_used.
    await assert.rejects(
      () => acceptJob(db, spaceId, offered.id, { idempotencyKey: "accept-2" }),
      (error: unknown) =>
        error instanceof MatchError && error.code === "approval_used",
    );

    // Declining on the second task keeps it offered to the next creator.
    const matchedB = await matchTask(db, spaceId, taskB, {
      runMatcher: stubMatcher,
      embed: offlineEmbed,
      idempotencyKey: "match-b",
    });
    matchIds.push(...matchedB.matches.map((match) => match.id));
    const firstOffer = matchedB.matches.find(
      (match) => match.status === "offered",
    );
    const nextProposed = matchedB.matches.find(
      (match) => match.status === "proposed",
    );
    assert.ok(firstOffer && nextProposed);
    const declined = await declineJob(db, spaceId, firstOffer.id, {
      idempotencyKey: "decline-1",
    });
    assert.equal(declined.status, "declined");
    const afterDecline = await db
      .select()
      .from(schema.matches)
      .where(eq(schema.matches.taskId, taskB));
    assert.equal(
      afterDecline.find((match) => match.id === nextProposed.id)?.status,
      "offered",
    );

    const jobs = await listProviderJobs(db, providerA);
    assert.ok ?? undefined;
    assert.ok(
      jobs.some((job) => job.taskId === taskA && job.status === "accepted"),
    );
  });
});
