"use client";

// Hero right side: our own "screen reveal" (inspired by affectUI's Screen
// Reveal). An Openapp window slides in over our moving silk gradient and bleeds off the
// edge; the tabs on the left walk through how Openapp works - find a win,
// plan it, agents do the work, you approve, you see the result. It plays on
// its own, pauses on hover, and every tab can be clicked.
import {
  BadgeCheckIcon,
  BotIcon,
  CheckIcon,
  CompassIcon,
  HandIcon,
  type LucideIcon,
  TargetIcon,
  TrophyIcon,
} from "lucide-react";
import { useEffect, useState } from "react";

const STEP_MS = 3800;

type Tab = { id: string; label: string; Icon: LucideIcon };

const TABS: readonly Tab[] = [
  { id: "find", label: "Find a win", Icon: CompassIcon },
  { id: "plan", label: "Plan it", Icon: TargetIcon },
  { id: "work", label: "Agents work", Icon: BotIcon },
  { id: "approve", label: "You approve", Icon: HandIcon },
  { id: "result", label: "See results", Icon: TrophyIcon },
];

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const on = () => setReduced(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return reduced;
}

/** A little agent: the same robot head the confetti throws. */
function AgentFace({ tone }: { tone: "door" | "hot" | "pink" | "ink" }) {
  const fill = {
    door: "fill-door",
    hot: "fill-highlight",
    pink: "fill-accent",
    ink: "fill-ink",
  }[tone];
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-6 shrink-0">
      <path
        d="M12 3v3"
        className="stroke-ink"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="12" cy="2.5" r="1.6" className="fill-ink" />
      <rect x="4" y="7" width="16" height="13" rx="4" className={fill} />
      <circle cx="9" cy="13" r="1.8" className="fill-paper" />
      <circle cx="15" cy="13" r="1.8" className="fill-paper" />
    </svg>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-ink">
      {children}
    </span>
  );
}

