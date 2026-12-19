// Space routing decision and idea profile schemas: structured output from the
// resolver and idea-profile Deep Agents, plus the pure validation rules that
// keep a resolver pick inside the caller's own Spaces.
import { z } from "zod";
import { SPACE_TYPES } from "../spaces/constants.ts";

export const RESOLVER_AGENT_ID = "space-resolver";
export const RESOLVER_PROMPT_VERSION = "resolver-v1";
export const RESOLVER_TOOL_NAME = "submit_resolution";
export const IDEA_AGENT_ID = "idea-profile";
export const IDEA_PROMPT_VERSION = "idea-v1";
export const IDEA_TOOL_NAME = "submit_idea_profile";

export const MAX_OPTIONS = 3;
export const NEW_SPACE_VALUE = "new";
export const MAX_QUOTE_WORDS = 15;
export const MAX_IDEA_QUESTIONS = 2;
/** Max Spaces the resolver may create per caller (IP) per hour. */
export const RESOLVER_CREATE_CAP_PER_HOUR = 5;

export const proposedSpaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .describe(
      "Short Space name from the message, e.g. Faceless YouTube channel",
    ),
  type: z
    .enum(SPACE_TYPES)
    .describe("business, app, creator (a person or creator brand) or other"),
  oneLine: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .describe("One line on what this Space is for"),
});

export const resolveOptionSchema = z.object({
  label: z.string().trim().min(1).max(80),
  value: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .describe("`new` for a new Space, or an existing Space id from the list"),
});

export const resolverOutputSchema = z
  .object({
    decision: z.enum(["use_existing", "create_new", "ask"]),
    spaceId: z
      .string()
      .trim()
      .min(1)
      .optional()
      .describe("Existing Space id from the list; only for use_existing"),
    proposedSpace: proposedSpaceSchema.optional(),
    question: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .optional()
      .describe("One short question; only for ask"),
    options: z
      .array(resolveOptionSchema)
      .max(MAX_OPTIONS)
      .optional()
      .describe(
        "Up to 3 answers, recommended first; values `new` or Space ids",
      ),
    reason: z
      .string()
      .trim()
      .min(1)
      .max(300)
      .describe("Because line: why this routing, 12 words or fewer"),
  })
  .meta({ title: RESOLVER_TOOL_NAME });

export type ResolverOutput = z.infer<typeof resolverOutputSchema>;
export type ProposedSpace = z.infer<typeof proposedSpaceSchema>;
export type ResolveOption = z.infer<typeof resolveOptionSchema>;

export interface SpaceCandidateRef {
  id: string;
  name: string;
}

export interface ResolvedDecision {
  decision: "use_existing" | "create_new" | "ask";
  spaceId?: string;
  proposedSpace?: ProposedSpace;
  question?: string;
  options?: ResolveOption[];
  reason: string;
}

function fallbackProposed(message: string): ProposedSpace {
  const clean = message.replace(/\s+/g, " ").trim();
  const name = clean.charAt(0).toUpperCase() + clean.slice(1);
  return {
    name: name.slice(0, 60) || "New Space",
    type: "other",
    oneLine: clean.slice(0, 160) || "A new Space from your first message",
  };
}

function dedupeOptions(options: readonly ResolveOption[]): ResolveOption[] {
  const seen = new Set<string>();
  const result: ResolveOption[] = [];
  for (const option of options) {
    if (seen.has(option.value)) continue;
    seen.add(option.value);
    result.push({ label: option.label, value: option.value });
  }
  return result;
}

function askFallback(
  candidates: readonly SpaceCandidateRef[],
  proposedSpace: ProposedSpace,
  reason: string,
): ResolvedDecision {
  return {
    decision: "ask",
    question: "Is this for an existing Space or something new?",
    options: [
      { label: "New Space", value: NEW_SPACE_VALUE },
      ...candidates.slice(0, 2).map((candidate) => ({
        label: candidate.name,
        value: candidate.id,
      })),
    ],
    proposedSpace,
    reason,
  };
}

