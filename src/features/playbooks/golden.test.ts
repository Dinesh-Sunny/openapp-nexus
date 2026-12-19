import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { orderByRerank } from "./server/rank.ts";

interface Fixture {
  query: string;
  dimensions: number;
  queryEmbedding: number[];
  candidates: { id: string; title: string; text: string }[];
  rerankOutput: { index: number; score: number }[];
  finalOrder: string[];
  receipts: Record<
    string,
    { sourceUrl: string; sourceQuote: string; sourceExcerpt: string }
  >;
}

const fixture = JSON.parse(
  readFileSync(
    new URL("./__fixtures__/playbook-search.golden.json", import.meta.url),
    "utf8",
  ),
) as Fixture;

describe("Playbook search golden", () => {
  it("should rank the recorded candidates in the recorded order when replayed through rerank ordering", () => {
    const ranked = orderByRerank(fixture.candidates, fixture.rerankOutput, 3);
    assert.equal(ranked.length, 3);
    assert.deepEqual(
      ranked.map((item) => item.id),
      fixture.finalOrder,
    );
    for (const item of ranked) {
      assert.ok(item.matchScore >= 0 && item.matchScore <= 1);
    }
  });

  it("should keep each top playbook's receipt quote verbatim in its recorded source text when checked", () => {
    assert.equal(fixture.dimensions, 768);
    assert.equal(fixture.queryEmbedding.length, 768);
    for (const id of fixture.finalOrder) {
      const receipt = fixture.receipts[id];
      assert.ok(receipt, `missing receipt for ${id}`);
      assert.ok(receipt.sourceUrl.startsWith("https://"));
      assert.ok(receipt.sourceQuote.length > 0);
      assert.ok(
        receipt.sourceExcerpt.includes(receipt.sourceQuote),
        `receipt quote for ${id} is not in its recorded source text`,
      );
    }
  });
});
