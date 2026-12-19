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

type KnowledgeKind = Schema<"KnowledgeItem">["kind"];
type KnowledgeScope = Schema<"KnowledgeItem">["scope"];
type KnowledgeSource = NonNullable<Schema<"KnowledgeItem">["source"]>;

// Exhaustive maps: adding a contract enum value without updating these fails typecheck.
export const KNOWLEDGE_KIND_FLAGS = {
  fact: true,
  rule: true,
  tone: true,
  preference: true,
  learned: true,
  note: true,
  person_note: true,
  brief: true,
  lesson: true,
  provider_note: true,
} as const satisfies Record<KnowledgeKind, true>;

export const KNOWLEDGE_SCOPE_FLAGS = {
  user: true,
  space: true,
  goal: true,
  playbook: true,
  task: true,
  agent: true,
  provider: true,
  playbook_template: true,
  brand_kit: true,
  offer: true,
  audience: true,
} as const satisfies Record<KnowledgeScope, true>;

export const KNOWLEDGE_SOURCE_FLAGS = {
  owner: true,
  agent: true,
  website: true,
  google: true,
  till: true,
  provider: true,
} as const satisfies Record<KnowledgeSource, true>;

export const KNOWLEDGE_KINDS = Object.keys(KNOWLEDGE_KIND_FLAGS) as [
  KnowledgeKind,
  ...KnowledgeKind[],
];

export const KNOWLEDGE_SCOPES = Object.keys(KNOWLEDGE_SCOPE_FLAGS) as [
  KnowledgeScope,
  ...KnowledgeScope[],
];

export const KNOWLEDGE_SOURCES = Object.keys(KNOWLEDGE_SOURCE_FLAGS) as [
  KnowledgeSource,
  ...KnowledgeSource[],
];
