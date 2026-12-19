// Golden fixture recorded 2026-12-19 by running the real matcher Deep Agent
// once with FIREWORKS_API_KEY (model deepseek-v4p1-flash) on the demo creator
// personas; replays the deterministic local embedding ranking and validates
// the recorded output. Live matcher run skips without FIREWORKS_API_KEY.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { localEmbed } from "../../lib/ai/fallback.ts";
import { EMBEDDING_DIMENSIONS, OFFLINE_MODEL } from "../../lib/ai/models.ts";
import { type MatcherInput, runMatcherAgent } from "./agent.ts";
import { matcherSchema, validateMatcherPicks } from "./schema.ts";

interface Fixture {
  providerTexts: { id: string; text: string }[];
  input: MatcherInput;
  result: {
    picks: unknown;
    model: string;
    steps: { action: string; because: string; tool?: string }[];
    usedCredits: number;
    startedAt: string;
    endedAt: string;
  };
}

const fixture = JSON.parse(
  readFileSync(
    new URL("./__fixtures__/matcher.golden.json", import.meta.url),
    "utf8",
  ),
) as Fixture;

function cosine(left: number[], right: number[]): number {
  let dot = 0;
  let leftNorm = 0;
  let rightNorm = 0;
  for (let index = 0; index < left.length; index += 1) {
    const a = left[index] ?? 0;
    const b = right[index] ?? 0;
    dot += a * b;
    leftNorm += a * a;
    rightNorm += b * b;
  }
  return dot / (Math.sqrt(leftNorm) * Math.sqrt(rightNorm) || 1);
}

function offlineRanking(): string[] {
  const taskText = [
    fixture.input.task.title,
    fixture.input.task.brief ?? "",
    fixture.input.task.channel ? `Channel: ${fixture.input.task.channel}` : "",
    fixture.input.goal.title,
    fixture.input.goal.targetUnit,
  ]
    .filter((part) => part.length > 0)
    .join(". ");
  const query = localEmbed(taskText, EMBEDDING_DIMENSIONS);
  return fixture.providerTexts
    .map((provider) => ({
      id: provider.id,
      score: cosine(query, localEmbed(provider.text, EMBEDDING_DIMENSIONS)),
    }))
    .sort(
      (left, right) =>
        right.score - left.score || left.id.localeCompare(right.id),
    )
    .map((entry) => entry.id);
}

describe("Golden matcher fixture", () => {
  it("should validate the recorded picks against candidates and replay the deterministic offline ranking", () => {
    const parsed = matcherSchema.parse({ matches: fixture.result.picks });
    const picks = validateMatcherPicks(
      parsed.matches,
      fixture.input.candidates.map((candidate) => candidate.id),
    );
    assert.equal(picks.length, parsed.matches.length);
    assert.ok(picks.length >= 1 && picks.length <= 3);
    for (const pick of picks) {
      assert.ok(
        fixture.input.candidates.some(
          (candidate) => candidate.id === pick.providerId,
        ),
      );
      assert.ok(pick.fitReasons.length >= 1);
      assert.ok(pick.suggestedAngle.length > 0);
    }
    assert.ok(
      fixture.result.steps.some((step) => step.tool === "submit_matches"),
    );
    assert.ok(fixture.result.model.length > 0);

    // Offline ranking is deterministic and covers every seeded provider.
    const first = offlineRanking();
    const second = offlineRanking();
    assert.deepEqual(first, second);
    assert.equal(first.length, fixture.providerTexts.length);
    assert.equal(new Set(first).size, first.length);
    assert.ok(first.every((id) => id.startsWith("prv_")));
    assert.notEqual(OFFLINE_MODEL, "");
  });

  it("should reject picks for providers outside the candidate list", () => {
    assert.throws(
      () =>
        validateMatcherPicks(
          [
            {
              providerId: "prv_invented",
              fitReasons: ["Shared niche: food"],
              suggestedAngle: "Shoot the brunch menu.",
            },
          ],
          fixture.input.candidates.map((candidate) => candidate.id),
        ),
      /no provider from the candidate list/,
    );
  });

  it("should produce schema-valid ranked picks when the live matcher runs on the fixture input", {
    skip:
      !process.env.FIREWORKS_API_KEY &&
      "FIREWORKS_API_KEY not set; live golden run skipped",
  }, async () => {
    const result = await runMatcherAgent(fixture.input);
    const parsed = matcherSchema.safeParse({ matches: result.picks });
    assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
    assert.ok(result.picks.length >= 1 && result.picks.length <= 3);
    assert.ok(result.model.length > 0);
  });
});
