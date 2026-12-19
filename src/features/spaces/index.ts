// Narrow public interface of the spaces feature.
export {
  DEMO_SPACE_ID,
  isDemoSpace,
  SPACE_COOKIE,
  SPACE_TYPE_CHOICE_LABEL,
  SPACE_TYPE_LABEL,
  SPACE_TYPES,
  type SpaceType,
} from "./constants.ts";
export {
  getCurrentSpace,
  getCurrentSpaceFromCookies,
  getCurrentSpaceName,
  parseSpaceCookie,
  resolveCurrentSpace,
  type SpaceSummary,
  spaceCookieHeader,
} from "./server/current-space.ts";
export {
  createSpace,
  createSpaceInputSchema,
  getSpace,
  handleCreateSpace,
  handleGetSpace,
  handleListSpaces,
  handleSelectSpace,
  listSpaces,
  toSpace,
} from "./server/spaces.ts";
