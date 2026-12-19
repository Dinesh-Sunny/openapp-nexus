import assert from "node:assert/strict";
import { after, describe, it } from "node:test";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../../db/schema/index.ts";
import { DEFAULT_QUERY } from "./schema.ts";
import { searchPlaybooks } from "./server/search.ts";

// Integration test: real Neon rows + real embed/rerank path. Skips in CI-less
// local runs without DATABASE_URL or a Fireworks key (testing.md: DB
// integration tests skip without env; CI always provides both).
const url = process.env.DATABASE_URL;
const skip = !url || !process.env.FIREWORKS_API_KEY;

describe("Playbook search against the seeded database", { skip }, () => {
  const client = postgres(url ?? "");
  const db = drizzle(client, { schema });

  after(async () => {
    await client.end();
  });

  it("should return 3 ranked playbooks with receipts when searching the default cafe query", async () => {
    const { items: results, steps } = await searchPlaybooks(db, {
      q: DEFAULT_QUERY,
      pageSize: 3,
    });
    assert.equal(results.length, 3);
    assert.deepEqual(
      steps.map((step) => step.step),
      ["embed", "rerank"],
    );
    assert.ok(steps.every((step) => step.model.length > 0));
    for (const item of results) {
      assert.ok(item.sourceUrl?.startsWith("https://"));
      assert.ok(item.sourceQuote && item.sourceQuote.length > 0);
      assert.equal(typeof item.matchScore, "number");
      assert.ok(item.businessName && item.owner && item.result);
    }
    const scores = results.map((item) => item.matchScore ?? 0);
    assert.deepEqual(
      scores,
      [...scores].sort((left, right) => right - left),
    );
  });

  it("should list the seeded live templates when browsing without a query", async () => {
    const { items: results, steps } = await searchPlaybooks(db, {
      pageSize: 10,
    });
    assert.ok(results.length >= 4);
    assert.ok(results.every((item) => item.sourceUrl && item.sourceQuote));
    assert.equal(steps.length, 0);
  });
});
