import assert from "node:assert/strict";
import { test } from "node:test";
import type { Schema } from "@/lib/api/index.ts";
import { OPPORTUNITY_KINDS, pickHref } from "./kinds.ts";

const one = [{ id: "opp_1" }] as Schema<"Opportunity">[];

test("lists and comparisons open the pick list; set-ups open the opportunity", () => {
  assert.equal(
    pickHref("listing", "trd_1", one),
    "/opportunities?trendId=trd_1&kind=listing",
  );
  assert.equal(
    pickHref("comparison", "trd_1", one),
    "/opportunities?trendId=trd_1&kind=comparison",
  );
  assert.equal(pickHref("self_start", "trd_1", one), "/opportunities/opp_1");
  assert.equal(
    pickHref("recommendation", "trd_1", one),
    "/opportunities/opp_1",
  );
});

test("calls to action count what is open", () => {
  assert.equal(OPPORTUNITY_KINDS.listing.cta(38), "See 38 open");
  assert.equal(OPPORTUNITY_KINDS.comparison.cta(6), "Compare 6 options");
});
