"use client";

// Profile: one column, no side-by-side layouts. A flat profile header
// (who you are, how complete, three counts), then tabs:
//   Matches   - what would open up the most, then every open event by fit
//   About you - the facts eligibility needs, edited in place
//   Rules     - each rule as a row (must / prefer, on / paused, how many
//               events it changes) and topics to skip as tags
//   Tell us   - say it in your own words; we read rules and facts from it
// Tabs and filters use affectUI's free Segmented Control; topics use its
// free Tag Input.
import {
  ArrowRightIcon,
  PauseIcon,
  PencilIcon,
  PlayIcon,
  PlusIcon,
  Trash2Icon,
  UnlockIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { TagInput } from "@/components/ui/tag-input";
import { Textarea } from "@/components/ui/textarea";
import { useApi } from "@/hooks/use-api";
import { useEventMarks } from "@/lib/event-marks";
import { cn } from "@/lib/utils";
import {
  compareFit,
  evaluate,
  FIT_STATUS,
  type FitStatus,
  fromOpportunity,
  unlocks,
} from "../lib/eligibility.ts";
import { type FitUniverse, loadUniverse } from "../lib/load.ts";
import { factLine } from "../lib/merge.ts";
import {
  type FitProfile,
  type FitRule,
  hasProfile,
  ruleLabel,
} from "../lib/rules.ts";
import { saveFitProfile, useFitProfile } from "../lib/use-fit-profile.ts";
import { AddRule } from "./AddRule.tsx";
import { FactsForm } from "./FactsForm.tsx";
import { FitGrid, type FitTile } from "./FitGrid.tsx";
import { missingFacts } from "./ProfileHeader.tsx";
import { TalkBox } from "./TalkBox.tsx";

type Tab = "matches" | "about" | "rules" | "talk";
const STATUSES = Object.keys(FIT_STATUS) as FitStatus[];
const FACT_TOTAL = 6;

function initials(name: string | undefined): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] ?? "").concat(parts[1]?.[0] ?? "").toUpperCase() || "?";
}

