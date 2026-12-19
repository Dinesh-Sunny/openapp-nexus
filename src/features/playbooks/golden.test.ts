import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { PLAYBOOKS } from "../../db/seed.ts";
import { localEmbed, localRerank } from "../../lib/ai/fallback.ts";
import { orderByRerank } from "./server/rank.ts";

interface Fixture {
  query: string;
  embedModel: string;
  rerankModel: string;
  offline: boolean;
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
  it("should reproduce the recorded embedding and rerank output when the offline fallback runs on the fixture query", () => {
    assert.equal(fixture.offline, true);
    assert.equal(fixture.embedModel, "offline-ranking");
    assert.equal(fixture.rerankModel, "offline-ranking");
    assert.equal(fixture.dimensions, 768);
    assert.deepEqual(
      localEmbed(fixture.query, fixture.dimensions),
      fixture.queryEmbedding,
    );
    const reranked = localRerank(
      fixture.query,
      fixture.candidates.map((candidate) => candidate.text),
    ).slice(0, fixture.rerankOutput.length);
    assert.deepEqual(reranked, fixture.rerankOutput);
  });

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

  it("should match every seeded playbook's sourceQuote and sourceUrl to its recorded receipt", () => {
    for (const playbook of PLAYBOOKS) {
      const receipt = fixture.receipts[playbook.id];
      assert.ok(receipt, `missing receipt for ${playbook.id}`);
      assert.equal(receipt.sourceUrl, playbook.sourceUrl);
      assert.equal(receipt.sourceQuote, playbook.sourceQuote);
      assert.ok(receipt.sourceUrl.startsWith("https://"));
      assert.ok(
        receipt.sourceExcerpt.includes(receipt.sourceQuote),
        `receipt quote for ${playbook.id} is not in its recorded source text`,
      );
    }
  });
});
