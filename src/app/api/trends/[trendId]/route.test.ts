import assert from "node:assert/strict";
import { test } from "node:test";
import { GET } from "./route.ts";

test("GET /api/trends/{trendId} returns the trend with computed numbers", async () => {
  const res = await GET(
    new Request("http://localhost/api/trends/trd_ai_hackathon_prizes"),
    { params: Promise.resolve({ trendId: "trd_ai_hackathon_prizes" }) },
  );
  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    id: string;
    typicalResult: { value: { value: number; unit: string } };
    growthPercent: number;
    patterns: string[];
  };
  assert.equal(body.id, "trd_ai_hackathon_prizes");
  assert.deepEqual(body.typicalResult.value, { value: 8000, unit: "USD" });
  assert.equal(body.growthPercent, -25);
  assert.equal(body.patterns.length, 3);
});

test("GET /api/trends/{trendId} returns a problem for an unknown id", async () => {
  const res = await GET(
    new Request("http://localhost/api/trends/trd_missing"),
    { params: Promise.resolve({ trendId: "trd_missing" }) },
  );
  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "not_found");
});
