import assert from "node:assert/strict";
import { test } from "node:test";
import { GET } from "./route.ts";

test("GET /api/opportunities returns the trend's open listings", async () => {
  const res = await GET(
    new Request(
      "http://localhost/api/opportunities?trendId=trd_ai_hackathon_prizes&kind=listing",
    ),
  );
  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    items: Array<{ id: string; deadline: string; fitPercent: number }>;
  };
  assert.ok(body.items.length >= 10);
  assert.ok(body.items.every((item) => item.fitPercent === 0));
  const deadlines = body.items.map((item) => item.deadline);
  assert.deepEqual(deadlines, [...deadlines].sort());
});

test("GET /api/opportunities filters by deadlineBefore", async () => {
  const res = await GET(
    new Request("http://localhost/api/opportunities?deadlineBefore=2027-01-31"),
  );
  assert.equal(res.status, 200);
  const body = (await res.json()) as { items: Array<{ deadline: string }> };
  assert.ok(body.items.length >= 200);
  assert.ok(body.items.every((item) => item.deadline <= "2027-01-31"));
});

test("GET /api/opportunities rejects a malformed deadlineBefore", async () => {
  const res = await GET(
    new Request("http://localhost/api/opportunities?deadlineBefore=31-01-2027"),
  );
  assert.equal(res.status, 400);
  assert.match(res.headers.get("content-type") ?? "", /problem\+json/);
});
