import assert from "node:assert/strict";
import { test } from "node:test";
import { GET } from "./route.ts";

test("GET /api/trends returns the money trend and filters by family and q", async () => {
  const res = await GET(
    new Request(
      "http://localhost/api/trends?outcomeFamily=money&q=AI%20hackathon",
    ),
  );
  assert.equal(res.status, 200);
  assert.ok(res.headers.get("Request-Id"));
  const body = (await res.json()) as {
    items: Array<{ id: string; winCount: number }>;
  };
  assert.equal(body.items.length, 1);
  const [trend] = body.items;
  assert.ok(trend);
  assert.equal(trend.id, "trd_ai_hackathon_prizes");
  assert.equal(trend.winCount, 10);
});

test("GET /api/trends rejects an unknown filter value", async () => {
  const res = await GET(
    new Request("http://localhost/api/trends?outcomeFamily=nope"),
  );
  assert.equal(res.status, 400);
  assert.match(res.headers.get("content-type") ?? "", /problem\+json/);
});
