// Saves one link read as Space + KnowledgeItems + AgentRun in a single transaction.
import { randomUUID } from "node:crypto";
import type { Db } from "../../db/index.ts";
import { agentRuns, knowledgeItems, spaces } from "../../db/schema.ts";
import type { Schema } from "../api/index.ts";
import {
  PROFILE_FIELDS,
  PROFILE_PROMPT_VERSION,
  type Profile,
  type ProfileField,
} from "./schema.ts";

function newId(prefix: string): string {
  return `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
}

function spaceNameFrom(title: string, url: string): string {
  const host = new URL(url).hostname.replace(/^www\./, "");
  const candidate = title.split(/[|–—-]/)[0]?.trim() || host;
  return candidate.slice(0, 120);
}

const KNOWLEDGE_KIND: Record<ProfileField, Schema<"KnowledgeItem">["kind"]> = {
  whatTheySell: "fact",
  whoTo: "fact",
  where: "fact",
  priceLevel: "fact",
  voice: "tone",
  proof: "fact",
};

export interface PersistReadInput {
  url: string;
  pageTitle: string;
  profile: Profile;
  model: string;
  steps: Schema<"AgentRun">["steps"];
  citations: Schema<"AgentRun">["citations"];
  usedCredits: number;
  startedAt: string;
  endedAt: string;
}

export interface PersistReadResult {
  spaceId: string;
  agentRunId: string;
  knowledgeItemIds: string[];
}

function sourcesFrom(profile: Profile) {
  return PROFILE_FIELDS.flatMap((field) => {
    const entry = profile[field];
    if (entry.status !== "found" || !entry.source) return [];
    return [{ field, value: entry.value, source: entry.source }];
  });
}

/** Creates the Space, one KnowledgeItem per sourced field, and the AgentRun. */
export async function persistRead(
  db: Db,
  input: PersistReadInput,
): Promise<PersistReadResult> {
  const spaceId = newId("spc");
  const agentRunId = newId("run");
  const now = new Date(input.endedAt);
  const sources = sourcesFrom(input.profile);
  const items = sources.map(({ field, value, source }) => ({
    id: newId("kno"),
    spaceId,
    kind: KNOWLEDGE_KIND[field],
    scope: "space" as const,
    scopeId: spaceId,
    text: (Array.isArray(value) ? value.join(" / ") : String(value)).slice(
      0,
      2000,
    ),
    source: "website" as const,
    evidence: source.quote.slice(0, 500),
    isPrivate: false,
    isEstimated: false,
    status: "suggested" as const,
    createdBy: { type: "agent" as const, id: "profile", agentRunId },
  }));

  await db.transaction(async (tx) => {
    await tx.insert(spaces).values({
      id: spaceId,
      name: spaceNameFrom(input.pageTitle, input.url),
      type: "business",
      website: input.url,
      agentMode: "ask_first",
      allowPromotion: false,
      status: "active",
    });
    if (items.length > 0) {
      await tx.insert(knowledgeItems).values(items);
    }
    await tx.insert(agentRuns).values({
      id: agentRunId,
      spaceId,
      agentId: "profile",
      kind: "task",
      subject: { type: "space", id: spaceId },
      modelVersion: input.model,
      promptVersion: PROFILE_PROMPT_VERSION,
      summary: `Read ${input.url} and saved ${items.length} sourced profile fields`,
      steps: input.steps,
      citations: input.citations,
      usedCredits: input.usedCredits,
      outputIds: items.map((item) => item.id),
      status: "done",
      startedAt: new Date(input.startedAt),
      endedAt: now,
    });
  });

  return {
    spaceId,
    agentRunId,
    knowledgeItemIds: items.map((item) => item.id),
  };
}

export interface PersistFailedReadInput {
  url: string;
  model: string;
  steps: Schema<"AgentRun">["steps"];
  usedCredits: number;
  startedAt: string;
  endedAt: string;
  failureClass: Schema<"AgentRun">["failureClass"];
}

/** Records a failed read so the AgentRun history still shows what happened. */
export async function persistFailedRead(
  db: Db,
  input: PersistFailedReadInput,
): Promise<{ spaceId: string; agentRunId: string }> {
  const spaceId = newId("spc");
  const agentRunId = newId("run");
  await db.transaction(async (tx) => {
    await tx.insert(spaces).values({
      id: spaceId,
      name: spaceNameFrom("", input.url),
      type: "business",
      website: input.url,
      agentMode: "ask_first",
      allowPromotion: false,
      status: "active",
    });
    await tx.insert(agentRuns).values({
      id: agentRunId,
      spaceId,
      agentId: "profile",
      kind: "task",
      subject: { type: "space", id: spaceId },
      modelVersion: input.model,
      promptVersion: PROFILE_PROMPT_VERSION,
      summary: `Failed to read ${input.url}`,
      steps: input.steps,
      usedCredits: input.usedCredits,
      status: "failed",
      failureClass: input.failureClass,
      startedAt: new Date(input.startedAt),
      endedAt: new Date(input.endedAt),
    });
  });
  return { spaceId, agentRunId };
}

export { PROFILE_PROMPT_VERSION };
