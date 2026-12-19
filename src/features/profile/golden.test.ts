// Golden fixture recorded 2026-12-19 by fetching https://www.gingerandwhite.com/
// once with fetchPage, saving the raw HTML to __fixtures__/ginger-and-white.html,
// and running the real profile agent once with FIREWORKS_API_KEY
// (model accounts/fireworks/models/glm-5p3-flash) to record
// __fixtures__/ginger-and-white.profile.json.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { runProfileAgent } from "./agent.ts";
import { extractPage } from "./extract.ts";
import { PROFILE_FIELDS, profileSchema } from "./schema.ts";

const fixtureUrl = new URL(
  "./__fixtures__/ginger-and-white.html",
  import.meta.url,
);
const html = readFileSync(
  new URL("./__fixtures__/ginger-and-white.html", import.meta.url),
  "utf8",
);
const expected = JSON.parse(
  readFileSync(
    new URL("./__fixtures__/ginger-and-white.profile.json", import.meta.url),
    "utf8",
  ),
) as { url: string; profile: unknown };
const normalise = (text: string) =>
  text.toLowerCase().replace(/\s+/g, " ").trim();

describe("Golden profile fixture", () => {
  it("should validate the recorded profile and quote the page when extracted", () => {
    const page = extractPage(html);
    const profile = profileSchema.parse(expected.profile);
    const pageText = normalise(page.text);
    for (const field of PROFILE_FIELDS) {
      const entry = profile[field];
      if (entry.status !== "found") {
        assert.equal(entry.value, null);
        assert.equal(entry.source, null);
        continue;
      }
      assert.ok(entry.source, `${field} needs a source`);
      assert.equal(entry.source.url, expected.url);
      assert.ok(
        pageText.includes(normalise(entry.source.quote)),
        `${field} quote must appear in the page text: ${entry.source.quote}`,
      );
    }
  });

  it("should produce a schema-valid profile when the live agent reads the fixture", {
    skip:
      !process.env.FIREWORKS_API_KEY &&
      "FIREWORKS_API_KEY not set; live golden run skipped",
  }, async () => {
    const page = extractPage(html);
    const result = await runProfileAgent({
      url: expected.url,
      pageText: page.text,
      onEvent: () => undefined,
    });
    const parsed = profileSchema.safeParse(result.profile);
    assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
    for (const field of PROFILE_FIELDS) {
      const entry = result.profile[field];
      if (entry.status === "found" && entry.source) {
        assert.ok(
          normalise(page.text).includes(normalise(entry.source.quote)),
          `${field} quote must appear in the page text`,
        );
      }
    }
  });
});
