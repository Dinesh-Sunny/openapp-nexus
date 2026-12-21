import assert from "node:assert/strict";
import test from "node:test";
import { hasSessionCookie } from "./access.ts";

const req = (cookie: string) =>
  new Request("https://openapp.ai/api/goals", { headers: { cookie } });

test("session cookie is found on http and https (__Secure- prefix)", () => {
  assert.equal(hasSessionCookie(req("better-auth.session_token=abc")), true);
  assert.equal(
    hasSessionCookie(req("x=1; __Secure-better-auth.session_token=abc")),
    true,
  );
  assert.equal(hasSessionCookie(req("other=1")), false);
  assert.equal(hasSessionCookie(req("better-auth.session_token=")), false);
});
