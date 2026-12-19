import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import * as schema from "../../db/schema/index.ts";
import { persistRead } from "./persist.ts";
import { PROFILE_PROMPT_VERSION, profileSchema } from "./schema.ts";

const url = process.env.DATABASE_URL;

const profile = profileSchema.parse({
  whatTheySell: {
    status: "found",
    value: "Artisan coffee and brunch",
    source: { url: "https://example.com/", quote: "artisan coffee and brunch" },
  },
  whoTo: {
    status: "found",
    value: "Local families",
    source: { url: "https://example.com/", quote: "for local families" },
  },
  where: {
    status: "found",
    value: "Hampstead, London",
    source: { url: "https://example.com/", quote: "Hampstead, London" },
  },
  priceLevel: { status: "not_found", value: null, source: null },
  voice: {
    status: "found",
    value: "warm, local, friendly",
    source: { url: "https://example.com/", quote: "warm local friends" },
  },
  proof: {
    status: "found",
    value: ["best coffee in town"],
    source: { url: "https://example.com/", quote: "best coffee in town" },
  },
});

describe("Persist link read", { skip: !url && "DATABASE_URL not set" }, () => {
  const client = postgres(url ?? "");
  const db = drizzle(client, { schema });
  const createdSpaceIds: string[] = [];

  after(async () => {
    if (createdSpaceIds.length > 0) {
      await db
        .delete(schema.knowledgeItems)
        .where(inArray(schema.knowledgeItems.spaceId, createdSpaceIds));
      await db
        .delete(schema.agentRuns)
        .where(inArray(schema.agentRuns.spaceId, createdSpaceIds));
      await db
        .delete(schema.spaces)
        .where(inArray(schema.spaces.id, createdSpaceIds));
    }
    await client.end();
  });

  it("should write Space, KnowledgeItems and AgentRun when a read is persisted", async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
    const startedAt = new Date().toISOString();
    const saved = await persistRead(db, {
      url: "https://example.com/",
      pageTitle: "Example Cafe",
      profile,
      model: "accounts/fireworks/models/glm-5p3-flash",
      steps: [
        {
          action: "Fetched page",
          because: "Read the public page as the only source",
          tool: "fetch_page",
          occurredAt: startedAt,
        },
      ],
      citations: [
        {
          type: "web",
          id: "https://example.com/",
          title: "artisan coffee and brunch",
        },
      ],
      usedCredits: 2,
      startedAt,
      endedAt: new Date().toISOString(),
    });
    createdSpaceIds.push(saved.spaceId);

    const [space] = await db
      .select()
      .from(schema.spaces)
      .where(eq(schema.spaces.id, saved.spaceId));
    assert.equal(space?.name, "Example Cafe");
    assert.equal(space?.website, "https://example.com/");
    assert.equal(space?.type, "business");

    const items = await db
      .select()
      .from(schema.knowledgeItems)
      .where(eq(schema.knowledgeItems.spaceId, saved.spaceId));
    assert.equal(items.length, 5);
    assert.ok(items.every((item) => item.source === "website"));
    assert.ok(items.some((item) => item.kind === "tone"));

    const [run] = await db
      .select()
      .from(schema.agentRuns)
      .where(eq(schema.agentRuns.id, saved.agentRunId));
    assert.equal(run?.kind, "task");
    assert.equal(run?.status, "done");
    assert.equal(run?.modelVersion, "accounts/fireworks/models/glm-5p3-flash");
    assert.equal(run?.promptVersion, PROFILE_PROMPT_VERSION);
    assert.deepEqual(run?.subject, { type: "space", id: saved.spaceId });
    assert.equal(run?.steps?.length, 1);
    assert.equal(run?.usedCredits, 2);
    assert.equal(run?.outputIds?.length, 5);
  });
});
