// Shared client-safe tool call args/result types for the onboarding thread UI.
import type { Schema } from "@/lib/api/index.ts";
import type { IdeaQuestion } from "./schema.ts";
import type { IdeaState } from "./stream.ts";

export const RESOLVE_TOOL = "resolve_space";
export const CREATE_SPACE_TOOL = "create_space";
export const USE_SPACE_TOOL = "use_space";
export const ASK_SPACE_TOOL = "ask_space";
export const IDEA_TOOL = "idea_profile";
export const IDEA_QUESTION_TOOL = "idea_question";

export type ResolveToolArgs = { message: string };

export type ResolveToolResult = {
  message: string;
  phase: "running" | "done" | "error";
  resolution: Schema<"SpaceResolution"> | null;
  error: string | null;
};

export type SpaceCardToolArgs = { spaceId: string };

export type SpaceCardToolResult = {
  space: Schema<"Space">;
  previousSpaceId: string | null;
  reason: string;
  oneLine: string | null;
};

export type AskSpaceToolArgs = {
  questionId: string;
  question: string;
  options: Schema<"ResolveOption">[];
};

export type AskSpaceToolResult = {
  questionId: string;
  message: string;
  question: string;
  options: Schema<"ResolveOption">[];
  proposedSpace: Schema<"ProposedSpace"> | null;
  reason: string;
  previousSpaceId: string | null;
};

export type IdeaToolArgs = { spaceId: string; text: string };

export type IdeaToolResult = {
  spaceId: string;
  text: string;
  phase: IdeaState["phase"];
  fields: IdeaState["fields"];
  questions: IdeaQuestion[];
  steps: IdeaState["steps"];
  error: IdeaState["error"];
  model: string | null;
  saved: IdeaState["result"];
};

export type IdeaQuestionToolArgs = {
  spaceId: string;
  question: IdeaQuestion;
};

export type IdeaQuestionToolResult = {
  spaceId: string;
  question: IdeaQuestion;
};
