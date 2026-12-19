// The only place Fireworks model ids appear. Override any step with FIREWORKS_MODEL_<STEP>.
// Profile ids confirmed against the Fireworks catalog on 2026-12-19.
const DEFAULT_MODELS = {
  profile: "accounts/fireworks/models/glm-5p3-flash",
  profileFallback: "accounts/fireworks/routers/kimi-k3-fast",
  plan: "accounts/fireworks/models/deepseek-v3",
  check: "accounts/fireworks/models/deepseek-v3",
  embed: "accounts/fireworks/models/nomic-embed-text-v1.5",
  rerank: "accounts/fireworks/models/bge-reranker-v2-m3",
} as const;

export type ModelStep = keyof typeof DEFAULT_MODELS;

/** Steps that use a chat model (the others are embedding and rerank models). */
export const CHAT_STEPS = [
  "profile",
  "profileFallback",
  "plan",
  "check",
] as const;
export type ChatStep = (typeof CHAT_STEPS)[number];

/** Embedding size of the embed model; must match vector(768) in src/db/schema/. */
export const EMBEDDING_DIMENSIONS = 768;

export function modelFor(step: ModelStep): string {
  const override = process.env[`FIREWORKS_MODEL_${step.toUpperCase()}`];
  return override || DEFAULT_MODELS[step];
}
