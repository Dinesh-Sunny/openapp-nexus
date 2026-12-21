// Look of each outcome family (label + icon). One registry, so a Trend, an
// Opportunity and a filter chip of the same family always look alike.
import {
  AwardIcon,
  BriefcaseIcon,
  CoinsIcon,
  GraduationCapIcon,
  HeartHandshakeIcon,
  MegaphoneIcon,
  PiggyBankIcon,
  UsersIcon,
} from "lucide-react";
import type { Schema } from "@/lib/api/index.ts";

export type OutcomeFamily = Schema<"Trend">["outcomeFamily"];

/** tint: the soft panel colour on cards (Jobriver-style pastel header). */
type Look = {
  label: string;
  icon: typeof CoinsIcon;
  tint: string;
  /** Icon colour on the tint. */
  ink: string;
};

export const OUTCOME_LOOKS = {
  money: {
    label: "Money",
    icon: CoinsIcon,
    tint: "bg-chart-1/10",
    ink: "text-chart-1",
  },
  customers: {
    label: "Customers",
    icon: UsersIcon,
    tint: "bg-chart-2/10",
    ink: "text-chart-2",
  },
  savings: {
    label: "Savings",
    icon: PiggyBankIcon,
    tint: "bg-chart-3/10",
    ink: "text-chart-3",
  },
  career: {
    label: "Career",
    icon: BriefcaseIcon,
    tint: "bg-chart-4/15",
    ink: "text-chart-4",
  },
  press: {
    label: "Press",
    icon: MegaphoneIcon,
    tint: "bg-chart-2/10",
    ink: "text-chart-2",
  },
  credibility: {
    label: "Credibility",
    icon: AwardIcon,
    tint: "bg-chart-4/15",
    ink: "text-chart-4",
  },
  skills: {
    label: "Skills",
    icon: GraduationCapIcon,
    tint: "bg-chart-1/10",
    ink: "text-chart-1",
  },
  impact: {
    label: "Impact",
    icon: HeartHandshakeIcon,
    tint: "bg-chart-5/12",
    ink: "text-chart-5",
  },
} as const satisfies Record<OutcomeFamily, Look>;

export const OUTCOME_ORDER = Object.keys(OUTCOME_LOOKS) as OutcomeFamily[];
