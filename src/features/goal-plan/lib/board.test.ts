import assert from "node:assert/strict";
import { test } from "node:test";
import type { Schema } from "@/lib/api/index.ts";
import { goalStage, groupTasks } from "./board.ts";

const task = (status: Schema<"Task">["status"]) =>
  ({ status }) as Schema<"Task">;
const goal = (status: Schema<"Goal">["status"]) =>
  ({ status }) as Schema<"Goal">;

test("tasks fall into the four board columns", () => {
  const groups = groupTasks([
    task("planned"),
    task("running"),
    task("waiting_for_you"),
    task("done"),
  ]);
  assert.equal(groups.todo.length, 1);
  assert.equal(groups.working.length, 1);
  assert.equal(groups.needs_you.length, 1);
  assert.equal(groups.done.length, 1);
});

test("stage is Plan until something starts, then Do", () => {
  assert.equal(goalStage(goal("planned"), []), 2);
  assert.equal(goalStage(goal("planned"), [task("planned")]), 2);
  assert.equal(goalStage(goal("planned"), [task("queued")]), 3);
  assert.equal(goalStage(goal("running"), [task("planned")]), 3);
});
