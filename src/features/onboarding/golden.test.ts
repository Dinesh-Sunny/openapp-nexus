// Golden fixtures recorded 2026-12-19 by running the real resolver and idea
// profile Deep Agents once with FIREWORKS_API_KEY (model glm-5p3-flash) on
// "want to launch a new faceless youtube channel". Replays zod validation and
// the routing mapping; live runs skip without FIREWORKS_API_KEY.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { runResolverAgent, type SpaceCandidate } from "./agent.ts";
import { finaliseIdea, runIdeaAgent } from "./idea-agent.ts";
import {
  ideaOutputSchema,
  resolverOutputSchema,
  validateDecision,
} from "./schema.ts";

interface ResolverFixture {
  input: { message: string; candidates: SpaceCandidate[] };
  result: {
    decision: unknown;
    model: string;
    steps: { action: string; because: string; tool?: string }[];
    usedCredits: number;
    startedAt: string;
    endedAt: string;
    durationMs: number;
  };
}

interface IdeaFixture {
  input: { text: string };
  result: {
    profile: unknown;
    questions: unknown;
    model: string;
    steps: { action: string; because: string; tool?: string }[];
    usedCredits: number;
    startedAt: string;
    endedAt: string;
  };
}

const resolverFixture = JSON.parse(
  readFileSync(
    new URL("./__fixtures__/resolver.golden.json", import.meta.url),
    "utf8",
  ),
) as ResolverFixture;

const ideaFixture = JSON.parse(
  readFileSync(
    new URL("./__fixtures__/idea.golden.json", import.meta.url),
    "utf8",
  ),
) as IdeaFixture;

const normalise = (text: string) =>
  text.toLowerCase().replace(/\s+/g, " ").trim();

describe("Golden resolver fixture", () => {
  it("should validate the recorded decision and map it to create_new for a new idea", () => {
    const decision = resolverOutputSchema.parse(
      resolverFixture.result.decision,
    );
    const mapped = validateDecision(
      decision,
      resolverFixture.input.candidates,
      resolverFixture.input.message,
    );
    assert.equal(mapped.decision, "create_new");
    assert.ok(mapped.proposedSpace);
    assert.ok(mapped.proposedSpace.name.length > 0);
    assert.ok(
      ["business", "app", "creator", "other"].includes(
        mapped.proposedSpace.type,
      ),
    );
    assert.ok(mapped.reason.length > 0);
    assert.ok(
      resolverFixture.result.steps.every((step) => step.because.length > 0),
    );
  });

  it("should route the recorded idea to a new Space when the live resolver runs", {
    skip:
      !process.env.FIREWORKS_API_KEY &&
      "FIREWORKS_API_KEY not set; live golden run skipped",
  }, async () => {
    const result = await runResolverAgent(resolverFixture.input);
    const mapped = validateDecision(
      result.decision,
      resolverFixture.input.candidates,
      resolverFixture.input.message,
    );
    assert.equal(mapped.decision, "create_new");
    assert.ok(mapped.proposedSpace);
  });
});

describe("Golden idea profile fixture", () => {
  it("should validate the recorded idea profile and quote only the user's words", () => {
    const profile = ideaOutputSchema.parse(ideaFixture.result.profile);
    const finalised = finaliseIdea(profile, ideaFixture.input.text);
    for (const field of ["what", "whoFor", "stage"] as const) {
      const entry = finalised[field];
      if (entry.status !== "found") continue;
      assert.ok(entry.source);
      assert.ok(
        normalise(ideaFixture.input.text).includes(
          normalise(entry.source.quote),
        ),
        `${field} quote must come from the message`,
      );
    }
    assert.ok(finalised.questions.length <= 2);
    assert.ok(
      finalised.questions.every(
        (question) =>
          finalised[question.id].status !== "found" &&
          question.options.length >= 1 &&
          question.options.length <= 3,
      ),
    );
  });

  it("should produce a schema-valid idea profile when the live agent reads the fixture", {
    skip:
      !process.env.FIREWORKS_API_KEY &&
      "FIREWORKS_API_KEY not set; live golden run skipped",
  }, async () => {
    const result = await runIdeaAgent({ text: ideaFixture.input.text });

    const parsed = ideaOutputSchema.safeParse(result.profile);
    assert.ok(parsed.success, JSON.stringify(parsed.error?.issues));
    assert.ok(result.questions.length <= 2);
  });
});
