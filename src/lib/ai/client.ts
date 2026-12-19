import { ChatOpenAI } from "@langchain/openai";
import { type ChatStep, modelFor } from "./models.ts";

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
