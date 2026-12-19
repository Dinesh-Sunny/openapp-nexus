// Narrow public interface of the playbooks feature: route handler + screen.
export { PlaybooksExplorer } from "./components/PlaybooksExplorer.tsx";
export {
  handleListPlaybooks,
  type PlaybookSearchResult,
  type PlaybookSearchStep,
  searchPlaybooks,
} from "./server/search.ts";
