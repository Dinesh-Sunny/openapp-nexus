// Server-safe public interface of the profile feature (route handlers).
export type { ReadLinkEvent } from "./events.ts";
export { handleReadLink } from "./server/read-link.ts";
