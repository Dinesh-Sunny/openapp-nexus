import assert from "node:assert/strict";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { validateExploreData } from "../../../scripts/explore/validate.ts";

const DATA_DIR = path.join(process.cwd(), "data", "explore");
const NOW = new Date("2026-12-20T23:00:00Z");

async function tamperedCopy(
  file: string,
  mutate: (value: unknown) => void,
): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "explore-"));
  await cp(DATA_DIR, dir, { recursive: true });
  const target = path.join(dir, file);
  const value: unknown = JSON.parse(await readFile(target, "utf8"));
  mutate(value);
  await writeFile(target, JSON.stringify(value));
  return dir;
}

test("round 1 explore data passes validation", async () => {
  const result = await validateExploreData(DATA_DIR, NOW);
  assert.deepEqual(result.errors, []);
  assert.equal(result.ok, true);
  assert.ok(result.counts.trends >= 19);
  assert.ok(result.counts.winPosts >= 65);
  assert.ok(result.counts.opportunities >= 1000);
  assert.ok(result.counts.candidates >= 10);
});

test("rejects duplicate post urls and over-long quotes", async () => {
  const dir = await tamperedCopy("win-posts.json", (value) => {
    const posts = value as Array<{
      url: string;
      evidence: { quote: string };
    }>;
    const [first, second, third] = posts;
    assert.ok(first && second && third);
    second.url = first.url;
    third.evidence.quote = Array.from({ length: 16 }, (_, i) => `w${i}`).join(
      " ",
    );
  });
  try {
    const result = await validateExploreData(dir, NOW);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("duplicate url")));
    assert.ok(result.errors.some((e) => e.includes("quote has 16 words")));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("rejects expired opportunities and wrong fitPercent", async () => {
  const dir = await tamperedCopy("opportunities.json", (value) => {
    const opps = value as Array<{ deadline: string; fitPercent: number }>;
    const [first, second] = opps;
    assert.ok(first && second);
    first.deadline = "2026-12-01";
    second.fitPercent = 40;
  });
  try {
    const result = await validateExploreData(dir, NOW);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("not in the future")));
    assert.ok(result.errors.some((e) => e.includes("fitPercent must stay 0")));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("rejects trend numbers that do not match the posts", async () => {
  const dir = await tamperedCopy("trends.json", (value) => {
    const trends = value as Array<{ winCount: number; growthPercent: number }>;
    const [trend] = trends;
    assert.ok(trend);
    trend.winCount = 12;
    trend.growthPercent = 5;
  });
  try {
    const result = await validateExploreData(dir, NOW);
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((e) => e.includes("winCount 12 != 10 posts")));
    assert.ok(
      result.errors.some((e) => e.includes("growthPercent 5 != computed -25")),
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
