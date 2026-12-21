import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWorkroom } from "./build.ts";
import { checkWorkroom } from "./kit.ts";
import { applyChange } from "./patch.ts";

const base = buildWorkroom(
  "goal_1",
  {
    title: "Win X",
    dueOn: "2027-01-05",
    inputs: { hoursPerWeek: 8, budget: { amount: 2500, currency: "GBP" } },
  },
  undefined,
);

test("the offline Workroom passes the block kit", () => {
  assert.deepEqual(checkWorkroom(base), []);
  assert.equal(
    base.sections.find((s) => s.kind === "money")?.items[0]?.value,
    "£25",
  );
});

test("changes apply, and a change that breaks a rule is refused", () => {
  const added = applyChange(base, {
    op: "add_item",
    sectionId: "rules",
    item: { id: "r9", title: "Don't: use crypto angles", source: "You" },
    label: "Add a rule",
  });
  assert.ok("workroom" in added);
  const bad = applyChange(base, {
    op: "add_item",
    sectionId: "rules",
    item: { id: "r10", title: "use crypto" },
    label: "Add",
  });
  assert.ok("error" in bad);
  const money = applyChange(base, {
    op: "add_item",
    sectionId: "money",
    item: {
      id: "m",
      title: "Tool",
      value: "£99",
      status: "planned",
      label: "modelled",
    },
    label: "Add",
  });
  assert.ok("error" in money, "invented prices are refused");
  const noToday = applyChange(base, {
    op: "remove_section",
    sectionId: "today",
    label: "Remove",
  });
  assert.ok("error" in noToday, "decisions section stays");
});
