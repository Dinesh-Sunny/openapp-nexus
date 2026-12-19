// Matcher input, structured match output and job-accept constants for providers.
import { z } from "zod";

export const MATCHER_AGENT_ID = "matcher";
export const MATCHER_PROMPT_VERSION = "matcher-v1";

/** Gated Approval kind for a creator accepting a job offer (contract Approval kind enum). */
export const ACCEPT_KIND = "accept" as const;

/** How many ranked matches the matcher returns per task. */
export const MAX_MATCHES = 3;
/** How many vector-filtered providers the matcher sees. */
export const TOP_K = 6;
export const MAX_FIT_REASONS = 4;
export const MAX_REASON_CHARS = 200;
export const MAX_ANGLE_CHARS = 300;
export const MAX_BODY_CHARS = 8_192;

export const MATCH_TOOL_NAME = "submit_matches";

export const matchPickSchema = z.object({
  providerId: z
    .string()
    .trim()
    .min(1)
    .describe("Provider id from the candidate list, e.g. prv_maya"),
  fitReasons: z
    .array(z.string().trim().min(1).max(MAX_REASON_CHARS))
    .min(1)
    .max(MAX_FIT_REASONS)
    .describe(
      "Short fit reasons grounded in shared niche, location or platform, e.g. 'Shared niche: food, cafe'",
    ),
  suggestedAngle: z
    .string()
    .trim()
    .min(1)
    .max(MAX_ANGLE_CHARS)
    .describe("One concrete angle for this creator to shoot the task"),
});

export const matcherSchema = z
  .object({
    matches: z
      .array(matchPickSchema)
      .min(1)
      .max(MAX_MATCHES)
      .describe("Top 3 providers ranked best first"),
  })
  .meta({ title: MATCH_TOOL_NAME });

export type MatchPick = z.infer<typeof matchPickSchema>;
export type MatcherResult = z.infer<typeof matcherSchema>;

/** Keeps only real candidates, dedupes, preserves rank order and caps at MAX_MATCHES. */
export function validateMatcherPicks(
  picks: readonly MatchPick[],
  candidateIds: readonly string[],
): MatchPick[] {
  const allowed = new Set(candidateIds);
  const seen = new Set<string>();
  const valid: MatchPick[] = [];
  for (const pick of picks) {
    if (!allowed.has(pick.providerId) || seen.has(pick.providerId)) continue;
    seen.add(pick.providerId);
    valid.push({
      providerId: pick.providerId,
      fitReasons: pick.fitReasons.slice(0, MAX_FIT_REASONS),
      suggestedAngle: pick.suggestedAngle.slice(0, MAX_ANGLE_CHARS),
    });
    if (valid.length >= MAX_MATCHES) break;
  }
  if (valid.length === 0) {
    throw new Error("matcher returned no provider from the candidate list");
  }
  return valid;
}

export const matchTaskInputSchema = z.object({}).strict();

/** Text embedded for a provider; shared by the seed and the golden fixture. */
export function providerText(row: {
  name: string;
  location: string;
  niches: readonly string[];
  platforms: readonly string[];
  bio: string;
}): string {
  return [
    row.name,
    row.location,
    `Niches: ${row.niches.join(", ")}`,
    `Platforms: ${row.platforms.join(", ")}`,
    row.bio,
  ].join(". ");
}
