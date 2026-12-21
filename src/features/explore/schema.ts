// Shapes of the Explore data files (data/explore/*.json). Contract fields
// mirror docs/api/openapi.yaml; evidence, attributes and patternEvidence are
// collection metadata kept beside the contract fields until the contract types
// them.
import { z } from "zod";
import type { Schema } from "../../lib/api/index.ts";

export const OUTCOME_FAMILIES = [
  "money",
  "savings",
  "customers",
  "credibility",
  "press",
  "career",
  "skills",
  "impact",
] as const;

export const outcomeFamilySchema = z.enum(OUTCOME_FAMILIES);
export const claimSourceSchema = z.enum([
  "screenshot",
  "official_list",
  "public_dashboard",
  "press_article",
  "self_claim",
]);
export const opportunityKindSchema = z.enum([
  "listing",
  "comparison",
  "self_start",
  "recommendation",
]);
export const effortSchema = z.enum(["low", "medium", "high"]);
export const difficultySchema = z.enum([
  "beginner",
  "intermediate",
  "advanced",
]);
export const workFormatSchema = z.enum(["online", "in_person", "hybrid"]);
export const timingSchema = z.enum([
  "recurring",
  "seasonal",
  "one_off",
  "always_open",
]);
export const proofStrengthSchema = z.enum([
  "screenshot",
  "official_list",
  "public_dashboard",
  "press_article",
  "self_claim",
]);

export const measureSchema = z.object({
  value: z.number(),
  unit: z.string().max(40),
});

export const moneySchema = z.object({
  amount: z.number().int(),
  currency: z.string().regex(/^[A-Z]{3}$/),
});

export const trendResultSchema = z.object({
  value: measureSchema,
  label: z.string().min(1),
});

export const evidenceSchema = z.object({
  fetchedAt: z.iso.datetime(),
  httpStatus: z.number().int(),
  quote: z.string().trim().min(1),
});

// Evidence-based attributes a post states about itself; every field optional.
export const postAttributesSchema = z.object({
  hoursSpent: z.number().positive().optional(),
  daysToResult: z.number().positive().optional(),
  teamSize: z.number().int().positive().optional(),
  cost: moneySchema.optional(),
  audience: z.string().min(1).optional(),
  format: workFormatSchema.optional(),
  region: z.string().min(1).optional(),
});

export const winPostRecordSchema = z.object({
  id: z.string().regex(/^wnp_/),
  trendId: z.string().min(1),
  platform: z.string().min(1),
  url: z.url(),
  authorHandle: z.string().min(1),
  summary: z.string().min(1),
  claimedResult: z.string().min(1),
  claimSource: claimSourceSchema,
  postedAt: z.iso.datetime({ offset: true }),
  createdAt: z.iso.datetime(),
  resultValue: moneySchema.optional(),
  evidence: evidenceSchema,
  attributes: postAttributesSchema,
});

export const patternEvidenceSchema = z.object({
  pattern: z.string().min(1),
  postIds: z.array(z.string().min(1)).min(1),
});

export const trendRecordSchema = z.object({
  id: z.string().regex(/^trd_/),
  title: z.string().min(1),
  outcomeFamily: outcomeFamilySchema,
  category: z.string().min(1),
  subcategory: z.string().min(1),
  tags: z.array(z.string().min(1)),
  winCount: z.number().int().nonnegative(),
  typicalResult: trendResultSchema,
  growthPercent: z.number(),
  patterns: z.array(z.string().min(1)),
  suggestedTemplateIds: z.array(z.string()),
  effort: effortSchema.optional(),
  difficulty: difficultySchema.optional(),
  typicalDays: z.number().int().positive().optional(),
  typicalCost: moneySchema.optional(),
  audiences: z.array(z.string()),
  formats: z.array(workFormatSchema),
  regions: z.array(z.string()),
  verifiedPercent: z.number().int().min(0).max(100),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  patternEvidence: z.array(patternEvidenceSchema),
});

// Earning streams: always-open opportunities people earn from each month.
// Every rule and number is read from the official page (note 134).
export const streamRequirementSchema = z.object({
  id: z.string().min(1).max(40),
  label: z.string().min(1).max(120),
  metric: z
    .enum([
      "followers",
      "verified_followers",
      "impressions",
      "verified_impressions",
      "views",
      "subscribers",
      "age",
      "subscription",
      "account",
      "country",
      "other",
    ])
    .optional(),
  threshold: z.number().optional(),
  window: z.string().max(40).optional(),
  sourceQuote: z.string().max(200).optional(),
  sourceUrl: z.url().optional(),
});

