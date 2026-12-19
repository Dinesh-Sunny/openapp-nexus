// Integration against real Neon rows for the three routing decisions:
// create_new (Space + idea profile + KnowledgeItems), use_existing (matching
// Space, no new Space), and ask (one question, answer resumes). Demo is never
// a candidate and a resolver pick outside the caller's Spaces is rejected.
// Cleans its own rows.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { after, describe, it } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { closeDb } from "../../db/index.ts";
import * as schema from "../../db/schema/index.ts";
import { persistRead } from "../profile/persist.ts";
import { profileSchema } from "../profile/schema.ts";
import {
  archiveSpace,
  DEMO_SPACE_ID,
  handleAddKnowledge,
  handleArchiveSpace,
  handleUpdateSpace,
  spaceCookieHeader,
  updateSpace,
} from "../spaces/index.ts";
import type { ResolverRunResult } from "./agent.ts";
import {
  handleResolveSpace,
  loadSpaceCandidates,
  persistIdea,
} from "./index.ts";
import {
  type IdeaProfile,
  NEW_SPACE_VALUE,
  RESOLVER_CREATE_CAP_PER_HOUR,
  RESOLVER_PROMPT_VERSION,
  resolveAskAnswer,
  validateDecision,
} from "./schema.ts";

const url = process.env.DATABASE_URL;

const resolverFixture = JSON.parse(
  readFileSync(
    new URL("./__fixtures__/resolver.golden.json", import.meta.url),
    "utf8",
  ),
) as {
  input: { message: string };
  result: {
    decision: {
      decision: "use_existing" | "create_new" | "ask";
      spaceId?: string;
      proposedSpace?: {
        name: string;
        type: "business" | "app" | "creator" | "other";
        oneLine: string;
      };
      question?: string;
      options?: { label: string; value: string }[];
      reason: string;
    };
    model: string;
    steps: {
      action: string;
      because: string;
      tool?: string;
      occurredAt: string;
    }[];
    usedCredits: number;
    startedAt: string;
    endedAt: string;
    durationMs: number;
  };
};

const ideaFixture = JSON.parse(
  readFileSync(
    new URL("./__fixtures__/idea.golden.json", import.meta.url),
    "utf8",
  ),
) as { input: { text: string }; result: { profile: IdeaProfile } };

