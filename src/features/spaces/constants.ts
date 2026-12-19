// Shared Space constants safe for both server and client bundles.
import type { Schema } from "../../lib/api/index.ts";

/** httpOnly cookie holding the current Space id. */
export const SPACE_COOKIE = "openapp_space";

/** Seeded demo Space; labelled Demo and only current when it is the only Space. */
export const DEMO_SPACE_ID = "spc_cafe";

export const SPACE_TYPES = ["business", "app", "creator", "other"] as const;

export type SpaceType = Schema<"Space">["type"];

export const SPACE_TYPE_LABEL: Record<SpaceType, string> = {
  business: "Business",
  app: "App or product",
  creator: "Creator or pro",
  other: "Something else",
};

export const SPACE_TYPE_CHOICE_LABEL: Record<SpaceType, string> = {
  business: "Business",
  app: "App or product",
  creator: "You, as a creator or pro",
  other: "Something else",
};

export function isDemoSpace(spaceId: string): boolean {
  return spaceId === DEMO_SPACE_ID;
}

export const KNOWLEDGE_KINDS = [
  "fact",
  "rule",
  "tone",
  "preference",
  "learned",
  "note",
  "person_note",
  "brief",
  "lesson",
  "provider_note",
] as const satisfies readonly Schema<"KnowledgeItem">["kind"][];

export const KNOWLEDGE_SCOPES = [
  "user",
  "space",
  "goal",
  "playbook",
  "task",
  "agent",
  "provider",
  "playbook_template",
  "brand_kit",
  "offer",
  "audience",
] as const satisfies readonly Schema<"KnowledgeItem">["scope"][];

export const KNOWLEDGE_SOURCES = [
  "owner",
  "agent",
  "website",
  "google",
  "till",
  "provider",
] as const satisfies readonly Schema<"KnowledgeItem">["source"][];
