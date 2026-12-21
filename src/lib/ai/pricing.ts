// What AI work costs us (Fireworks serverless list prices) and what it costs
// the person in credits. Internal only: people see credits, never this math.
//
//   credits = fireworks_usd × USD_TO_GBP × MARKUP / CREDIT_GBP
//
// Small calls cost a fraction of a credit, so charges are settled on each
// person's running total of AI cost: we only ever take whole credits, and
// over time they pay exactly MARKUP × our Fireworks cost (rounded down).
//
// Prices: fireworks.ai/pricing, checked 2026-12-20 (USD per 1M tokens).
// Re-check monthly and when a model in models.ts changes.
import { displayModel } from "./models.ts";

type Price = { input: number; cachedInput: number; output: number };

export const PRICES_CHECKED_ON = "2026-12-20";

const PRICES: Record<string, Price> = {
  "glm-5p3-flash": { input: 0.15, cachedInput: 0.03, output: 0.5 },
  // Models an agent can be set to (catalog.ts), checked 2026-12-21.
  "glm-5p3": { input: 1.4, cachedInput: 0.26, output: 4.4 },
  "deepseek-v4p1-flash-1214": { input: 0.15, cachedInput: 0.003, output: 0.6 },
  "minimax-m3p1-flash": { input: 0.15, cachedInput: 0.015, output: 0.6 },
  "minimax-m3": { input: 0.3, cachedInput: 0.06, output: 1.2 },
  "minimax-m4": { input: 0.8, cachedInput: 0.05, output: 3.1 },
  "hy4-flash": { input: 0.07, cachedInput: 0.003, output: 0.281 },
  "nemotron-lightning-3p5-30b-a3b": {
    input: 0.05,
    cachedInput: 0.01,
    output: 0.2,
  },
  "nemotron-3-ultra-nvfp4": { input: 0.6, cachedInput: 0.12, output: 2.4 },
  "qwen4-max": { input: 1.5, cachedInput: 0.075, output: 4.5 },
  "qwen3p8-max": { input: 2, cachedInput: 0.25, output: 6 },
  "kimi-k3p1-pro": { input: 2, cachedInput: 0.2, output: 10 },
  "kimi-k3": { input: 3, cachedInput: 0.3, output: 15 },
  "deepseek-v4p1-flash": { input: 0.3, cachedInput: 0.006, output: 1.2 },
  // Router not on the price page: priced as Kimi K3 Standard (safe side).
  "kimi-k3-fast": { input: 3, cachedInput: 0.3, output: 15 },
  // Embeddings: page lists "Qwen3 8B" at $0.10 input; reranker priced the same.
  "qwen3-embedding-8b": { input: 0.1, cachedInput: 0.1, output: 0 },
  "qwen3-reranker-8b": { input: 0.1, cachedInput: 0.1, output: 0 },
};

/** Unknown models are priced like the most expensive one we use. */
const UNKNOWN: Price = { input: 3, cachedInput: 0.3, output: 15 };

function num(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return Number.isFinite(v) && v > 0 ? v : fallback;
}

/** Our price over Fireworks' cost: 2 = double (decided 20 Dec 2026). */
export const MARKUP = () => num("OPENAPP_AI_MARKUP", 2);
/** Exchange rate used to turn Fireworks' USD into GBP. Update with the bank rate. */
export const USD_TO_GBP = () => num("OPENAPP_USD_TO_GBP", 0.8);
/** What one credit sells for: the top-up price, 250 credits for £10. */
export const CREDIT_GBP = 0.04;

export type Usage = {
  model: string;
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
};

export function priceOf(model: string): Price {
  return PRICES[displayModel(model)] ?? UNKNOWN;
}

/** Fireworks cost of one call, in USD. */
export function costUsd(u: Usage): number {
  const p = priceOf(u.model);
  const fresh = Math.max(0, u.inputTokens - u.cachedInputTokens);
  return (
    (fresh * p.input +
      u.cachedInputTokens * p.cachedInput +
      u.outputTokens * p.output) /
    1_000_000
  );
}

/** Credits (fractional) for a Fireworks cost in USD, with our markup. */
export function creditsFor(usd: number): number {
  return (usd * USD_TO_GBP() * MARKUP()) / CREDIT_GBP;
}

/** Whole credits to take now, given the person's AI cost before and after
 * this work (USD millionths). Settles on the running total. */
export function wholeCreditsDue(
  beforeMicros: number,
  afterMicros: number,
): number {
  const before = Math.floor(creditsFor(beforeMicros / 1_000_000) + 1e-9);
  const after = Math.floor(creditsFor(afterMicros / 1_000_000) + 1e-9);
  return Math.max(0, after - before);
}
