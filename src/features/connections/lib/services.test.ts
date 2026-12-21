import assert from "node:assert/strict";
import { test } from "node:test";
import { KIND_GROUPS, SERVICES, servicesOfKind } from "./services.ts";

test("every service sits in exactly one shown group", () => {
  const shown = KIND_GROUPS.flatMap((group) => servicesOfKind(group.kind));
  assert.equal(shown.length, Object.keys(SERVICES).length);
  assert.equal(new Set(shown).size, shown.length);
});

test("AI accounts are grouped together", () => {
  assert.deepEqual(servicesOfKind("ai_account"), [
    "claude",
    "chatgpt",
    "gemini",
  ]);
});
