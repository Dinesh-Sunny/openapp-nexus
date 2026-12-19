// Pure builder for the gated `accept` action: a creator accepting a job offer.
// Both the request (providers) and the consume (approval decide) derive the
// same ProposedAction so the digest binds task, creator, wording and rate.
import type { Schema } from "../api/index.ts";
import type { ProposedAction } from "./types.ts";

export const ACCEPT_KIND = "accept" as const;

function clip(text: string, max: number): string {
  return text.length <= max ? text : text.slice(0, max - 1);
}

export interface AcceptActionInput {
  matchId: string;
  providerId: string;
  taskId: string;
  taskTitle: string;
  providerName: string;
  providerRate: Schema<"Money">;
  costCredits: number;
  spaceName: string;
}

export function buildAcceptAction(input: AcceptActionInput): ProposedAction {
  return {
    kind: ACCEPT_KIND,
    taskId: input.taskId,
    what: clip(
      `Accept job: ${input.taskTitle} with ${input.providerName}`,
      200,
    ),
    because: clip(
      `Creator accepts "${input.taskTitle}" for ${input.spaceName}`,
      300,
    ),
    costCredits: input.costCredits,
    amount: input.providerRate,
    matchId: input.matchId,
    providerId: input.providerId,
  };
}
