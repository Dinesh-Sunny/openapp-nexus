import assert from "node:assert/strict";
import { test } from "node:test";
import { listGoalsQuerySchema } from "./schema.ts";

test("status accepts one value or a comma-separated list", () => {
  const one = listGoalsQuerySchema.parse({
    spaceId: "spc_1",
    status: "running",
  });
  assert.deepEqual(one.status, ["running"]);
  const many = listGoalsQuerySchema.parse({
    spaceId: "spc_1",
    status: "running, paused",
  });
  assert.deepEqual(many.status, ["running", "paused"]);
  assert.equal(
    listGoalsQuerySchema.parse({ spaceId: "spc_1" }).status,
    undefined,
  );
});

test("rejects unknown statuses and a missing space", () => {
  assert.equal(
    listGoalsQuerySchema.safeParse({ spaceId: "spc_1", status: "nope" })
      .success,
    false,
  );
  assert.equal(listGoalsQuerySchema.safeParse({}).success, false);
});

test("isInFocus parses to a boolean", () => {
  assert.equal(
    listGoalsQuerySchema.parse({ spaceId: "s", isInFocus: "true" }).isInFocus,
    true,
  );
  assert.equal(
    listGoalsQuerySchema.parse({ spaceId: "s", isInFocus: "false" }).isInFocus,
    false,
  );
});
