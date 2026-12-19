import { ChatOpenAI } from "@langchain/openai";
import { localEmbed, localRerank } from "./fallback.ts";
import {
  type ChatStep,
  EMBEDDING_DIMENSIONS,
  modelFor,
  OFFLINE_MODEL,
} from "./models.ts";

export const FIREWORKS_BASE_URL = "https://api.fireworks.ai/inference/v1";

/** Embed/rerank key: the platform key when set, else the shared Fireworks key. */
export function platformKey(
  apiKey = process.env.FIREWORKS_PLATFORM_API_KEY ||
    process.env.FIREWORKS_API_KEY,
): string | undefined {
  return apiKey || undefined;
}

export function requireFireworksKey(apiKey = platformKey()): string {
  if (!apiKey) {
    throw new Error(
      "FIREWORKS_API_KEY is not set (or FIREWORKS_PLATFORM_API_KEY); add it to .env before calling Fireworks",
    );
  }
  return apiKey;
}

/** Chat model pointed at Fireworks; model ids come only from models.ts. */
export function chatModel(
  step: ChatStep,
  apiKey = process.env.FIREWORKS_API_KEY,
): ChatOpenAI {
  return new ChatOpenAI({
    model: modelFor(step),
    apiKey: requireFireworksKey(apiKey),
    configuration: { baseURL: FIREWORKS_BASE_URL },
    temperature: 0,
  });
}

/** Raised when the Fireworks plan does not include embeddings or rerank. */
class FireworksPlanError extends Error {
  constructor() {
    super("Fireworks plan does not include this endpoint");
    this.name = "FireworksPlanError";
  }
}

/** Raised when no embed/rerank key is set at all. */
class MissingKeyError extends Error {
  constructor() {
    super("No Fireworks key for embeddings/rerank");
    this.name = "MissingKeyError";
  }
}

let warnedPlanFallback = false;

function warnFallback(reason: string): void {
  if (warnedPlanFallback) return;
  warnedPlanFallback = true;
  console.warn(
    `[ai] ${reason}; using the local deterministic fallback (${OFFLINE_MODEL}) until a key with embeddings/rerank is set`,
  );
}

async function postFireworks<T>(
  path: string,
  body: unknown,
  apiKey: string | undefined,
): Promise<T> {
  if (!apiKey) throw new MissingKeyError();
  const response = await fetch(`${FIREWORKS_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${apiKey}`,
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (response.status === 403) {
    const payload = (await response.json().catch(() => null)) as {
      error?: { code?: string };
    } | null;
    if (payload?.error?.code === "FORBIDDEN") throw new FireworksPlanError();
  }
  if (!response.ok) {
    throw new Error(`Fireworks ${path} failed with status ${response.status}`);
  }
  return (await response.json()) as T;
}

interface EmbeddingsResponse {
  data: { embedding: number[]; index: number }[];
}

/**
 * Embed texts with the embed model (EMBEDDING_DIMENSIONS long). Fireworks
 * `/embeddings`, documented at docs.fireworks.ai/api-reference; falls back
 * locally only when the plan rejects the endpoint.
 */
export interface EmbeddingResult {
  vectors: number[][];
  model: string;
  offline: boolean;
}

export async function embedTexts(
  inputs: string[],
  apiKey = platformKey(),
): Promise<EmbeddingResult> {
  if (inputs.length === 0) {
    return { vectors: [], model: modelFor("embed"), offline: false };
  }
  try {
    const payload = await postFireworks<EmbeddingsResponse>(
      "/embeddings",
      {
        model: modelFor("embed"),
        input: inputs,
        dimensions: EMBEDDING_DIMENSIONS,
      },
      apiKey,
    );
    const vectors = [...payload.data]
      .sort((left, right) => left.index - right.index)
      .map((entry) => entry.embedding);
    if (
      vectors.length !== inputs.length ||
      vectors.some((vector) => vector.length !== EMBEDDING_DIMENSIONS)
    ) {
      throw new Error(
        `Fireworks embeddings returned an unexpected shape (want ${EMBEDDING_DIMENSIONS} dims)`,
      );
    }
    return { vectors, model: modelFor("embed"), offline: false };
  } catch (error) {
    if (error instanceof MissingKeyError) {
      warnFallback("no embed/rerank key is set");
    } else if (error instanceof FireworksPlanError) {
      warnFallback("Fireworks plan rejects embeddings/rerank (403)");
    } else {
      throw error;
    }
    return {
      vectors: inputs.map((input) => localEmbed(input, EMBEDDING_DIMENSIONS)),
      model: OFFLINE_MODEL,
      offline: true,
    };
  }
}

interface RerankResponse {
  data?: { index: number; relevance_score: number }[];
  results?: { index: number; relevance_score: number }[];
}

export interface RerankMatch {
  index: number;
  score: number;
}

/**
 * Rerank documents against a query with the rerank model; returns the best
 * `topN` as { index, score }. Fireworks `/rerank`, documented at
 * docs.fireworks.ai/api-reference/rerank-documents.
 */
export interface RerankResultSet {
  matches: RerankMatch[];
  model: string;
  offline: boolean;
}

export async function rerankDocuments(
  query: string,
  documents: string[],
  topN: number,
  apiKey = platformKey(),
): Promise<RerankResultSet> {
  if (documents.length === 0) {
    return { matches: [], model: modelFor("rerank"), offline: false };
  }
  const limit = Math.min(topN, documents.length);
  try {
    const payload = await postFireworks<RerankResponse>(
      "/rerank",
      {
        model: modelFor("rerank"),
        query,
        documents,
        top_n: limit,
        return_documents: false,
      },
      apiKey,
    );
    const entries = payload.data ?? payload.results ?? [];
    const matches = entries
      .map((entry) => ({
        index: entry.index,
        score: Math.round(entry.relevance_score * 10_000) / 10_000,
      }))
      .sort(
        (left, right) => right.score - left.score || left.index - right.index,
      )
      .slice(0, limit);
    return { matches, model: modelFor("rerank"), offline: false };
  } catch (error) {
    if (error instanceof MissingKeyError) {
      warnFallback("no embed/rerank key is set");
    } else if (error instanceof FireworksPlanError) {
      warnFallback("Fireworks plan rejects embeddings/rerank (403)");
    } else {
      throw error;
    }
    return {
      matches: localRerank(query, documents).slice(0, limit),
      model: OFFLINE_MODEL,
      offline: true,
    };
  }
}
