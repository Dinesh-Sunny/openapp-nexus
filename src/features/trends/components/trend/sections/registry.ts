// Trend page templates: one main layout, with the sections and wording that
// fit each kind of win. Resolved by subcategory, then category, then outcome
// family, so new categories fall back to a sensible default.
import type { Schema } from "@/lib/api/index.ts";

export type SectionId = "prizes" | "teams" | "regions";

export type TrendTemplate = {
  deadlineTitle: string;
  prizeTitle: string;
  sections: readonly SectionId[];
};

const DEFAULT: TrendTemplate = {
  deadlineTitle: "Open now",
  prizeTitle: "What people won",
  sections: ["prizes", "regions"],
};

const BY_FAMILY: Partial<
  Record<Schema<"Trend">["outcomeFamily"], Partial<TrendTemplate>>
> = {
  money: { prizeTitle: "What people made" },
  savings: {
    prizeTitle: "What people saved",
    deadlineTitle: "Programmes open now",
  },
  career: { prizeTitle: "What people landed", sections: ["regions"] },
};

/** Keyed by category or subcategory label (sentence case, as in the data). */
const BY_LABEL: Record<string, Partial<TrendTemplate>> = {
  "Hackathons and competitions": {
    deadlineTitle: "Hackathons closing next",
    prizeTitle: "Prize ladder",
    sections: ["prizes", "teams", "regions"],
  },
  "AI hackathons": {
    deadlineTitle: "AI hackathons closing next",
  },
};

export function resolveTemplate(trend: Schema<"Trend">): TrendTemplate {
  return {
    ...DEFAULT,
    ...BY_FAMILY[trend.outcomeFamily],
    ...(trend.category ? BY_LABEL[trend.category] : undefined),
    ...(trend.subcategory ? BY_LABEL[trend.subcategory] : undefined),
  };
}
