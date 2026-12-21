// Client-side exports of the trends feature (safe to import from pages).

export { setMark, useEventMarks } from "@/lib/event-marks";
export { ExplorePage } from "./components/ExplorePage.tsx";
export { TrendCard } from "./components/TrendCard.tsx";
export { TrendingWins } from "./components/TrendingWins.tsx";
export { TrendPage } from "./components/TrendPage.tsx";
export { WinPostCard } from "./components/WinPostCard.tsx";
export {
  DIFFICULTY_LABEL,
  EFFORT_LABEL,
  FORMAT_LABEL,
} from "./lib/facets.ts";
export { formatGrowth, formatMeasure } from "./lib/format.ts";
export {
  OUTCOME_LOOKS,
  OUTCOME_ORDER,
  type OutcomeFamily,
} from "./lib/looks.ts";
