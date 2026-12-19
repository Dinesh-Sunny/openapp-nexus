// Sourced business-profile fields extracted from one page. Every found field
// must carry a verbatim quote from that page; nothing is guessed.
import { z } from "zod";

export const PROFILE_PROMPT_VERSION = "profile-v1";

export const PROFILE_FIELDS = [
  "whatTheySell",
  "whoTo",
  "where",
  "priceLevel",
  "voice",
  "proof",
] as const;

export type ProfileField = (typeof PROFILE_FIELDS)[number];

export const PRICE_LEVELS = ["budget", "mid_range", "premium"] as const;

export const MAX_QUOTE_WORDS = 15;

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export const citationSchema = z.object({
  url: z.url(),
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
      source: citationSchema,
    }),
    z.object({
      status: z.literal("not_found"),
      value: z.null(),
      source: z.null(),
    }),
  ]);
}

export const profileFieldSchemas = {
  whatTheySell: sourcedField(z.string().trim().min(1)),
  whoTo: sourcedField(z.string().trim().min(1)),
  where: sourcedField(z.string().trim().min(1)),
  priceLevel: sourcedField(z.enum(PRICE_LEVELS)),
  voice: sourcedField(
    z
      .string()
      .trim()
      .refine(
        (value) => wordCount(value) === 3,
        "voice must be exactly 3 words",
      ),
  ),
  proof: sourcedField(z.array(z.string().trim().min(1)).min(1).max(3)),
} as const;

export const profileSchema = z.object(profileFieldSchemas);

export type Profile = z.infer<typeof profileSchema>;
export type ProfileFieldValue<F extends ProfileField> = Profile[F]["value"];
export type ProfileCitation = z.infer<typeof citationSchema>;
