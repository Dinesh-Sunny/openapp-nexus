// NDJSON events streamed by POST /api/spaces/read-idea, typed from the
// contract so any drift between the stream and openapi.yaml fails typecheck.
import type { Schema } from "../../lib/api/index.ts";
import type { IdeaField } from "./schema.ts";

export type ReadIdeaEvent = Schema<"ReadIdeaEvent">;
export type IdeaWireField = Schema<"IdeaFieldEvent">["field"];

/** Idea field -> contract wire name (snake_case enums in openapi.yaml). */
export const IDEA_WIRE_FIELD: Record<IdeaField, IdeaWireField> = {
  what: "what",
  whoFor: "who_for",
  stage: "stage",
};

export const IDEA_FIELD_BY_WIRE: Record<IdeaWireField, IdeaField> = {
  what: "what",
  who_for: "whoFor",
  stage: "stage",
};
