import assert from "node:assert/strict";
import { test } from "node:test";
import { matchStub } from "./match.ts";
import { emptyPage, notFound, STUB_HEADER } from "./respond.ts";
import type { StubResource } from "./types.ts";

const resources: StubResource[] = [
  {
    resource: "trends",
    routes: [
      { method: "GET", path: "/trends", respond: () => emptyPage("trends") },
      {
        method: "GET",
        path: "/trends/{trendId}",
        respond: () => notFound("trends"),
      },
    ],
  },
];

test("matches list and item paths by method", () => {
  assert.equal(matchStub(resources, "GET", "/trends")?.path, "/trends");
  assert.equal(
    matchStub(resources, "GET", "/trends/t1")?.path,
    "/trends/{trendId}",
  );
  assert.equal(matchStub(resources, "POST", "/trends"), undefined);
  assert.equal(matchStub(resources, "GET", "/trends/t1/extra"), undefined);
  assert.equal(matchStub(resources, "GET", "/goals"), undefined);
});

test("stub responses are marked and never invent records", async () => {
  const page = emptyPage("trends");
  assert.equal(page.headers.get(STUB_HEADER), "trends");
  assert.deepEqual(await page.json(), { items: [] });
  const missing = notFound("trends");
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).code, "not_found");
});
