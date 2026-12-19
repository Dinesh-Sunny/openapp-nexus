// Server-safe public interface of the playbooks feature (route handlers).
export {
  getPlaybookTemplate,
  handleListPlaybooks,
  type PlaybookSearchResult,
  type PlaybookSearchStep,
  searchPlaybooks,
} from "./server/search.ts";
