// Profile card, flat and left-aligned (Dribbble TimX, Hilina): avatar, name
// and facts in one row; then your own words, three tappable
// counts, how complete the profile is, one Edit button, and your rules.
import { PencilIcon, UserIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { factLine } from "../lib/merge.ts";
import type { FitProfile } from "../lib/rules.ts";

export type Stat = { key: string; value: number; label: string };

function initials(name: string | undefined): string | null {
  if (!name) return null;
  const parts = name.trim().split(/\s+/);
  return (
    (parts[0]?.[0] ?? "").concat(parts[1]?.[0] ?? "").toUpperCase() || null
  );
}

/** Which basic facts are still missing, in the order we ask for them. */
export function missingFacts(profile: FitProfile): string[] {
  const f = profile.facts;
  return [
    f.name ? null : "name",
    f.role ? null : "what you do",
    f.age === undefined ? "age" : null,
    f.city || f.country ? null : "where you are",
    f.teamSize === undefined ? "team size" : null,
    f.hasCompany === undefined ? "company" : null,
  ].filter((x): x is string => x !== null);
}
const FACT_TOTAL = 6;

export function ProfileHeader({
  profile,
  stats,
  onStat,
  onEdit,
  children,
}: {
  profile: FitProfile;
  stats: Stat[];
  onStat: (key: string) => void;
  onEdit: () => void;
  /** Rules, shown at the bottom of the card. */
  children?: ReactNode;
}) {
  const letters = initials(profile.facts.name);
  const facts = factLine(profile).split(" · ").filter(Boolean);
  const missing = missingFacts(profile);
  const filled = FACT_TOTAL - missing.length;
  return (
    <section
      aria-label="Your profile"
      className="motion-enter flex flex-col gap-5 rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex items-center gap-4">
        <div
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary"
          aria-hidden
        >
          {letters ?? <UserIcon className="size-6" />}
        </div>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="truncate text-lg font-semibold tracking-tight">
            {profile.facts.name ?? "Your profile"}
          </h1>
          <p className="line-clamp-2 text-xs text-muted-foreground">
            {facts.length > 0 ? facts.join(" · ") : "Nothing about you yet"}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-5">
        {profile.about || facts.length === 0 ? (
          <p className="line-clamp-3 text-sm text-muted-foreground">
            {profile.about ??
              "Tell us about you. We check every win and opportunity against it."}
          </p>
        ) : null}

        <ul className="grid grid-cols-3 divide-x divide-border border-y border-border py-3">
          {stats.map((stat) => (
            <li key={stat.key}>
              <button
                type="button"
                onClick={() => onStat(stat.key)}
                className="motion-colors flex min-h-11 w-full flex-col items-center justify-center rounded-md hover:text-primary focus-ring"
              >
                <span className="text-lg leading-tight font-semibold tabular-nums">
                  {stat.value}
                </span>
                <span className="text-xs text-muted-foreground">
                  {stat.label}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-medium">Profile</span>
            <span className="text-muted-foreground tabular-nums">
              {filled} of {FACT_TOTAL}
            </span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-label="Profile complete"
            aria-valuemin={0}
            aria-valuemax={FACT_TOTAL}
            aria-valuenow={filled}
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${(filled / FACT_TOTAL) * 100}%` }}
            />
          </div>
          {missing.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              Add {missing.slice(0, 2).join(" and ")} to settle more.
            </p>
          ) : null}
        </div>

        <Button
          variant="outline"
          className="h-11 rounded-full"
          onClick={onEdit}
        >
          <PencilIcon aria-hidden />
          Edit profile
        </Button>
      </div>

      {children ? (
        <div className="border-t border-border pt-4">{children}</div>
      ) : null}
    </section>
  );
}
