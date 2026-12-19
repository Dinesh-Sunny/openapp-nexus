import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { FIREWORKS_BASE_URL, requireFireworksKey } from "./client.ts";

describe("Fireworks client", () => {
  it("should fail fast with a clear error when FIREWORKS_API_KEY is missing", () => {
    assert.throws(
      () => requireFireworksKey(""),
      /FIREWORKS_API_KEY is not set/,
    );
  });

  it("should point ChatOpenAI at the Fireworks inference URL", () => {
    assert.equal(FIREWORKS_BASE_URL, "https://api.fireworks.ai/inference/v1");
  });
});
