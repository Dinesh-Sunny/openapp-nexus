import assert from "node:assert/strict";
import { test } from "node:test";
import { GET } from "./route.ts";

test("GET /api/opportunities/{opportunityId} returns the opportunity", async () => {
  const res = await GET(
    new Request("http://localhost/api/opportunities/opp_aihack_01"),
    { params: Promise.resolve({ opportunityId: "opp_aihack_01" }) },
  );
  assert.equal(res.status, 200);
  const body = (await res.json()) as {
    id: string;
    value: { amount: number; currency: string };
    sourceUrl: string;
  };
  assert.equal(body.id, "opp_aihack_01");
  assert.deepEqual(body.value, { amount: 40000000, currency: "USD" });
  assert.match(body.sourceUrl, /^https:\/\/www\.kaggle\.com\//);
});

test("GET /api/opportunities/{opportunityId} returns a problem for an unknown id", async () => {
  const res = await GET(
    new Request("http://localhost/api/opportunities/opp_missing"),
    { params: Promise.resolve({ opportunityId: "opp_missing" }) },
  );
  assert.equal(res.status, 404);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "not_found");
});
