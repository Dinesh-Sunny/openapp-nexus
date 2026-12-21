// Eligibility engine: checks one Trend or Opportunity against the person's
// facts and rules. Nothing is hidden: every item gets a status, the reasons,
// and what would change it. Pure functions, no I/O.
import type { Schema } from "@/lib/api/index.ts";
import {
  activeRules,
  type FitFacts,
  type FitProfile,
  ruleLabel,
} from "./rules.ts";

type Money = Schema<"Money">;
type Difficulty = Schema<"DifficultyLevel">;
type WorkFormat = Schema<"WorkFormat">;

/** What the engine needs from a Trend or an Opportunity. */
export type FitItem = {
  id: string;
  title: string;
  category?: string;
  subcategory?: string;
  tags?: string[];
  formats?: WorkFormat[];
  location?: string;
  /** Who usually wins (Trend): informs, never blocks. */
  winners?: string[];
  /** Stated entry requirements (Opportunity). */
  requirements?: string[];
  value?: Money;
  cost?: Money;
  difficulty?: Difficulty;
};

export function fromTrend(t: Schema<"Trend">): FitItem {
  return {
    id: t.id,
    title: t.title,
    category: t.category,
    subcategory: t.subcategory,
    tags: t.tags,
    // Where past winners took part is history, not an entry rule, so format
    // rules apply to the open opportunities, not to the trend itself.
    winners: t.audiences,
    cost: t.typicalCost,
    difficulty: t.difficulty,
  };
}

export function fromOpportunity(o: Schema<"Opportunity">): FitItem {
  return {
    id: o.id,
    title: `${o.title} ${o.summary ?? ""}`,
    category: o.category,
    subcategory: o.subcategory,
    tags: o.tags,
    formats: o.format ? [o.format] : undefined,
    location: o.location,
    requirements: o.eligibility,
    value: o.value,
    difficulty: o.difficulty,
  };
}

/**
 * met: fine. gap: missing but fixable. blocker: cannot be fixed by you.
 * rule: outside one of your Must rules. check: we cannot tell yet.
 * note: useful to know, changes nothing. prefer: a Prefer rule hit or miss.
 */
export type CheckState =
  "met" | "gap" | "blocker" | "rule" | "check" | "note" | "prefer";

export type Check = {
  state: CheckState;
  label: string;
  /** What would change this, in a few words. */
  fix?: string;
  /** Groups checks one change would clear: "team", "company", "rule:<id>", "fact:age". */
  unlock?: string;
  /** For prefer: +1 met, -1 missed. */
  weight?: number;
};

export type FitStatus = "qualify" | "unknown" | "almost" | "rules" | "blocked";

export type Fit = {
  status: FitStatus;
  checks: Check[];
  prefer: number;
  valueGbp: number;
};

export const FIT_STATUS = {
  qualify: { label: "You qualify", short: "Qualify", rank: 0 },
  unknown: { label: "Needs your info", short: "Needs info", rank: 1 },
  almost: { label: "Almost there", short: "Almost", rank: 2 },
  rules: { label: "Outside your rules", short: "Your rules", rank: 3 },
  blocked: { label: "Not eligible", short: "Not eligible", rank: 4 },
} as const satisfies Record<
  FitStatus,
  { label: string; short: string; rank: number }
>;

/** Rough rates to compare amounts across currencies. Shown as approximate. */
const TO_GBP: Record<string, number> = {
  GBP: 1,
  USD: 0.79,
  EUR: 0.85,
  INR: 0.0095,
  CAD: 0.57,
  AUD: 0.52,
  SGD: 0.58,
};

