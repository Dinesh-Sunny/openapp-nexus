import assert from "node:assert/strict";
import { test } from "node:test";
import { compareFit, evaluate, type FitItem, unlocks } from "./eligibility.ts";
import type { FitProfile } from "./rules.ts";

const profile = (over: Partial<FitProfile> = {}): FitProfile => ({
  facts: {},
  rules: [],
  ...over,
});
const item = (over: Partial<FitItem>): FitItem => ({
  id: "x",
  title: "Thing",
  ...over,
});
const rule = (over: Partial<FitProfile["rules"][number]>) => ({
  id: "r1",
  kind: "online_only" as const,
  strength: "must" as const,
  source: "you" as const,
  status: "on" as const,
  createdAt: "2026-12-20T00:00:00Z",
  ...over,
});

test("team requirement is a fixable gap for a solo person", () => {
  const fit = evaluate(
    item({ requirements: ["Teams of 2 to 5 people"] }),
    profile({ facts: { teamSize: 1 } }),
  );
  assert.equal(fit.status, "almost");
  assert.equal(fit.checks[0]?.fix, "Find 1 teammate");
});

test("age outside the range blocks; unknown age asks", () => {
  assert.equal(
    evaluate(
      item({ requirements: ["Aged 18 to 35"] }),
      profile({ facts: { age: 40 } }),
    ).status,
    "blocked",
  );
  const unknown = evaluate(
    item({ requirements: ["Aged 18 to 35"] }),
    profile(),
  );
  assert.equal(unknown.status, "unknown");
  assert.equal(unknown.checks[0]?.state, "check");
});

test("must rules flag, prefer rules only score, paused rules do nothing", () => {
  const inPerson = item({ formats: ["in_person"], location: "Berlin" });
  assert.equal(
    evaluate(inPerson, profile({ rules: [rule({})] })).status,
    "rules",
  );
  assert.equal(
    evaluate(inPerson, profile({ rules: [rule({ status: "paused" })] })).status,
    "qualify",
  );
  const fit = evaluate(
    inPerson,
    profile({ rules: [rule({ strength: "prefer" })] }),
  );
  assert.equal(fit.status, "qualify");
  assert.equal(fit.prefer, -1);
});

test("most helpful order and unlock ranking", () => {
  const p = profile({
    facts: { teamSize: 1 },
    rules: [rule({ kind: "skip_topic", text: "crypto" })],
  });
  const a = evaluate(item({ requirements: ["Teams of 2 to 5"] }), p);
  const b = evaluate(item({}), p);
  const c = evaluate(
    item({ title: "Crypto prize", requirements: ["Teams of 2 to 5"] }),
    p,
  );
  assert.deepEqual(
    [a, b, c].sort(compareFit).map((f) => f.status),
    ["qualify", "almost", "rules"],
  );
  assert.equal(unlocks([a, b, c])[0]?.key, "team");
});
