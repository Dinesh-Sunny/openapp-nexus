// Server-safe public interface of the onboarding feature (route handlers, tests).

export type { SpaceCandidate } from "./agent.ts";
export { buildResolverPrompt, runResolverAgent } from "./agent.ts";
export type { ReadIdeaEvent } from "./events.ts";
export { finaliseIdea, runIdeaAgent } from "./idea-agent.ts";
export {
  IDEA_AGENT_ID,
  IDEA_FIELDS,
  IDEA_PROMPT_VERSION,
  type IdeaProfile,
  type IdeaQuestion,
  ideaOutputSchema,
  NEW_SPACE_VALUE,
  RESOLVER_AGENT_ID,
  RESOLVER_PROMPT_VERSION,
  type ResolvedDecision,
  resolveAskAnswer,
  resolverOutputSchema,
  validateDecision,
} from "./schema.ts";
export {
  handleReadIdea,
  type PersistIdeaInput,
  type PersistIdeaResult,
  persistIdea,
} from "./server/read-idea.ts";
export {
  handleResolveSpace,
  loadSpaceCandidates,
  type ResolveDeps,
} from "./server/resolve.ts";