export const earningStreamSchema = z.object({
  platform: z.string().min(1).max(60),
  streamKind: z.enum([
    "creator_payout",
    "newsletter",
    "bounty",
    "gig",
    "affiliate",
    "other",
  ]),
  payoutModel: z.enum([
    "per_impression",
    "per_view",
    "cpm",
    "cpc",
    "per_bounty",
    "per_order",
    "commission",
    "per_subscriber",
    "revenue_share",
  ]),
  payoutRule: z.string().max(240).optional(),
  requirements: z.array(streamRequirementSchema).max(12),
  startCost: moneySchema.optional(),
  startCostNote: z.string().max(120).optional(),
  payoutCadence: z.string().max(60).optional(),
  minPayout: moneySchema.optional(),
  regions: z.string().max(160).optional(),
  automation: z.object({
    mode: z.enum(["allowed", "prepare_only", "not_allowed"]),
    rule: z.string().min(1).max(240),
    sourceUrl: z.url().optional(),
  }),
  typicalEarnings: z
    .object({
      perMonthMedian: moneySchema,
      perMonthLow: moneySchema.optional(),
      perMonthHigh: moneySchema.optional(),
      proofStrength: proofStrengthSchema,
      sampleSize: z.number().int().min(1),
      proofUrls: z.array(z.url()).max(10).optional(),
    })
    .optional(),
  youDo: z.array(z.string().min(1).max(120)).max(6).optional(),
  agentsDo: z.array(z.string().min(1).max(120)).max(6).optional(),
  checkedOn: z.iso.date(),
});

export const opportunityRecordSchema = z
  .object({
    id: z.string().regex(/^opp_/),
    kind: opportunityKindSchema,
    trendId: z.string().min(1).optional(),
    findingId: z.string().min(1).optional(),
    title: z.string().min(1),
    host: z.string().min(1),
    outcomeFamily: outcomeFamilySchema,
    summary: z.string().min(1),
    value: moneySchema.optional(),
    deadline: z.iso.date().optional(),
    timing: timingSchema,
    eligibility: z.array(z.string()),
    fitPercent: z.number().int().min(0).max(100),
    sourceUrl: z.url(),
    proofStrength: proofStrengthSchema,
    category: z.string().min(1),
    subcategory: z.string().min(1),
    tags: z.array(z.string().min(1)),
    effort: effortSchema.optional(),
    difficulty: difficultySchema.optional(),
    format: workFormatSchema.optional(),
    location: z.string().optional(),
    stream: earningStreamSchema.optional(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    etag: z.string().min(1),
  })
  .refine((o) => o.deadline || o.timing === "always_open", {
    message: "deadline is required unless timing is always_open",
    path: ["deadline"],
  });

export const estimatedVolumeSchema = z.enum(["low", "medium", "high"]);

export const subcategorySchema = z.object({
  description: z.string().min(1),
  estimatedVolume: estimatedVolumeSchema,
  evidenceUrls: z.array(z.url()).min(2),
  effort: effortSchema.optional(),
  difficulty: difficultySchema.optional(),
  typicalDays: z.number().int().positive().optional(),
  typicalCost: moneySchema.optional(),
});

export const taxonomySchema = z.record(
  outcomeFamilySchema,
  z.record(z.string().min(1), z.record(z.string().min(1), subcategorySchema)),
);

export const candidateSchema = z.object({
  name: z.string().min(1),
  proposed: z.object({
    group: outcomeFamilySchema,
    category: z.string().min(1),
    subcategory: z.string().min(1),
  }),
  why: z.string().min(1),
  evidenceUrls: z.array(z.url()).min(2),
  estimatedVolume: z.enum(["low", "medium", "high"]),
});

export const candidatesSchema = z.array(candidateSchema);

export type WinPostRecord = z.infer<typeof winPostRecordSchema>;
export type TrendRecord = z.infer<typeof trendRecordSchema>;
export type OpportunityRecord = z.infer<typeof opportunityRecordSchema>;
export type Taxonomy = z.infer<typeof taxonomySchema>;

// Compile-time guard: every record still satisfies the contract schema.
const _winPostContract: Schema<"WinPost"> = {} as WinPostRecord;
const _trendContract: Schema<"Trend"> = {} as TrendRecord;
const _opportunityContract: Schema<"Opportunity"> = {} as OpportunityRecord;
void [_winPostContract, _trendContract, _opportunityContract];

export const MAX_QUOTE_WORDS = 15;