const profileFixture = JSON.parse(
  readFileSync(
    new URL(
      "../profile/__fixtures__/ginger-and-white.profile.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as { url: string; profile: unknown };

function recordedRun(
  decision: ResolverRunResult["decision"],
): ResolverRunResult {
  return {
    decision,
    model: resolverFixture.result.model,
    steps: resolverFixture.result.steps,
    usedCredits: resolverFixture.result.usedCredits,
    startedAt: resolverFixture.result.startedAt,
    endedAt: resolverFixture.result.endedAt,
    durationMs: resolverFixture.result.durationMs,
  };
}

function resolveRequest(message: string, tag: string): Request {
  return new Request("http://localhost/api/spaces/resolve", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": `test-${tag}`,
    },
    body: JSON.stringify({ message }),
  });
}

describe("Onboarding routing against Neon", {
  skip: !url && "DATABASE_URL not set",
}, () => {
  const client = postgres(url ?? "");
  const db = drizzle(client, { schema });
  const createdIds: string[] = [];

  after(async () => {
    if (createdIds.length > 0) {
      await db
        .delete(schema.knowledgeItems)
        .where(inArray(schema.knowledgeItems.spaceId, createdIds));
      await db
        .delete(schema.agentRuns)
        .where(inArray(schema.agentRuns.spaceId, createdIds));
      await db
        .delete(schema.idempotencyKeys)
        .where(inArray(schema.idempotencyKeys.scopeId, createdIds));
      await db
        .delete(schema.spaces)
        .where(inArray(schema.spaces.id, createdIds));
    }
    await client.end();
    await closeDb();
  });

  async function makeSpace(
    tag: string,
    name: string,
    website: string | null,
    createdAt: string,
  ): Promise<string> {
    const id = `spc_onb_${tag}_${randomUUID().slice(0, 6)}`;
    await db.insert(schema.spaces).values({
      id,
      name,
      type: "business",
      website,
      agentMode: "ask_first",
      allowPromotion: false,
      status: "active",
      createdAt: new Date(createdAt),
      updatedAt: new Date(createdAt),
    });
    createdIds.push(id);
    return id;
  }

  it("should create a Space, idea profile and KnowledgeItems when the resolver returns create_new", async () => {
    await migrate(db, { migrationsFolder: "./drizzle" });
    const tag = randomUUID().slice(0, 8);
    const response = await handleResolveSpace(
      resolveRequest(resolverFixture.input.message, tag),
      {
        db,
        runResolver: async () => recordedRun(resolverFixture.result.decision),
      },
    );
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      decision: string;
      spaceId: string;
      space: { id: string; name: string; type: string };
      proposedSpace: { name: string; type: string };
      run: {
        id: string;
        modelVersion: string;
        promptVersion: string;
        steps: unknown[];
        durationMs: number;
      };
    };
    assert.equal(body.decision, "create_new");
    assert.equal(
      body.space.name,
      resolverFixture.result.decision.proposedSpace?.name,
    );
    assert.equal(
      body.space.type,
      resolverFixture.result.decision.proposedSpace?.type,
    );
    assert.equal(body.spaceId, body.space.id);
    createdIds.push(body.space.id);
    assert.equal(body.run.modelVersion, resolverFixture.result.model);
    assert.equal(body.run.promptVersion, RESOLVER_PROMPT_VERSION);
    assert.equal(body.run.durationMs, resolverFixture.result.durationMs);
    assert.ok(body.run.steps.length >= 2);

    const [run] = await db
      .select()
      .from(schema.agentRuns)
      .where(eq(schema.agentRuns.id, body.run.id));
    assert.equal(run?.spaceId, body.space.id);
    assert.equal(run?.agentId, "space-resolver");
    assert.deepEqual(run?.subject, { type: "space", id: body.space.id });

    const saved = await persistIdea(db, {
      spaceId: body.space.id,
      profile: ideaFixture.result.profile,
      model: "glm-5p3-flash",
      steps: [
        {
          action: "Read the idea profile with glm-5p3-flash",
          because: "Only what you said",
          tool: "model",
          occurredAt: new Date().toISOString(),
        },
      ],
      usedCredits: 1,
      startedAt: new Date().toISOString(),
      endedAt: new Date().toISOString(),
    });
    const items = await db
      .select()
      .from(schema.knowledgeItems)
      .where(eq(schema.knowledgeItems.spaceId, body.space.id));
    const foundFields = (["what", "whoFor", "stage"] as const).filter(
      (field) => ideaFixture.result.profile[field].status === "found",
    );
    assert.equal(items.length, foundFields.length);
    assert.ok(items.every((item) => item.source === "owner"));
    assert.ok(items.every((item) => item.status === "suggested"));
    assert.ok(items.some((item) => item.kind === "brief"));

    const answer = await handleAddKnowledge(
      new Request("http://localhost/api/knowledge-items", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": `onb-answer-${tag}`,
          cookie: spaceCookieHeader(body.space.id),
        },
        body: JSON.stringify({
          spaceId: body.space.id,
          kind: "fact",
          scope: "space",
          scopeId: body.space.id,
          text: "Who is the channel mainly for? General entertainment viewers",
          source: "owner",
          evidence: "General entertainment viewers",
          isPrivate: false,
          isEstimated: false,
        }),
      }),
    );
    assert.equal(answer.status, 201);
    const answerItem = (await answer.json()) as { id: string; status: string };
    assert.equal(answerItem.status, "saved");
    assert.equal(saved.spaceId, body.space.id);

    // A link read targeting the chosen Space attaches there, no new Space.
    const read = await persistRead(db, {
      spaceId: body.space.id,
      url: profileFixture.url,
      pageTitle: "Ginger & White",
      profile: profileSchema.parse(profileFixture.profile),
      model: "glm-5p3-flash",
      steps: [],
      citations: [],
      usedCredits: 1,
      startedAt: new Date().toISOString(),
      endedAt: new Date().toISOString(),
    });
    assert.equal(read.spaceId, body.space.id);
    const [space] = await db
      .select()
      .from(schema.spaces)
      .where(eq(schema.spaces.id, body.space.id));
    assert.equal(space?.website, profileFixture.url);
  });

  it("should use an existing Space with a matching website and never match Demo", async () => {
    const tag = randomUUID().slice(0, 8);
    const older = await makeSpace(
      tag,
      "Ginger & White",
      "https://www.gingerandwhite.com/",
      "2001-01-01T00:00:00Z",
    );
    await makeSpace(tag, "Other Studio", null, "2002-01-01T00:00:00Z");
    const candidates = await loadSpaceCandidates(db);
    assert.ok(candidates.some((candidate) => candidate.id === older));
    assert.ok(!candidates.some((candidate) => candidate.id === DEMO_SPACE_ID));

    const response = await handleResolveSpace(
      resolveRequest("https://www.gingerandwhite.com/", `${tag}-use`),
      {
        db,
        runResolver: async () =>
          recordedRun({
            decision: "use_existing",
            spaceId: older,
            reason: "Same website as Ginger & White",
          }),
      },
    );
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      decision: string;
      spaceId: string;
      space: { id: string; name: string };
      run: { id: string };
    };
    assert.equal(body.decision, "use_existing");
    assert.equal(body.spaceId, older);
    assert.equal(body.space.name, "Ginger & White");
    const [run] = await db
      .select()
      .from(schema.agentRuns)
      .where(eq(schema.agentRuns.id, body.run.id));
    assert.equal(run?.spaceId, older);
  });

  it("should ask one question with 2+ Spaces and resume on the answer", async () => {
    const tag = randomUUID().slice(0, 8);
    const first = await makeSpace(
      tag,
      "Ginger & White",
      "https://www.gingerandwhite.com/",
      "2003-01-01T00:00:00Z",
    );
    await makeSpace(tag, "Maya Studio", null, "2004-01-01T00:00:00Z");
    const decision = {
      decision: "ask" as const,
      question: "Is this for Ginger & White or something new?",
      options: [
        { label: "New Space", value: NEW_SPACE_VALUE },
        { label: "Ginger & White", value: first },
      ],
      reason: "Could be either Space or a new one",
    };
    const response = await handleResolveSpace(
      resolveRequest("more covers on weekday afternoons", `${tag}-ask`),
      { db, runResolver: async () => recordedRun(decision) },
    );
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      decision: string;
      question: string;
      options: { label: string; value: string }[];
    };
    assert.equal(body.decision, "ask");
    assert.equal(body.question, decision.question);
    assert.equal(body.options.length, 2);
    assert.equal(body.options[0]?.value, NEW_SPACE_VALUE);
    assert.deepEqual(resolveAskAnswer(body.options, "Ginger & White"), {
      kind: "existing",
      spaceId: first,
    });
    assert.deepEqual(resolveAskAnswer(body.options, "New Space"), {
      kind: "new",
    });
    assert.equal(resolveAskAnswer(body.options, "something else"), null);

    // Answering resumes: rename and archive (Undo) follow the If-Match contract.
    const [space] = await db
      .select()
      .from(schema.spaces)
      .where(eq(schema.spaces.id, first));
    assert.ok(space);
    const renamed = await handleUpdateSpace(
      new Request(`http://localhost/api/spaces/${first}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/merge-patch+json",
          "If-Match": space.etag,
          cookie: spaceCookieHeader(first),
        },
        body: JSON.stringify({ name: "Ginger & White Coffee" }),
      }),
      first,
    );
    assert.equal(renamed.status, 200);
    const renamedBody = (await renamed.json()) as {
      name: string;
      etag: string;
    };
    assert.equal(renamedBody.name, "Ginger & White Coffee");
    assert.notEqual(renamedBody.etag, space.etag);

    const stale = await handleUpdateSpace(
      new Request(`http://localhost/api/spaces/${first}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/merge-patch+json",
          "If-Match": space.etag,
          cookie: spaceCookieHeader(first),
        },
        body: JSON.stringify({ name: "Stale" }),
      }),
      first,
    );
    assert.equal(stale.status, 412);
    const missing = await handleUpdateSpace(
      new Request(`http://localhost/api/spaces/${first}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/merge-patch+json",
          cookie: spaceCookieHeader(first),
        },
        body: JSON.stringify({ name: "No Etag" }),
      }),
      first,
    );
    assert.equal(missing.status, 428);

    const archived = await handleArchiveSpace(
      new Request(`http://localhost/api/spaces/${first}/archive`, {
        method: "POST",
        headers: {
          "If-Match": renamedBody.etag,
          cookie: spaceCookieHeader(first),
        },
      }),
      first,
    );
    assert.equal(archived.status, 200);
    const archivedBody = (await archived.json()) as { status: string };
    assert.equal(archivedBody.status, "deleted");
    const direct = await updateSpace(db, first, { name: "Gone" });
    assert.equal(direct, null);
    assert.equal(await archiveSpace(db, first), null);
  });

  it("should reject a resolver pick outside the caller's Spaces", async () => {
    const tag = randomUUID().slice(0, 8);
    const mine = await makeSpace(tag, "Mine", null, "2005-01-01T00:00:00Z");
    const theirs = await makeSpace(tag, "Theirs", null, "2006-01-01T00:00:00Z");
    const message = "more covers on weekday afternoons";

    const single = validateDecision(
      {
        decision: "use_existing",
        spaceId: theirs,
        reason: "Picked another Space",
      },
      [{ id: mine, name: "Mine" }],
      message,
    );
    assert.notEqual(single.decision, "use_existing");
    assert.notEqual(single.spaceId, theirs);

    const multi = validateDecision(
      {
        decision: "use_existing",
        spaceId: theirs,
        reason: "Picked another Space",
      },
      [
        { id: mine, name: "Mine" },
        { id: "spc_other", name: "Other" },
      ],
      message,
    );
    assert.equal(multi.decision, "ask");
    assert.ok(!multi.options?.some((option) => option.value === theirs));

    const demo = validateDecision(
      {
        decision: "use_existing",
        spaceId: DEMO_SPACE_ID,
        reason: "Picked the demo Space",
      },
      [{ id: mine, name: "Mine" }],
      message,
    );
    assert.equal(demo.decision, "create_new");

    const response = await handleResolveSpace(
      resolveRequest(message, `${tag}-foreign`),
      {
        db,
        runResolver: async () =>
          recordedRun({
            decision: "use_existing",
            spaceId: "spc_someone_else",
            reason: "Picked an unknown Space",
          }),
      },
    );
    assert.equal(response.status, 200);
    const body = (await response.json()) as {
      decision: string;
      spaceId?: string;
      space?: { id: string };
      options?: { value: string }[];
    };
    assert.notEqual(body.spaceId, "spc_someone_else");
    assert.notEqual(body.space?.id, "spc_someone_else");
    assert.ok(
      !body.options?.some((option) => option.value === "spc_someone_else"),
    );
  });

  it("should reject by-id writes to a Space that is not the current Space and to Demo", async () => {
    const tag = randomUUID().slice(0, 8);
    const current = await makeSpace(
      tag,
      "Current",
      null,
      "2007-01-01T00:00:00Z",
    );
    const other = await makeSpace(tag, "Other", null, "2008-01-01T00:00:00Z");
    const [otherRow] = await db
      .select()
      .from(schema.spaces)
      .where(eq(schema.spaces.id, other));
    assert.ok(otherRow);

    const patchOther = await handleUpdateSpace(
      new Request(`http://localhost/api/spaces/${other}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/merge-patch+json",
          "If-Match": otherRow.etag,
          cookie: spaceCookieHeader(current),
        },
        body: JSON.stringify({ name: "Hijacked" }),
      }),
      other,
    );
    assert.equal(patchOther.status, 404);

    const archiveOther = await handleArchiveSpace(
      new Request(`http://localhost/api/spaces/${other}/archive`, {
        method: "POST",
        headers: {
          "If-Match": otherRow.etag,
          cookie: spaceCookieHeader(current),
        },
      }),
      other,
    );
    assert.equal(archiveOther.status, 404);

    const knowledgeOther = await handleAddKnowledge(
      new Request("http://localhost/api/knowledge-items", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": `onb-cross-${tag}`,
          cookie: spaceCookieHeader(current),
        },
        body: JSON.stringify({
          spaceId: other,
          kind: "fact",
          scope: "space",
          text: "Should not save",
          isPrivate: false,
        }),
      }),
    );
    assert.equal(knowledgeOther.status, 404);

    const [stillOther] = await db
      .select()
      .from(schema.spaces)
      .where(eq(schema.spaces.id, other));
    assert.equal(stillOther?.name, "Other");
    assert.equal(stillOther?.status, "active");

    const demoPatch = await handleUpdateSpace(
      new Request(`http://localhost/api/spaces/${DEMO_SPACE_ID}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/merge-patch+json",
          "If-Match": "1",
          cookie: spaceCookieHeader(DEMO_SPACE_ID),
        },
        body: JSON.stringify({ name: "Changed demo" }),
      }),
      DEMO_SPACE_ID,
    );
    assert.equal(demoPatch.status, 403);
    const demoArchive = await handleArchiveSpace(
      new Request(`http://localhost/api/spaces/${DEMO_SPACE_ID}/archive`, {
        method: "POST",
        headers: {
          "If-Match": "1",
          cookie: spaceCookieHeader(DEMO_SPACE_ID),
        },
      }),
      DEMO_SPACE_ID,
    );
    assert.equal(demoArchive.status, 403);
    const demoKnowledge = await handleAddKnowledge(
      new Request("http://localhost/api/knowledge-items", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "Idempotency-Key": `onb-demo-${tag}`,
          cookie: spaceCookieHeader(DEMO_SPACE_ID),
        },
        body: JSON.stringify({
          spaceId: DEMO_SPACE_ID,
          kind: "fact",
          scope: "space",
          text: "Should not save on demo",
          isPrivate: false,
        }),
      }),
    );
    assert.equal(demoKnowledge.status, 403);
  });

  it("should cap resolver Space creation per caller per hour with 429", async () => {
    const tag = randomUUID().slice(0, 8);
    const spaceId = await makeSpace(
      tag,
      "Cap anchor",
      null,
      "2009-01-01T00:00:00Z",
    );
    const callerKey = `test-${tag}-cap`;
    const now = new Date();
    for (let index = 0; index < RESOLVER_CREATE_CAP_PER_HOUR; index += 1) {
      await db.insert(schema.agentRuns).values({
        id: `run_cap_${tag}_${index}`,
        spaceId,
        agentId: "space-resolver",
        kind: "task",
        subject: { type: "space", id: spaceId },
        modelVersion: resolverFixture.result.model,
        promptVersion: RESOLVER_PROMPT_VERSION,
        summary: "Routed the first message: create_new. Over cap",
        callerKey,
        status: "done",
        startedAt: now,
        endedAt: now,
      });
    }
    const response = await handleResolveSpace(
      new Request("http://localhost/api/spaces/resolve", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": callerKey,
        },
        body: JSON.stringify({ message: resolverFixture.input.message }),
      }),
      {
        db,
        runResolver: async () => {
          throw new Error("resolver must not run over the cap");
        },
      },
    );
    assert.equal(response.status, 429);
    assert.ok(response.headers.get("retry-after"));
  });
});
