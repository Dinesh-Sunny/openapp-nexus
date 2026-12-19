// Server-safe public interface of the providers feature (route handlers and pages).
export {
  handleAcceptJob,
  handleDeclineJob,
  handleListProviderJobs,
  handleListProviders,
  handleListTaskMatches,
  handleMatchTask,
  handleOfferMatch,
} from "./server/handlers.ts";
export type { AcceptJobDeps, MatchTaskDeps } from "./server/service.ts";
export {
  acceptJob,
  declineJob,
  listProviderJobs,
  listProviders,
  listTaskMatches,
  MatchError,
  matchTask,
  offerMatch,
} from "./server/service.ts";
