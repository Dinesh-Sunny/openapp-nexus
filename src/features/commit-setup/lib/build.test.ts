import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildSetup,
  goalInputs,
  type Opportunity,
  startingAnswers,
} from "./build.ts";
import { checkQuestions } from "./input-kit.ts";

const NOW = Date.parse("2026-12-20T12:00:00Z");
const opp = {
  id: "opp_1",
  kind: "listing",
  title: "Agent Harness hackathon",
  host: "Kaggle",
  outcomeFamily: "money",
  deadline: "2027-01-05T23:59:00Z",
  timing: "one_off",
  eligibility: [],
  fitPercent: 0,
  sourceUrl: "https://www.kaggle.com/competitions/x",
} as unknown as Opportunity;
const qualify = { status: "qualify" as const, note: "Open to everyone." };

test("asks how you enter only when Your fit has no team size", () => {
  const empty = buildSetup([opp], {}, qualify, NOW);
  assert.ok(empty.questions.some((q) => q.id === "team"));
  assert.ok(!empty.questions.some((q) => q.id === "fit"));
  const known = buildSetup([opp], { teamSize: 1, country: "UK" }, qualify, NOW);
  assert.ok(!known.questions.some((q) => q.id === "team"));
  assert.equal(known.questions[0]?.kind, "facts");
});

test("competitions get Kaggle and GitHub, and days left in the hours help", () => {
  const s = buildSetup([opp], {}, qualify, NOW);
  const tools = s.questions.find((q) => q.id === "tools");
  assert.deepEqual(
    tools?.options.map((o) => o.id),
    ["tool_kaggle", "tool_github", "tool_linear"],
  );
  assert.match(
    s.questions.find((q) => q.id === "hours")?.help ?? "",
    /17 days are left/,
  );
});

test("recommended answers fill hours, budget and team; ask-every-time sets no budget", () => {
  const s = buildSetup([opp], {}, qualify, NOW);
  const answers = startingAnswers(s.questions);
  const inputs = goalInputs(s.questions, answers);
  assert.equal(inputs.hoursPerWeek, 8);
  assert.equal(inputs.budgetPence, 2500);
  assert.equal(inputs.teamSize, 1);
  const none = goalInputs(s.questions, {
    ...answers,
    spend: { optionIds: ["gbp_0"] },
  });
  assert.equal(none.budgetPence, undefined);
});

test("the kit rejects a number without a range and a multi without maxPicks", () => {
  const bad = checkQuestions([
    { id: "a", phase: "limits", kind: "number", title: "Hours", options: [] },
    {
      id: "b",
      phase: "fit",
      kind: "multi",
      title: "Skills",
      options: [
        { id: "x", label: "X" },
        { id: "y", label: "Y" },
      ],
    },
  ]);
  assert.ok(bad.some((p) => p.startsWith("a:")));
  assert.ok(bad.some((p) => p.startsWith("b:")));
});