function FindScreen() {
  const rows = [
    {
      title: "AI Agents Hackathon",
      kind: "Prize",
      fit: 92,
      when: "Closes in 6 days",
    },
    {
      title: "Creator revenue on X",
      kind: "Earning stream",
      fit: 84,
      when: "Ongoing",
    },
    {
      title: "Small business grant",
      kind: "Grant",
      fit: 78,
      when: "Closes in 3 weeks",
    },
  ];
  return (
    <>
      <h3 className="reveal-in text-lg font-bold tracking-tight">
        Picked for you
      </h3>
      <ul className="flex flex-col gap-2.5">
        {rows.map((r) => (
          <li
            key={r.title}
            className="reveal-in flex items-center gap-3 rounded-xl border border-border bg-card p-3"
          >
            <span className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-accent leading-none text-ink">
              <span className="text-sm font-bold">{r.fit}%</span>
              <span className="text-xs">fit</span>
            </span>
            <span className="flex flex-1 flex-col gap-1">
              <span className="font-semibold">{r.title}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <Chip>{r.kind}</Chip>
                {r.when}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function PlanScreen() {
  const tasks = [
    { t: "Read every rule and judging note", tone: "door", who: "Scout" },
    { t: "Pick the angle judges reward", tone: "hot", who: "Ideator" },
    { t: "Build the demo and the pitch", tone: "pink", who: "Creator" },
    { t: "Check it against the rules", tone: "ink", who: "Checker" },
  ] as const;
  return (
    <>
      <h3 className="reveal-in text-lg font-bold tracking-tight">
        What winning takes
      </h3>
      <ul className="flex flex-col gap-2">
        {tasks.map((x) => (
          <li
            key={x.t}
            className="reveal-in flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5"
          >
            <AgentFace tone={x.tone} />
            <span className="flex flex-1 flex-col">
              <span className="text-xs font-semibold text-muted-foreground">
                {x.who}
              </span>
              <span className="text-sm font-medium">{x.t}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function WorkScreen() {
  const feed = [
    {
      who: "Scout",
      tone: "door",
      text: "Read 14 rules and the judging notes",
      done: true,
    },
    {
      who: "Planner",
      tone: "hot",
      text: "Made 9 tasks, each tied to a goal",
      done: true,
    },
    { who: "Creator", tone: "pink", text: "Drafting the pitch", done: false },
  ] as const;
  return (
    <>
      <h3 className="reveal-in text-lg font-bold tracking-tight">
        Your team is on it
      </h3>
      <ul className="flex flex-col gap-2.5">
        {feed.map((f) => (
          <li
            key={f.who}
            className="reveal-in flex items-center gap-3 rounded-xl border border-border bg-card p-3"
          >
            <AgentFace tone={f.tone} />
            {f.done ? (
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-door text-paper">
                <CheckIcon className="size-3" aria-hidden />
              </span>
            ) : (
              <span
                className="reveal-typing flex w-5 shrink-0 gap-0.5"
                role="img"
                aria-label="working"
              >
                <span />
                <span />
                <span />
              </span>
            )}
            <span className="flex flex-1 flex-col">
              <span className="text-xs font-semibold text-muted-foreground">
                {f.who}
              </span>
              <span className="text-sm font-medium">{f.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function ApproveScreen() {
  return (
    <>
      <h3 className="reveal-in text-lg font-bold tracking-tight">
        Ready when you are
      </h3>
      <div className="reveal-in flex flex-col gap-4 rounded-2xl border border-border bg-card p-4">
        <span className="flex items-center gap-3">
          <AgentFace tone="ink" />
          <span className="flex flex-col">
            <span className="text-xs font-semibold text-muted-foreground">
              Checker passed every rule
            </span>
            <span className="font-semibold">Submit your entry?</span>
          </span>
        </span>
        <span className="flex items-center gap-2 text-xs text-muted-foreground">
          <Chip>12 credits</Chip>
          Agents prepare, you publish.
        </span>
        <span className="flex max-w-64 flex-col gap-2">
          <span className="reveal-yes rounded-full bg-ink py-2 text-center text-sm font-semibold text-paper">
            Yes, submit
          </span>
          <span className="rounded-full border border-border py-2 text-center text-sm font-semibold">
            Not yet
          </span>
        </span>
      </div>
    </>
  );
}

function ResultScreen() {
  return (
    <>
      <h3 className="reveal-in text-lg font-bold tracking-tight">
        Done, and logged
      </h3>
      <div className="reveal-in flex items-center gap-4 rounded-2xl border border-border bg-card p-4">
        <span className="flex size-12 items-center justify-center rounded-full bg-door text-paper">
          <BadgeCheckIcon className="size-6" aria-hidden />
        </span>
        <span className="flex flex-col">
          <span className="font-semibold">Entry submitted</span>
          <span className="text-xs text-muted-foreground">
            Judging starts in 5 days
          </span>
        </span>
      </div>
      <ul className="flex flex-col gap-2">
        {["Share what you built on X", "Find the next win"].map((t) => (
          <li
            key={t}
            className="reveal-in flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5 text-sm font-medium"
          >
            <Chip>Next</Chip>
            {t}
          </li>
        ))}
      </ul>
    </>
  );
}

const SCREENS: Record<string, () => React.ReactElement> = {
  find: FindScreen,
  plan: PlanScreen,
  work: WorkScreen,
  approve: ApproveScreen,
  result: ResultScreen,
};

export function ScreenReveal({ onStep }: { onStep?: () => void }) {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: restart the timer on every tab change
  useEffect(() => {
    if (reduced || paused) return;
    const t = setTimeout(() => {
      setActive((a) => (a + 1) % TABS.length);
      onStep?.();
    }, STEP_MS);
    return () => clearTimeout(t);
  }, [active, reduced, paused]);

  const tab = TABS[active] ?? TABS[0];
  const Screen = SCREENS[tab?.id ?? "find"] ?? FindScreen;

  return (
    <div
      className="brand reveal-stage relative size-full overflow-hidden text-foreground"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      <div className="reveal-window absolute flex overflow-hidden rounded-2xl border border-border bg-background">
        <div className="flex w-12 shrink-0 flex-col items-center gap-3 border-r border-border bg-card py-4">
          {/* biome-ignore lint/performance/noImgElement: brand SVG */}
          <img src="/brand/openapp-mark.svg" alt="" className="h-3 w-auto" />
          <span className="h-px w-6 bg-border" />
          <div
            role="tablist"
            aria-label="How Openapp works"
            className="flex flex-col items-center gap-3"
          >
            {TABS.map((t, i) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={t.label}
                title={t.label}
                onClick={() => {
                  if (i !== active) onStep?.();
                  setActive(i);
                }}
                className={`reveal-rail focus-ring flex size-8 items-center justify-center rounded-lg ${
                  i === active ? "bg-accent text-ink" : "text-muted-foreground"
                }`}
              >
                <t.Icon className="size-4" aria-hidden />
              </button>
            ))}
          </div>
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-col gap-2.5 border-b border-border px-5 pt-3 pb-3">
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span>Goals</span>
              <span>/</span>
              <span className="font-semibold text-foreground">
                AI Agents Hackathon
              </span>
            </span>
            <span className="flex items-center gap-3">
              <span aria-hidden className="flex w-48 shrink-0 gap-1">
                {TABS.map((t, i) => (
                  <span
                    key={t.id}
                    className="reveal-seg relative h-1 flex-1 overflow-hidden rounded-full"
                  >
                    {i < active ? (
                      <span className="reveal-seg-fill is-done" />
                    ) : null}
                    {i === active ? (
                      <span
                        key={`p-${active}-${paused}`}
                        className={`reveal-seg-fill ${reduced ? "is-done" : "is-running"} ${paused ? "is-paused" : ""}`}
                      />
                    ) : null}
                  </span>
                ))}
              </span>
              <span className="text-xs font-semibold text-foreground">
                {tab?.label}
              </span>
            </span>
          </div>
          <div
            key={tab?.id}
            role="tabpanel"
            aria-label={tab?.label}
            className="reveal-screen flex flex-col gap-3 p-5"
          >
            <Screen />
          </div>
        </div>
      </div>
    </div>
  );
}
