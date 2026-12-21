// Merges what was read from the person's words into their profile and lists
// what changed, so the screen can say it back and offer Undo.
import type { FitRead } from "./read-text.ts";
import {
  type FitProfile,
  type FitRule,
  ROLE_LABEL,
  ruleLabel,
} from "./rules.ts";

export function mergeRead(
  profile: FitProfile,
  read: FitRead,
  text: string,
  now = new Date(),
): { profile: FitProfile; changes: string[] } {
  const changes: string[] = [];
  const f = read.facts;
  if (f.name) changes.push(`Name: ${f.name}`);
  if (f.role) changes.push(ROLE_LABEL[f.role]);
  if (f.age) changes.push(`Age ${f.age}`);
  if (f.city || f.country)
    changes.push([f.city, f.country].filter(Boolean).join(", "));
  if (f.teamSize)
    changes.push(f.teamSize === 1 ? "Solo" : `Team of ${f.teamSize}`);
  if (f.hasCompany !== undefined)
    changes.push(f.hasCompany ? "Has a company" : "No company yet");

  const known = new Set(profile.rules.map(ruleLabel));
  const added: FitRule[] = [];
  read.rules.forEach((draft, index) => {
    const rule: FitRule = {
      ...draft,
      id: `rul_${now.getTime().toString(36)}${index}`,
      source: "you",
      status: "on",
      createdAt: now.toISOString(),
    };
    const label = ruleLabel(rule);
    if (known.has(label)) return;
    known.add(label);
    added.push(rule);
    changes.push(
      `${draft.strength === "must" ? "Must" : "Prefer"}: ${
        draft.amount && draft.kind === "max_cost" && draft.amount.amount === 0
          ? "Free only"
          : label
      }`,
    );
  });

  return {
    profile: {
      ...profile,
      about: profile.about?.trim() ? profile.about : text.trim(),
      facts: { ...profile.facts, ...stripUndefined(f) },
      rules: [...added, ...profile.rules],
    },
    changes,
  };
}

function stripUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}

/** One line under the name, built from facts: "Working · 34 · London · Solo". */
export function factLine(profile: FitProfile): string {
  const f = profile.facts;
  return [
    f.role ? ROLE_LABEL[f.role] : undefined,
    f.age ? String(f.age) : undefined,
    f.city ?? f.country,
    f.teamSize === undefined
      ? undefined
      : f.teamSize === 1
        ? "Solo"
        : `Team of ${f.teamSize}`,
    f.hasCompany === undefined
      ? undefined
      : f.hasCompany
        ? "Has a company"
        : "No company",
  ]
    .filter(Boolean)
    .join(" · ");
}
