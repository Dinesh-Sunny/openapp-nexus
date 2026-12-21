import assert from "node:assert/strict";
import { test } from "node:test";
import { guestRetryFetch } from "./client.ts";

const unauth = () =>
  new Response(JSON.stringify({ code: "not_signed_in" }), { status: 401 });

test("a signed-out write starts a guest session and retries once", async () => {
  let calls = 0;
  let guests = 0;
  const res = await guestRetryFetch(
    new Request("http://x/api/goals", { method: "POST", body: "{}" }),
    async () =>
      ++calls === 1 ? unauth() : new Response("{}", { status: 201 }),
    async () => {
      guests++;
      return true;
    },
  );
  assert.equal(res.status, 201);
  assert.equal(calls, 2);
  assert.equal(guests, 1);
});

test("reads never start a guest session", async () => {
  let guests = 0;
  const res = await guestRetryFetch(
    new Request("http://x/api/goals"),
    async () => unauth(),
    async () => {
      guests++;
      return true;
    },
  );
  assert.equal(res.status, 401);
  assert.equal(guests, 0);
});

test("other 401s are left alone", async () => {
  let guests = 0;
  await guestRetryFetch(
    new Request("http://x/api/goals", { method: "POST", body: "{}" }),
    async () =>
      new Response(JSON.stringify({ code: "bad_key" }), { status: 401 }),
    async () => {
      guests++;
      return true;
    },
  );
  assert.equal(guests, 0);
});
