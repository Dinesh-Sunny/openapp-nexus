// Server-safe public interface of the fit feature (route handlers, tests).

export {
  evaluate,
  FIT_STATUS,
  fromOpportunity,
  headline,
} from "./lib/eligibility.ts";
export { handleReadFitText } from "./server/read.ts";
