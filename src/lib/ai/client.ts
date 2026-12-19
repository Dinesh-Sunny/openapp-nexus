import { ChatOpenAI } from "@langchain/openai";
import { localEmbed, localRerank } from "./fallback.ts";
import { type ChatStep, EMBEDDING_DIMENSIONS, modelFor } from "./models.ts";

export const FIREWORKS_BASE_URL = "https://api.fireworks.ai/inference/v1";

export function requireFireworksKey(
  apiKey = process.env.FIREWORKS_API_KEY,
): string {
  if (!apiKey) {
    throw new Error(
      "FIREWORKS_API_KEY is not set; add it to .env before calling Fireworks",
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

let warnedPlanFallback = false;

function warnPlanFallback(): void {
  if (warnedPlanFallback) return;
  warnedPlanFallback = true;
  console.warn(
    "[ai] Fireworks plan rejects embeddings/rerank (403); using the local deterministic fallback until a key with those endpoints is set",
  );
}

async function postFireworks<T>(
  path: string,
  body: unknown,
  apiKey: string,
): Promise<T> {
  const response = await fetch(`${FIREWORKS_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${requireFireworksKey(apiKey)}`,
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
export async function embedTexts(
  inputs: string[],
  apiKey = process.env.FIREWORKS_API_KEY,
): Promise<number[][]> {
  if (inputs.length === 0) return [];
  try {
    const payload = await postFireworks<EmbeddingsResponse>(
      "/embeddings",
      {
        model: modelFor("embed"),
        input: inputs,
        dimensions: EMBEDDING_DIMENSIONS,
      },
      requireFireworksKey(apiKey),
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
    return vectors;
  } catch (error) {
    if (!(error instanceof FireworksPlanError)) throw error;
    warnPlanFallback();
    return inputs.map((input) => localEmbed(input, EMBEDDING_DIMENSIONS));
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
export async function rerankDocuments(
  query: string,
  documents: string[],
  topN: number,
  apiKey = process.env.FIREWORKS_API_KEY,
): Promise<RerankMatch[]> {
  if (documents.length === 0) return [];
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
      requireFireworksKey(apiKey),
    );
    const entries = payload.data ?? payload.results ?? [];
    return entries
      .map((entry) => ({
        index: entry.index,
        score: Math.round(entry.relevance_score * 10_000) / 10_000,
      }))
      .sort(
        (left, right) => right.score - left.score || left.index - right.index,
      )
      .slice(0, limit);
  } catch (error) {
    if (!(error instanceof FireworksPlanError)) throw error;
    warnPlanFallback();
    return localRerank(query, documents).slice(0, limit);
  }
}
