import assert from "node:assert/strict";
import { test } from "node:test";
import type { Schema } from "@/lib/api/index.ts";
import { resolveTemplate } from "./registry.ts";

const trend = (over: Partial<Schema<"Trend">>) =>
  ({ outcomeFamily: "money", ...over }) as Schema<"Trend">;

test("subcategory beats category beats family beats default", () => {
  const hack = resolveTemplate(
    trend({
      category: "Hackathons and competitions",
      subcategory: "AI hackathons",
    }),
  );
  assert.equal(hack.deadlineTitle, "AI hackathons closing next");
  assert.equal(hack.prizeTitle, "Prize ladder");
  assert.deepEqual(hack.sections, ["prizes", "teams", "regions"]);
  assert.equal(resolveTemplate(trend({})).prizeTitle, "What people made");
  assert.equal(
    resolveTemplate(trend({ outcomeFamily: "press" })).prizeTitle,
    "What people won",
  );
});