function Header({
  profile,
  stats,
  onStat,
}: {
  profile: FitProfile;
  stats: { key: Tab | FitStatus; value: number; label: string }[];
  onStat: (key: Tab | FitStatus) => void;
}) {
  const facts = factLine(profile).split(" · ").filter(Boolean);
  const missing = missingFacts(profile);
  const filled = FACT_TOTAL - missing.length;
  return (
    <section
      aria-label="Your profile"
      className="motion-enter flex flex-col gap-5"
    >
      <div className="flex flex-wrap items-center gap-4">
        <div
          aria-hidden
          className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary/10 text-2xl font-semibold text-primary"
        >
          {initials(profile.facts.name)}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="truncate text-2xl font-semibold tracking-tight">
            {profile.facts.name ?? "Your profile"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {facts.length
              ? facts.join(" · ")
              : "Tell us a little about you so we can check what you qualify for."}
          </p>
        </div>
        <Button
          variant="outline"
          className="h-11 rounded-full px-4"
          onClick={() => onStat("about")}
        >
          <PencilIcon aria-hidden />
          Edit
        </Button>
      </div>

      {profile.about ? (
        <p className="max-w-2xl text-sm text-muted-foreground">
          {profile.about}
        </p>
      ) : null}

      <div className="grid grid-cols-3 divide-x divide-border rounded-2xl border border-border">
        {stats.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => onStat(s.key)}
            className="flex min-h-16 flex-col items-start justify-center gap-0.5 px-4 py-3 text-left motion-colors hover:bg-muted/40 focus-ring"
          >
            <span className="text-2xl font-semibold tabular-nums">
              {s.value}
            </span>
            <span className="text-xs text-muted-foreground">{s.label}</span>
          </button>
        ))}
      </div>

      {missing.length ? (
        <div className="flex flex-wrap items-center gap-3">
          <div
            className="h-2 min-w-40 flex-1 overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={FACT_TOTAL}
            aria-valuenow={filled}
            aria-label="Profile complete"
          >
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${(filled / FACT_TOTAL) * 100}%` }}
            />
          </div>
          <span className="text-sm text-muted-foreground">
            {filled} of {FACT_TOTAL} ·{" "}
            <button
              type="button"
              className="underline"
              onClick={() => onStat("about")}
            >
              Add your {missing[0]}
            </button>
          </span>
        </div>
      ) : null}
    </section>
  );
}

function Unlocks({
  ranked,
  profile,
  onRule,
  onFact,
}: {
  ranked: ReturnType<typeof unlocks>;
  profile: FitProfile;
  onRule: (rule: FitRule) => void;
  onFact: () => void;
}) {
  if (!ranked.length) return null;
  return (
    <section aria-labelledby="fit-unlocks" className="flex flex-col gap-2">
      <h2
        id="fit-unlocks"
        className="flex items-center gap-2 text-sm font-medium"
      >
        <UnlockIcon className="size-4 text-highlight" aria-hidden />
        What would open up the most
      </h2>
      <ul className="divide-y divide-border rounded-2xl border border-border">
        {ranked.map((u) => {
          const rule = u.key.startsWith("rule:")
            ? profile.rules.find((r) => r.id === u.key.slice(5))
            : undefined;
          return (
            <li key={u.key}>
              <button
                type="button"
                onClick={() => (rule ? onRule(rule) : onFact())}
                className="group flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left motion-colors hover:bg-muted/40 focus-ring"
              >
                <span className="flex-1 text-sm font-medium">
                  {rule ? `Turn off "${ruleLabel(rule)}"` : u.fix}
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">
                  {u.key.startsWith("fact:")
                    ? `settles ${u.count}`
                    : `+${u.count} you'd qualify for`}
                </span>
                <ArrowRightIcon
                  className="size-4 text-muted-foreground group-hover:text-foreground"
                  aria-hidden
                />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function RuleRow({
  rule,
  hits,
  onToggle,
  onDelete,
}: {
  rule: FitRule;
  hits: number;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const on = rule.status === "on";
  return (
    <li className="flex min-h-16 items-center gap-3 px-4 py-2">
      <span
        className={cn(
          "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium",
          rule.strength === "must"
            ? "bg-primary text-primary-foreground"
            : "border border-dashed border-border text-muted-foreground",
        )}
      >
        {rule.strength === "must" ? "Must" : "Prefer"}
      </span>
      <span className={cn("flex min-w-0 flex-1 flex-col", !on && "opacity-60")}>
        <span className="truncate font-medium">{ruleLabel(rule)}</span>
        <span className="text-xs text-muted-foreground">
          {on ? `Changes ${hits} open event${hits === 1 ? "" : "s"}` : "Paused"}
          {rule.category ? ` · only in ${rule.category}` : ""}
          {rule.source === "learned" ? " · learned from you" : ""}
        </span>
      </span>
      <Button
        variant="ghost"
        size="icon"
        className="size-11"
        aria-label={
          on ? `Pause ${ruleLabel(rule)}` : `Turn on ${ruleLabel(rule)}`
        }
        onClick={onToggle}
      >
        {on ? <PauseIcon aria-hidden /> : <PlayIcon aria-hidden />}
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="size-11"
        aria-label={`Delete ${ruleLabel(rule)}`}
        onClick={onDelete}
      >
        <Trash2Icon aria-hidden />
      </Button>
    </li>
  );
}

function RulesTab({
  profile,
  hits,
  categories,
  save,
  toggle,
}: {
  profile: FitProfile;
  hits: (rule: FitRule) => number;
  categories: string[];
  save: (next: Partial<FitProfile>) => void;
  toggle: (rule: FitRule) => void;
}) {
  const [adding, setAdding] = useState(false);
  const topics = profile.rules.filter((r) => r.kind === "skip_topic");
  const others = profile.rules.filter((r) => r.kind !== "skip_topic");
  const setTopics = (tags: string[]) => {
    const keep = topics.filter((r) => tags.includes(r.text ?? ""));
    const known = new Set(keep.map((r) => r.text));
    const added: FitRule[] = tags
      .filter((t) => !known.has(t))
      .map((text, i) => ({
        id: `rul_${Date.now().toString(36)}${i}`,
        kind: "skip_topic",
        text,
        strength: "must",
        source: "you",
        status: "on",
        createdAt: new Date().toISOString(),
      }));
    save({ rules: [...others, ...keep, ...added] });
  };
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="rules-h" className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 id="rules-h" className="text-lg font-semibold">
              Your rules
            </h2>
            <p className="text-sm text-muted-foreground">
              Must rules flag anything outside them. Prefer rules only change
              the order.
            </p>
          </div>
          <Button
            variant={adding ? "ghost" : "outline"}
            className="h-11 rounded-full px-4"
            onClick={() => setAdding((a) => !a)}
          >
            {adding ? (
              "Close"
            ) : (
              <>
                <PlusIcon aria-hidden />
                New rule
              </>
            )}
          </Button>
        </div>
        {adding ? (
          <div className="rounded-2xl border border-border p-4">
            <AddRule
              categories={categories}
              onAdd={(rule) => {
                save({ rules: [rule, ...profile.rules] });
                setAdding(false);
              }}
            />
          </div>
        ) : null}
        {others.length ? (
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {others.map((r) => (
              <RuleRow
                key={r.id}
                rule={r}
                hits={hits(r)}
                onToggle={() => toggle(r)}
                onDelete={() =>
                  save({ rules: profile.rules.filter((x) => x.id !== r.id) })
                }
              />
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            No rules yet. Add one, or say it in your own words under Tell us.
          </p>
        )}
      </section>

      <section aria-labelledby="topics-h" className="flex flex-col gap-2">
        <h2 id="topics-h" className="text-lg font-semibold">
          Topics to skip
        </h2>
        <TagInput
          label="Skip anything about"
          hint="Press Enter after each topic. Events about these are flagged."
          placeholder="e.g. crypto, gambling"
          value={topics.map((r) => r.text ?? "").filter(Boolean)}
          onChange={setTopics}
          max={20}
        />
      </section>
    </div>
  );
}

function AboutTab({
  profile,
  save,
}: {
  profile: FitProfile;
  save: (next: Partial<FitProfile>) => void;
}) {
  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="facts-h" className="flex flex-col gap-2">
        <div>
          <h2 id="facts-h" className="text-lg font-semibold">
            About you
          </h2>
          <p className="text-sm text-muted-foreground">
            Used only to check what you qualify for. Each field saves on its
            own; leave anything blank.
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="fit-name" className="text-sm font-medium">
            Name
          </label>
          <input
            id="fit-name"
            defaultValue={profile.facts.name ?? ""}
            onBlur={(e) =>
              save({
                facts: {
                  ...profile.facts,
                  name: e.target.value.trim() || undefined,
                },
              })
            }
            className="h-11 rounded-lg border border-input bg-transparent px-3 text-sm focus-ring"
            placeholder="Your name"
          />
        </div>
        <div className="rounded-2xl border border-border px-4">
          <FactsForm
            facts={profile.facts}
            onChange={(facts) => save({ facts })}
          />
        </div>
      </section>
      <section aria-labelledby="bio-h" className="flex flex-col gap-2">
        <h2 id="bio-h" className="text-lg font-semibold">
          In your words
        </h2>
        <Textarea
          aria-labelledby="bio-h"
          defaultValue={profile.about ?? ""}
          onBlur={(e) => save({ about: e.target.value.trim() || undefined })}
          placeholder="What you do, what you're good at, what you want to win."
          className="min-h-28"
        />
      </section>
    </div>
  );
}

function Body({ universe }: { universe: FitUniverse }) {
  const { phase, profile, saveError } = useFitProfile();
  const [tab, setTab] = useState<Tab>("matches");
  const [status, setStatus] = useState<FitStatus>("qualify");

  // Events you hid with Not interested are left out here too, as in Explore.
  const marks = useEventMarks();
  const tiles = useMemo<FitTile[]>(
    () =>
      universe.opportunities
        .filter(
          (o) =>
            marks[o.id] !== "hidden" &&
            (!o.deadline || Date.parse(o.deadline) >= Date.now()),
        )
        .map((o) => ({
          id: o.id,
          href: `/opportunities/${o.id}`,
          type: "open" as const,
          title: o.title,
          value: o.value,
          meta: o.host,
          source: o.sourceUrl,
          fit: evaluate(fromOpportunity(o), profile),
        }))
        .sort((a, b) => compareFit(a.fit, b.fit)),
    [universe, profile, marks],
  );
  const fits = useMemo(() => tiles.map((t) => t.fit), [tiles]);
  const count = (s: FitStatus) =>
    tiles.filter((t) => t.fit.status === s).length;
  const ranked = useMemo(
    () =>
      unlocks(fits)
        .filter((u) => u.count > 0)
        .slice(0, 3),
    [fits],
  );
  const categories = useMemo(
    () =>
      [
        ...new Set(
          universe.trends
            .map((t) => t.category)
            .filter((c): c is string => Boolean(c)),
        ),
      ].sort(),
    [universe],
  );
  const hits = (rule: FitRule) =>
    fits.filter((fit) =>
      fit.checks.some(
        (c) =>
          c.unlock === `rule:${rule.id}` ||
          (c.state === "prefer" && c.label === ruleLabel(rule)),
      ),
    ).length;

  const save = (next: Partial<FitProfile>) =>
    void saveFitProfile({ ...profile, ...next });
  const toggle = (rule: FitRule) =>
    save({
      rules: profile.rules.map((r) =>
        r.id === rule.id
          ? { ...r, status: r.status === "on" ? "paused" : "on" }
          : r,
      ),
    });

  if (phase === "loading")
    return <ListSkeleton rows={3} label="Loading your profile" />;

  const activeRules = profile.rules.filter((r) => r.status === "on").length;
  const goStat = (key: Tab | FitStatus) => {
    if (
      key === "about" ||
      key === "rules" ||
      key === "talk" ||
      key === "matches"
    )
      setTab(key);
    else {
      setTab("matches");
      setStatus(key);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <Header
        profile={profile}
        stats={[
          { key: "qualify", value: count("qualify"), label: "you qualify for" },
          { key: "almost", value: count("almost"), label: "almost there" },
          { key: "rules", value: activeRules, label: "rules on" },
        ]}
        onStat={goStat}
      />
      {saveError ? <ErrorState message={saveError} /> : null}

      <div className="flex flex-col gap-6">
        <SegmentedControl<Tab>
          variant="underline"
          kind="tabs"
          size="lg"
          value={tab}
          onChange={setTab}
          options={[
            { value: "matches", label: "Matches", count: count("qualify") },
            { value: "about", label: "About you" },
            { value: "rules", label: "Rules", count: activeRules },
            { value: "talk", label: "Tell us" },
          ]}
        />

        {tab === "matches" ? (
          <div className="motion-enter flex flex-col gap-6">
            <Unlocks
              ranked={ranked}
              profile={profile}
              onRule={toggle}
              onFact={() => setTab("about")}
            />
            <div className="flex flex-col gap-4">
              <SegmentedControl<FitStatus>
                size="sm"
                value={status}
                onChange={setStatus}
                options={STATUSES.map((s) => ({
                  value: s,
                  label: FIT_STATUS[s].label,
                  count: count(s),
                }))}
              />
              {count(status) > 0 ? (
                <FitGrid tiles={tiles.filter((t) => t.fit.status === status)} />
              ) : (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  Nothing here right now.
                </p>
              )}
            </div>
          </div>
        ) : null}

        {tab === "about" ? (
          <div className="motion-enter">
            <AboutTab profile={profile} save={save} />
          </div>
        ) : null}

        {tab === "rules" ? (
          <div className="motion-enter">
            <RulesTab
              profile={profile}
              hits={hits}
              categories={categories}
              save={save}
              toggle={toggle}
            />
          </div>
        ) : null}

        {tab === "talk" ? (
          <div className="motion-enter flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">
              Say it however you like ("I'm 34, in Leeds, no crypto, prizes over
              £1k"). We turn it into facts and rules you can check.
            </p>
            <TalkBox profile={profile} autoFocus={!hasProfile(profile)} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

export function FitPage() {
  const result = useApi(loadUniverse, [], "We could not load what to check.");
  const total =
    result.phase === "done"
      ? result.data.trends.length + result.data.opportunities.length
      : 0;
  return (
    <div className="@container mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8 @3xl:px-8">
      {result.phase === "loading" ? (
        <ListSkeleton rows={3} label="Loading" />
      ) : null}
      {result.phase === "error" ? (
        <ErrorState message={result.message} onRetry={result.retry} />
      ) : null}
      {result.phase === "done" && total === 0 ? (
        <EmptyState
          title="Nothing to check yet"
          description="When trends and opportunities arrive, how you match shows here."
        />
      ) : null}
      {result.phase === "done" && total > 0 ? (
        <Body universe={result.data} />
      ) : null}
    </div>
  );
}
