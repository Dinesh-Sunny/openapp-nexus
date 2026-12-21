// Client-side exports of the fit feature (safe to import from pages).
export { FitLine, FitPill } from "./components/FitBadge.tsx";
export { FitPage } from "./components/FitPage.tsx";
export { FitReasons } from "./components/FitReasons.tsx";
export { YouBar } from "./components/YouBar.tsx";
export { applyFitText } from "./lib/apply-text.ts";
export {
  compareFit,
  evaluate,
  FIT_STATUS,
  type Fit,
  type FitStatus,
  fromOpportunity,
  fromTrend,
} from "./lib/eligibility.ts";
export { type FitUniverse, loadUniverse } from "./lib/load.ts";
export { hasProfile } from "./lib/rules.ts";
export {
  currentFitProfile,
  reloadFitProfile,
  useFitProfile,
} from "./lib/use-fit-profile.ts";