/**
 * Applies the routing rules to a model decision: a `use_existing` pick must be
 * one of the caller's candidate Spaces (never another Space's id), `ask` needs
 * 2+ valid options, and anything else becomes a new Space.
 */
export function validateDecision(
  output: ResolverOutput,
  candidates: readonly SpaceCandidateRef[],
  message: string,
): ResolvedDecision {
  const reason = output.reason.trim().slice(0, 300);
  const allowed = new Set(candidates.map((candidate) => candidate.id));
  const proposedSpace = output.proposedSpace ?? fallbackProposed(message);

  if (output.decision === "use_existing") {
    if (output.spaceId && allowed.has(output.spaceId)) {
      return { decision: "use_existing", spaceId: output.spaceId, reason };
    }
    if (candidates.length >= 2) {
      return askFallback(candidates, proposedSpace, reason);
    }
    return { decision: "create_new", proposedSpace, reason };
  }

  if (output.decision === "ask") {
    const options = dedupeOptions(output.options ?? [])
      .filter(
        (option) =>
          option.value === NEW_SPACE_VALUE || allowed.has(option.value),
      )
      .slice(0, MAX_OPTIONS);
    if (output.question && options.length >= 2) {
      return {
        decision: "ask",
        question: output.question,
        options,
        proposedSpace,
        reason,
      };
    }
    if (candidates.length >= 2) {
      return askFallback(candidates, proposedSpace, reason);
    }
    return { decision: "create_new", proposedSpace, reason };
  }

  return { decision: "create_new", proposedSpace, reason };
}

export type AskAnswer = { kind: "new" } | { kind: "existing"; spaceId: string };

/** Maps the user's answer to an ask question back to a Space choice. */
export function resolveAskAnswer(
  options: readonly ResolveOption[],
  answer: string,
): AskAnswer | null {
  const text = answer.trim().toLowerCase();
  if (!text) return null;
  const match = options.find(
    (option) =>
      option.label.trim().toLowerCase() === text ||
      option.value.trim().toLowerCase() === text,
  );
  if (!match) return null;
  if (match.value === NEW_SPACE_VALUE) return { kind: "new" };
  return { kind: "existing", spaceId: match.value };
}

export const IDEA_FIELDS = ["what", "whoFor", "stage"] as const;
export type IdeaField = (typeof IDEA_FIELDS)[number];

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export const ideaCitationSchema = z.object({
  quote: z
    .string()
    .trim()
    .min(1)
    .refine(
      (quote) => wordCount(quote) <= MAX_QUOTE_WORDS,
      `quote must be ${MAX_QUOTE_WORDS} words or fewer`,
    ),
});

function sourcedField<T extends z.ZodType>(value: T) {
  return z.discriminatedUnion("status", [
    z.object({
      status: z.literal("found"),
      value,
      source: ideaCitationSchema,
    }),
    z.object({
      status: z.literal("not_found"),
      value: z.null(),
      source: z.null(),
    }),
  ]);
}

export const ideaFieldSchemas = {
  what: sourcedField(z.string().trim().min(1).max(200)),
  whoFor: sourcedField(z.string().trim().min(1).max(200)),
  stage: sourcedField(z.string().trim().min(1).max(120)),
} as const;

export const ideaQuestionSchema = z.object({
  id: z.enum(IDEA_FIELDS),
  prompt: z.string().trim().min(1).max(160),
  options: z.array(z.string().trim().min(1).max(80)).min(1).max(3),
});

export const ideaOutputSchema = z
  .object({
    ...ideaFieldSchemas,
    questions: z.array(ideaQuestionSchema).max(MAX_IDEA_QUESTIONS),
  })
  .meta({ title: IDEA_TOOL_NAME });

export type IdeaProfile = z.infer<typeof ideaOutputSchema>;
export type IdeaFieldEntry = IdeaProfile[IdeaField];
export type IdeaQuestion = z.infer<typeof ideaQuestionSchema>;