export function toGbp(money: Money | undefined): number {
  if (!money) return 0;
  return (money.amount / 100) * (TO_GBP[money.currency] ?? 0);
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function requirementChecks(text: string, facts: FitFacts): Check {
  const t = text.toLowerCase();
  const team = t.match(
    /team(?:s)?(?: size)?(?: of)?\s*(\d+)\s*(?:to|-|–)\s*(\d+)/,
  );
  if (team) {
    const min = Number(team[1]);
    const max = Number(team[2]);
    const label = `Teams of ${min} to ${max}`;
    if (facts.teamSize === undefined)
      return {
        state: "check",
        label,
        fix: "Add your team size",
        unlock: "fact:teamSize",
      };
    if (facts.teamSize < min)
      return {
        state: "gap",
        label,
        fix: `Find ${plural(min - facts.teamSize, "teammate")}`,
        unlock: "team",
      };
    if (facts.teamSize > max)
      return {
        state: "gap",
        label,
        fix: `Enter with ${max} of your team`,
        unlock: "team",
      };
    return { state: "met", label };
  }
  const openTo = t.match(/^open to:\s*(.+)$/);
  if (openTo) {
    const who = openTo[1] ?? "";
    if (/^(individuals?|any person)/.test(who))
      return { state: "met", label: "Open to individuals" };
    if (/^any entity type/.test(who))
      return { state: "met", label: "Open to any entity type" };
    if (
      /^(small businesses|for-profit|businesses|registered companies|private sector)/.test(
        who,
      )
    ) {
      const ok = facts.hasCompany || facts.role === "business_owner";
      return ok
        ? { state: "met", label: "Registered company required" }
        : {
            state: "gap",
            label: "Registered company required",
            fix: "Register a business",
            unlock: "company",
          };
    }
    if (/^(legal entities|organisations?|organizations?)/.test(who)) {
      const ok = facts.hasCompany || facts.role === "business_owner";
      return ok
        ? { state: "met", label: "Organisations only" }
        : { state: "blocker", label: "Organisations only" };
    }
    if (/^(higher education|universities|research organi)/.test(who))
      return { state: "blocker", label: "Institutions only" };
    if (/^nonprofits?/.test(who))
      return { state: "blocker", label: "Nonprofits only" };
    if (
      /^(public bodies|public agencies|government|local authorities|tribal)/.test(
        who,
      )
    )
      return { state: "blocker", label: "Public bodies only" };
  }
  if (/^additional eligibility:/.test(t))
    return {
      state: "check",
      label: "See the funder's eligibility details",
      fix: "Check the official page",
    };
  if (/^invite only/.test(t)) return { state: "blocker", label: "Invite only" };
  if (/^open worldwide/.test(t))
    return { state: "met", label: "Open worldwide" };
  if (/(uk|united kingdom|british) residents?/.test(t)) {
    const country = (facts.country ?? "").toUpperCase();
    return country === "GB" || country === "UK" || country === "UNITED KINGDOM"
      ? { state: "met", label: "UK residents only" }
      : { state: "blocker", label: "UK residents only" };
  }
  if (/high school|grades? 9/.test(t)) {
    if (!facts.role)
      return {
        state: "check",
        label: "High school students",
        fix: "Add what you do",
        unlock: "fact:role",
      };
    return facts.role === "student" && (facts.age ?? 0) <= 19
      ? { state: "met", label: "High school students" }
      : { state: "blocker", label: "High school students only" };
  }
  const age = t.match(/aged?\s*(\d+)\s*(?:to|-|–)\s*(\d+)/);
  if (age) {
    const min = Number(age[1]);
    const max = Number(age[2]);
    const label = `Ages ${min} to ${max}`;
    if (facts.age === undefined)
      return { state: "check", label, fix: "Add your age", unlock: "fact:age" };
    return facts.age >= min && facts.age <= max
      ? { state: "met", label }
      : { state: "blocker", label: `${label} only` };
  }
  if (/legal age|majority|18\+|over 18|18 or older/.test(t)) {
    if (facts.age === undefined)
      return {
        state: "check",
        label: "Adults only",
        fix: "Add your age",
        unlock: "fact:age",
      };
    return facts.age >= 18
      ? { state: "met", label: "Adults only" }
      : { state: "blocker", label: "Adults only" };
  }
  if (/\bstudents?\b/.test(t)) {
    if (!facts.role)
      return {
        state: "check",
        label: "Students",
        fix: "Add what you do",
        unlock: "fact:role",
      };
    return facts.role === "student"
      ? { state: "met", label: "Students" }
      : { state: "blocker", label: "Students only" };
  }
  if (/all countries/.test(t)) return { state: "met", label: "Open worldwide" };
  if (/countr|resident/.test(t))
    return {
      state: "check",
      label: "Country list applies",
      fix: "Check the host's list",
    };
  return { state: "check", label: text, fix: "Check this yourself" };
}

function winnerNote(who: string, facts: FitFacts): Check {
  const w = who.toLowerCase();
  if (w.includes("student"))
    return facts.role === "student"
      ? { state: "met", label: "Students win this often" }
      : { state: "note", label: "Most winners were students" };
  if (w.includes("business")) {
    const ok = facts.hasCompany || facts.role === "business_owner";
    return ok
      ? { state: "met", label: "Businesses win this" }
      : {
          state: "gap",
          label: "Winners run a business",
          fix: "Register a business",
          unlock: "company",
        };
  }
  return { state: "note", label: `Winners: ${who}` };
}

function haystack(item: FitItem): string {
  return [item.title, item.category, item.subcategory, ...(item.tags ?? [])]
    .join(" ")
    .toLowerCase();
}

function ruleChecks(item: FitItem, profile: FitProfile): Check[] {
  const out: Check[] = [];
  for (const rule of activeRules(profile, item.category)) {
    const label = ruleLabel(rule);
    let ok: boolean | undefined;
    switch (rule.kind) {
      case "online_only":
        if (item.formats?.length) ok = item.formats.includes("online");
        break;
      case "near_me":
        if (item.formats?.length) {
          if (item.formats.includes("online")) ok = true;
          else if (item.location && rule.text)
            ok = item.location.toLowerCase().includes(rule.text.toLowerCase());
        }
        break;
      case "min_prize":
        if (item.value && rule.amount)
          ok = toGbp(item.value) >= toGbp(rule.amount);
        break;
      case "max_cost":
        if (item.cost && rule.amount)
          ok = toGbp(item.cost) <= toGbp(rule.amount);
        break;
      case "skip_topic":
        if (rule.text) ok = !haystack(item).includes(rule.text.toLowerCase());
        break;
      case "max_difficulty": {
        const rank = { beginner: 0, intermediate: 1, advanced: 2 } as const;
        if (item.difficulty && rule.difficulty)
          ok = rank[item.difficulty] <= rank[rule.difficulty];
        break;
      }
      case "free_text":
        out.push({ state: "check", label, fix: "The AI will check this soon" });
        continue;
    }
    if (ok === undefined) continue;
    if (rule.strength === "prefer")
      out.push({ state: "prefer", label, weight: ok ? 1 : -1 });
    else
      out.push(
        ok
          ? { state: "met", label }
          : {
              state: "rule",
              label,
              fix: "Turn this rule off",
              unlock: `rule:${rule.id}`,
            },
      );
  }
  return out;
}

export function evaluate(item: FitItem, profile: FitProfile): Fit {
  const checks: Check[] = [
    ...(item.requirements ?? []).map((r) =>
      requirementChecks(r, profile.facts),
    ),
    ...(item.winners ?? []).map((w) => winnerNote(w, profile.facts)),
    ...ruleChecks(item, profile),
  ];
  const has = (s: CheckState) => checks.some((c) => c.state === s);
  const needsInfo = checks.some((c) => c.state === "check");
  const status: FitStatus = has("blocker")
    ? "blocked"
    : has("rule")
      ? "rules"
      : has("gap")
        ? "almost"
        : needsInfo
          ? "unknown"
          : "qualify";
  const prefer = checks.reduce((sum, c) => sum + (c.weight ?? 0), 0);
  return { status, checks, prefer, valueGbp: toGbp(item.value) };
}

const gaps = (fit: Fit) =>
  fit.checks.filter((c) => c.state === "gap" || c.state === "rule").length;

/** Most helpful first: status, then fewest gaps, then Prefer rules, then value. */
export function compareFit(a: Fit, b: Fit): number {
  return (
    FIT_STATUS[a.status].rank - FIT_STATUS[b.status].rank ||
    gaps(a) - gaps(b) ||
    b.prefer - a.prefer ||
    b.valueGbp - a.valueGbp
  );
}

/** The one check to show on a card: the first thing standing in the way. */
export function headline(fit: Fit): Check | undefined {
  const order: CheckState[] = [
    "blocker",
    "rule",
    "gap",
    "check",
    "met",
    "note",
  ];
  for (const state of order) {
    const found = fit.checks.find((c) => c.state === state);
    if (found) return found;
  }
  return undefined;
}

export type Unlock = { key: string; count: number; fix: string };

/**
 * Changes ranked by how many items each would move to "You qualify" on its
 * own (items held back by exactly one kind of change), then by items it helps.
 */
export function unlocks(fits: readonly Fit[]): Unlock[] {
  const tally = new Map<string, Unlock & { helps: number }>();
  for (const fit of fits) {
    if (fit.status === "blocked") continue;
    const keys = new Set<string>();
    let fix = new Map<string, string>();
    for (const c of fit.checks) {
      if (
        (c.state === "gap" || c.state === "rule" || c.state === "check") &&
        c.unlock
      ) {
        keys.add(c.unlock);
        fix = fix.set(c.unlock, c.fix ?? c.label);
      }
    }
    const blocking = [...keys].filter((k) =>
      fit.checks.some((c) => c.unlock === k && c.state !== "check"),
    );
    for (const key of keys) {
      const entry = tally.get(key) ?? {
        key,
        count: 0,
        helps: 0,
        fix: fix.get(key) ?? key,
      };
      entry.helps += 1;
      if (blocking.length === 1 && blocking[0] === key) entry.count += 1;
      if (blocking.length === 0 && key.startsWith("fact:")) entry.count += 1;
      tally.set(key, entry);
    }
  }
  return [...tally.values()]
    .sort((a, b) => b.count - a.count || b.helps - a.helps)
    .map(({ key, count, fix }) => ({ key, count, fix }));
}
