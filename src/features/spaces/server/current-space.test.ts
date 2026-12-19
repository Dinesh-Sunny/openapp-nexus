// Integration against real Neon rows: the current Space cookie is validated on
// every read; unknown, invalid or deleted ids fall back to the most recent real
// Space and never auto-select the demo Space; selectSpace sets the httpOnly
// cookie only for an existing Space. Cleans its own rows.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, describe, it } from "node:test";
import { eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { closeDb } from "../../../db/index.ts";
import * as schema from "../../../db/schema/index.ts";
import { DEMO_SPACE_ID, SPACE_COOKIE } from "../constants.ts";
import {
  parseSpaceCookie,
  resolveCurrentSpace,
  spaceCookieHeader,
} from "./current-space.ts";
import { handleSelectSpace } from "./spaces.ts";

const url = process.env.DATABASE_URL;

describe("Current Space cookie against Neon", {
  skip: !url && "DATABASE_URL not set",
}, () => {
  const client = postgres(url ?? "");
  const db = drizzle(client, { schema });
  const createdIds: string[] = [];
  let createdDemo = false;

  after(async () => {
    if (createdIds.length > 0) {
      await db
        .delete(schema.spaces)
        .where(inArray(schema.spaces.id, createdIds));
    }
    if (createdDemo) {
      await db.delete(schema.spaces).where(eq(schema.spaces.id, DEMO_SPACE_ID));
    }
    await client.end();
    await closeDb();
  });

  async function makeSpace(
    id: string,
    createdAt: string,
    status: "active" | "deleted" = "active",
  ): Promise<string> {
    await db.insert(schema.spaces).values({
      id,
      name: `Space ${id}`,
      type: "business",
      agentMode: "ask_first",
      allowPromotion: false,
      status,
      createdAt: new Date(createdAt),
      updatedAt: new Date(createdAt),
    });
    createdIds.push(id);
    return id;
  }

  it("should ignore unknown, malformed and deleted cookie ids and fall back to the most recent real Space, never demo", async () => {
    const tag = randomUUID().slice(0, 8);
    const older = await makeSpace(
      `spc_test_old_${tag}`,
      "2001-01-01T00:00:00Z",
    );
    const newer = await makeSpace(
      `spc_test_new_${tag}`,
      "2030-01-01T00:00:00Z",
    );
    const deleted = await makeSpace(
      `spc_test_del_${tag}`,
      "2040-01-01T00:00:00Z",
      "deleted",
    );
    // If the demo Space is missing, add one newer than every real Space to
    // prove the fallback still prefers a real Space over demo.
    const [existingDemo] = await db
      .select({ id: schema.spaces.id })
      .from(schema.spaces)
      .where(eq(schema.spaces.id, DEMO_SPACE_ID))
      .limit(1);
    if (!existingDemo) {
      await makeSpace(DEMO_SPACE_ID, "2050-01-01T00:00:00Z");
      createdDemo = true;
    }

    assert.equal(parseSpaceCookie(null), null);
    assert.equal(parseSpaceCookie("other=1; openapp_space=; a=b"), null);
    assert.equal(parseSpaceCookie(`${SPACE_COOKIE}=spc_abc; a=b`), "spc_abc");

    const fallback = await resolveCurrentSpace(db, null);
    assert.equal(fallback?.id, newer, "most recent real Space, not demo");

    const unknown = await resolveCurrentSpace(db, "spc_missing_xyz");
    assert.equal(unknown?.id, newer);

    const staleDeleted = await resolveCurrentSpace(db, deleted);
    assert.equal(staleDeleted?.id, newer);

    const valid = await resolveCurrentSpace(db, older);
    assert.equal(valid?.id, older);
  });

  it("should set the httpOnly cookie on select only when the Space exists", async () => {
    const tag = randomUUID().slice(0, 8);
    const spaceId = await makeSpace(
      `spc_test_sel_${tag}`,
      "2025-01-01T00:00:00Z",
    );

    const header = spaceCookieHeader(spaceId);
    assert.match(header, new RegExp(`^${SPACE_COOKIE}=${spaceId};`));
    assert.match(header, /HttpOnly/);
    assert.match(header, /SameSite=Lax/);
    assert.match(header, /Path=\//);

    const ok = await handleSelectSpace(
      new Request(`http://localhost/api/spaces/${spaceId}/select`, {
        method: "POST",
      }),
      spaceId,
    );
    assert.equal(ok.status, 204);
    assert.equal(ok.headers.get("set-cookie"), header);

    const missing = await handleSelectSpace(
      new Request("http://localhost/api/spaces/spc_missing/select", {
        method: "POST",
      }),
      "spc_missing",
    );
    assert.equal(missing.status, 404);
    assert.equal(missing.headers.get("set-cookie"), null);
  });
});
