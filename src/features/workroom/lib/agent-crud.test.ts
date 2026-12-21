import assert from "node:assert/strict";
import { test } from "node:test";
import {
  addSkill,
  askLocked,
  isBuiltInTool,
  newTool,
  nextRun,
  removeById,
  renameSkill,
  sectionCount,
  sectionKey,
  setToolLevel,
  toolCalls,
  toolLevel,
  upcoming,
  updateById,
} from "./agent-crud.ts";
import { defaultAgent } from "./agent-settings.ts";

test("section keys fall back to overview", () => {
  assert.equal(sectionKey("tools"), "tools");
  assert.equal(sectionKey("nope"), "overview");
  assert.equal(sectionKey(null), "overview");
});

test("section counts follow the agent's settings", () => {
  const a = { ...defaultAgent("Scout"), skills: ["x", "y"] };
  assert.equal(sectionCount(a, "skills"), 2);
  assert.equal(sectionCount(a, "tools"), 3); // three base tools on
  assert.equal(sectionCount(a, "runs", 4), 4);
  assert.equal(sectionCount(a, "overview"), undefined);
});

test("update and remove by id", () => {
  const list = [
    { id: "a", name: "A" },
    { id: "b", name: "B" },
  ];
  assert.deepEqual(updateById(list, "b", { name: "Bee" })[1], {
    id: "b",
    name: "Bee",
  });
  assert.deepEqual(removeById(list, "a"), [{ id: "b", name: "B" }]);
});

test("skills: add, rename, no duplicates", () => {
  assert.deepEqual(addSkill(["a"], " b "), ["a", "b"]);
  assert.deepEqual(addSkill(["a"], "a"), ["a"]);
  assert.deepEqual(renameSkill(["a", "b"], "a", "c"), ["c", "b"]);
  assert.deepEqual(renameSkill(["a", "b"], "a", "b"), ["a", "b"]);
});

test("tools that spend or send always ask first", () => {
  assert.equal(newTool("Book a table", false).needsYes, true);
  assert.equal(newTool("Post to Slack", false).needsYes, true);
  assert.equal(newTool("Read a PDF", false).needsYes, false);
  assert.equal(askLocked({ id: "x", label: "Pay the fee" }), true);
  assert.equal(isBuiltInTool({ id: "web_search" }), true);
  assert.equal(isBuiltInTool({ id: "tool_abc" }), false);
});

test("tool levels, red lines never run alone", () => {
  const tools = [
    { id: "a", label: "Read a page", on: true },
    { id: "b", label: "Pay the fee", on: true, needsYes: true },
  ];
  const lvl = (t?: { on: boolean; needsYes?: boolean }) =>
    toolLevel(t ?? { on: false });
  assert.equal(lvl(tools[0]), "alone");
  assert.equal(lvl(setToolLevel(tools, "a", "never")[0]), "never");
  assert.equal(lvl(setToolLevel(tools, "a", "asks")[0]), "asks");
  assert.equal(lvl(setToolLevel(tools, "b", "alone")[1]), "asks");
});

test("tool calls are counted from run steps", () => {
  const c = toolCalls([
    { steps: [{ tool: "web_search" }, { tool: "web_search" }, {}] },
  ]);
  assert.equal(c.web_search, 2);
});

test("next run respects weekdays, Mondays, pause and end date", () => {
  const fri = new Date(2026, 11, 18, 9, 0); // Fri 18 Dec, 09:00
  const s = { id: "s", task: "t", at: "08:00", every: "weekday" as const };
  assert.equal(nextRun(s, fri)?.getDay(), 1); // Monday
  assert.equal(nextRun({ ...s, every: "day" }, fri)?.getDate(), 19);
  assert.equal(nextRun({ ...s, every: "week" }, fri)?.getDate(), 21);
  assert.equal(nextRun({ ...s, paused: true }, fri), null);
  assert.equal(nextRun({ ...s, until: "2026-12-20" }, fri), null);
  assert.equal(upcoming([{ ...s, every: "day" }], fri, 3).length, 3);
});
