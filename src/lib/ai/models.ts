// The only place Fireworks model ids appear. Override any step with FIREWORKS_MODEL_<STEP>.
// Profile, plan, check, embed and rerank ids confirmed against the Fireworks catalog on 2026-12-19
// (qwen3-embedding-8b is resizable to EMBEDDING_DIMENSIONS; qwen3-reranker-8b is the reranker).
const DEFAULT_MODELS = {
  profile: "accounts/fireworks/models/glm-5p3-flash",
  profileFallback: "accounts/fireworks/routers/kimi-k3-fast",
  // Space routing and idea profiles use the same fast Fireworks chat model as profile.
  resolve: "accounts/fireworks/models/glm-5p3-flash",
  idea: "accounts/fireworks/models/glm-5p3-flash",
  plan: "accounts/fireworks/models/deepseek-v4p1-flash",
  // Agents doing one plan Task: the fast chat model, so long deliverables
  // finish inside a request.
  task: "accounts/fireworks/models/glm-5p3-flash",
  // The main agent beside every page: fast chat model with read tools.
  assistant: "accounts/fireworks/models/glm-5p3-flash",
  check: "accounts/fireworks/models/deepseek-v4p1-flash",
  match: "accounts/fireworks/models/deepseek-v4p1-flash",
  embed: "accounts/fireworks/models/qwen3-embedding-8b",
  rerank: "accounts/fireworks/models/qwen3-reranker-8b",
} as const;

export type ModelStep = keyof typeof DEFAULT_MODELS;

/** Steps that use a chat model (the others are embedding and rerank models). */
export const CHAT_STEPS = [
  "profile",
  "profileFallback",
  "resolve",
  "idea",
  "plan",
  "task",
  "assistant",
  "check",
  "match",
] as const;
export type ChatStep = (typeof CHAT_STEPS)[number];

/** Recorded as the serving model when a step runs on the local fallback. */
export const OFFLINE_MODEL = "offline-ranking";

/** Embedding size of the embed model; must match vector(768) in src/db/schema/. */
export const EMBEDDING_DIMENSIONS = 768;

export function modelFor(step: ModelStep): string {
  const override = process.env[`FIREWORKS_MODEL_${step.toUpperCase()}`];
  return override || DEFAULT_MODELS[step];
}

/** Display name for a model id: strips the Fireworks account prefix. */
export function displayModel(model: string): string {
  return model.replace(/^accounts\/fireworks\/(?:models|routers)\//, "");
}
