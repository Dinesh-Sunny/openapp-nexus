import assert from "node:assert/strict";
import { test } from "node:test";
import { GET } from "./route.ts";

test("GET /api/win-posts returns the 10 posts of the trend, newest first", async () => {
  const res = await GET(
    new Request(
      "http://localhost/api/win-posts?trendId=trd_ai_hackathon_prizes",
    ),
  );
  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    items: Array<{ id: string; postedAt: string }>;
  };
  assert.equal(body.items.length, 10);
  const dates = body.items.map((item) => item.postedAt);
  assert.deepEqual(dates, [...dates].sort().reverse());
});

test("GET /api/win-posts returns an empty page for another trend", async () => {
  const res = await GET(
    new Request("http://localhost/api/win-posts?trendId=trd_other"),
  );
  assert.equal(res.status, 200);
  const body = (await res.json()) as { items: unknown[] };
  assert.equal(body.items.length, 0);
});
