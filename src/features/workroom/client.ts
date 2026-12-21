// Client-side exports of the workroom feature (safe to import from pages).

export { ChangesCard } from "./components/ChangesCard.tsx";
export { WorkroomHeader } from "./components/WorkroomHeader.tsx";
export {
  useWorkroomRailGroups,
  WorkroomNav,
} from "./components/WorkroomNav.tsx";
export {
  WorkroomOverview,
  WorkroomPage,
  WorkroomTrace,
} from "./components/WorkroomPages.tsx";
export {
  useWorkroom,
  useWorkroomStore,
  WorkroomProvider,
} from "./components/WorkroomProvider.tsx";
export { WorkroomRail } from "./components/WorkroomRail.tsx";
export { WorkroomSidePanel } from "./components/WorkroomSidePanel.tsx";
export {
  createWorkroomAgentAdapter,
  WORKROOM_CHANGES_TOOL,
} from "./lib/agent-adapter.ts";
export {
  type CrewPreview,
  crewPreview,
  offlineCrew,
} from "./lib/crew-templates.ts";
export { setupKey } from "./lib/store.ts";
