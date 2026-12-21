// Narrow public interface of the spaces feature.
export {
  DEMO_SPACE_ID,
  isDemoSpace,
  KNOWLEDGE_KINDS,
  KNOWLEDGE_SCOPES,
  KNOWLEDGE_SOURCES,
  SPACE_COOKIE,
  SPACE_TYPE_CHOICE_LABEL,
  SPACE_TYPE_LABEL,
  SPACE_TYPES,
  type SpaceType,
} from "./constants.ts";
export {
  cookieOwner,
  getCurrentSpace,
  getCurrentSpaceFromCookies,
  getCurrentSpaceName,
  parseSpaceCookie,
  requestOwner,
  resolveCurrentSpace,
  type SpaceSummary,
  spaceCookieHeader,
} from "./server/current-space.ts";
export {
  addKnowledgeInputSchema,
  handleAddKnowledge,
  toKnowledgeItem,
} from "./server/knowledge.ts";
export {
  archiveSpace,
  createSpace,
  createSpaceInputSchema,
  getSpace,
  handleArchiveSpace,
  handleCreateSpace,
  handleGetSpace,
  handleListSpaces,
  handleSelectSpace,
  handleUpdateSpace,
  listSpaces,
  toSpace,
  updateSpace,
  updateSpaceInputSchema,
} from "./server/spaces.ts";
