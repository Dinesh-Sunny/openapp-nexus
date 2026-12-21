"use client";

// Commit setup (Win · after Go for it): ONE screen. The event, the team of
// agents built for it (what each does, its skills and apps), and every setup
// answer pre-filled with the recommended choice, each one tap to change.
// "Create my team" makes the Goal, plans it and writes the Workroom.
import {
  CheckIcon,
  ChevronDownIcon,
  MessageCircleIcon,
  PlugIcon,
  XIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { useWorkspace } from "@/components/shell/workspace-context";
import { EmptyState, ErrorState } from "@/components/states";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  evaluate,
  FitReasons,
  fromOpportunity,
  useFitProfile,
} from "@/features/fit/client";
import { selectSpace } from "@/features/spaces/client";
import { crewPreview, setupKey } from "@/features/workroom/client";
import { useGoalLinks } from "@/hooks/use-goal-links";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import { cn } from "@/lib/utils";
import {
  type Answer,
  type Answers,
  answerText,
  goalInputs,
  startingAnswers,
} from "../lib/build.ts";
import { AskScout } from "./AskScout.tsx";
import { SetupStep } from "./SetupStep.tsx";

type Setup = Schema<"CommitSetup">;
type Opportunity = Schema<"Opportunity">;
const STARTERS = [
  "What do judges look for?",
  "Can I enter with a friend?",
  "Is my time enough?",
];

type SpaceType = Schema<"Space">["type"];
const NEW_SPACE: {
  id: string;
  type: SpaceType;
  label: string;
  hint: string;
}[] = [
  {
    id: "new_creator",
    type: "creator",
    label: "You, as a creator or pro",
    hint: "Uses your Profile · most solo entries",
  },
  {
    id: "new_business",
    type: "business",
    label: "Your business",
    hint: "Goals for a company you run",
  },
  {
    id: "new_other",
    type: "other",
    label: "A team or something else",
    hint: "Invite people later",
  },
];

/** Shown first when no Space is selected: pick one you have, or make one. */
function spaceQuestion(spaces: Schema<"Space">[]): Schema<"SetupQuestion"> {
  const existing = spaces.slice(0, 2).map((sp, i) => ({
    id: `use_${sp.id}`,
    label: `Use ${sp.name}`,
    hint: "A Space you already have",
    recommended: i === 0,
  }));
  return {
    id: "space",
    phase: "fit",
    kind: "single",
    title: "Who is going for this?",
    help: "A Space keeps one person's or one business's Goals, rules and money together. You only choose once.",
    maps: "none",
    options: [
      ...existing,
      ...NEW_SPACE.map((o, i) => ({
        id: o.id,
        label: o.label,
        hint: o.hint,
        recommended: existing.length === 0 && i === 0,
      })),
    ],
  };
}

function money(o?: Opportunity) {
  if (!o?.value) return "";
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: o.value.currency,
    maximumFractionDigits: 0,
    notation: "compact",
  }).format(o.value.amount / 100);
}

function EventCard({ items }: { items: Opportunity[] }) {
  const first = items[0];
  if (!first) return null;
  const closes = first.deadline
    ? new Date(first.deadline).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      })
    : null;
  return (
    <Card size="sm" className="flex-row items-center gap-4 px-4">
      <span
        aria-hidden
        className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted text-lg font-semibold"
      >
        {first.host[0]}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="line-clamp-2 font-medium">
          {items.length === 1 ? first.title : `${items.length} picks`}
        </span>
        <span className="truncate text-sm text-muted-foreground">
          {[first.host, money(first), closes ? `closes ${closes}` : ""]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
    </Card>
  );
}

function TeamPreview({ opportunity }: { opportunity?: Opportunity }) {
  const crew = useMemo(() => crewPreview(opportunity), [opportunity]);
  return (
    <section aria-label="Your team" className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">
          {opportunity?.stream
            ? "Your team for this stream"
            : "Your team for this event"}
        </h2>
        <p className="text-sm text-muted-foreground">
          5 agents, set up for what this event needs. They draft and check;
          nothing is sent, submitted or paid without your yes.
        </p>
      </div>
      <ul className="grid grid-cols-1 gap-2 @2xl:grid-cols-2">
        {crew.map((a) => (
          <li
            key={a.name}
            className="flex flex-col gap-2 rounded-2xl border border-border p-4"
          >
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className="flex size-8 items-center justify-center rounded-full bg-muted text-sm font-semibold"
              >
                {a.name[0]}
              </span>
              <span className="font-medium">{a.name}</span>
            </div>
            <p className="text-sm">{a.job}</p>
            {a.skills.length || a.apps.length ? (
              <div className="flex flex-wrap gap-1.5">
                {a.skills.slice(0, 3).map((k) => (
                  <span
                    key={k}
                    className="rounded-full bg-muted px-2 py-0.5 text-xs"
                  >
                    {k}
                  </span>
                ))}
                {a.apps.map((k) => (
                  <span
                    key={k}
                    className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs text-muted-foreground"
                  >
                    <PlugIcon className="size-3" aria-hidden />
                    {k}
                  </span>
                ))}
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function SetupRows({
  setup,
  answers,
  open,
  onOpen,
  renderStep,
}: {
  setup: Setup;
  answers: Answers;
  open: string | null;
  onOpen: (id: string | null) => void;
  renderStep: (q: Setup["questions"][number]) => React.ReactNode;
}) {
  return (
    <section aria-label="Your setup" className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">Your setup</h2>
        <p className="text-sm text-muted-foreground">
          We picked the recommended answer for each. Change any you like.
        </p>
      </div>
      <ul className="divide-y divide-border rounded-2xl border border-border">
        {setup.questions.map((q) => {
          const isOpen = open === q.id;
          const text =
            q.kind === "connect"
              ? "Optional, connect later"
              : q.kind === "facts"
                ? "From your Profile"
                : answerText(q, answers[q.id]) || "Not answered";
          return (
            <li key={q.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => onOpen(isOpen ? null : q.id)}
                className="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left motion-colors hover:bg-muted/40"
              >
                <CheckIcon
                  className="size-4 shrink-0 text-primary"
                  aria-hidden
                />
                <span className="flex min-w-0 flex-1 flex-col @xl:flex-row @xl:items-center @xl:gap-4">
                  <span className="text-sm text-muted-foreground @xl:w-56 @xl:shrink-0">
                    {q.title}
                  </span>
                  <span className="truncate font-medium">{text}</span>
                </span>
                <span className="text-sm text-muted-foreground">
                  {isOpen ? "Done" : "Change"}
                </span>
                <ChevronDownIcon
                  className={cn(
                    "motion-ui size-4 text-muted-foreground",
                    isOpen && "rotate-180",
                  )}
                  aria-hidden
                />
              </button>
              {isOpen ? (
                <div className="border-t border-border px-4 py-4">
                  {renderStep(q)}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function CommitSetup() {
  const router = useRouter();
  const params = useSearchParams();
  const { spaceId, spaces } = useWorkspace();
  const ids = useMemo(
    () => (params.get("ids") ?? "").split(",").filter(Boolean),
    [params],
  );
  const { phase: fitPhase, profile } = useFitProfile();
  const [items, setItems] = useState<Opportunity[]>([]);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  // Once the person changes an answer, the slower written setup must not
  // replace what they chose.
  const touched = useRef(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [chatOpen, setChatOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Runs once the fit profile is ready and again on Try again (attempt).
  // biome-ignore lint/correctness/useExhaustiveDependencies: profile is read once, attempt re-runs
  useEffect(() => {
    if (ids.length === 0 || fitPhase === "loading") return;
    let live = true;
    setLoadError(null);
    setSetup(null);
    touched.current = false;
    (async () => {
      const loaded = await Promise.all(
        ids.map((opportunityId) =>
          client.GET("/opportunities/{opportunityId}", {
            params: { path: { opportunityId } },
          }),
        ),
      );
      if (!live) return;
      if (loaded.some((r) => !r.data))
        return setLoadError("We could not load what you picked.");
      setItems(loaded.map((r) => r.data as Opportunity));
      const body = {
        opportunityIds: ids,
        facts: profile.facts,
        rules: profile.rules,
      };
      const withSpace = (data: Setup) => {
        const questions = spaceId
          ? data.questions
          : [spaceQuestion(spaces), ...data.questions];
        return { ...data, questions };
      };
      // The written setup takes a few seconds; the offline draft shows at once
      // and is swapped for the written one while the person reads the intro.
      const full = client.POST("/commit-setup", { body }).then(({ data }) => {
        if (!live) return;
        if (data && !touched.current) {
          const next = withSpace(data);
          setSetup(next);
          setAnswers(startingAnswers(next.questions));
        }
      });
      void full;
      const { data } = await client.POST("/commit-setup", {
        body: { ...body, fast: true },
      });
      if (!live) return;
      if (!data) return setLoadError("Scout could not write your setup.");
      setSetup((current) => current ?? withSpace(data));
      setAnswers((current) =>
        Object.keys(current).length
          ? current
          : startingAnswers(withSpace(data).questions),
      );
    })().catch(
      () =>
        live &&
        setLoadError(
          "We could not reach Openapp. Check your connection and try again.",
        ),
    );
    return () => {
      live = false;
    };
  }, [ids, fitPhase, attempt]);

  const exit = () => router.back();
  const existing = useGoalLinks().get(ids[0] ?? "");

  const apply = (s: Schema<"SetupSuggestion">) => {
    if (!setup) return;
    touched.current = true;
    const qi = setup.questions.findIndex((q) => q.id === s.questionId);
    if (qi < 0) return;
    if (s.newOption) {
      const added = s.newOption;
      setSetup({
        ...setup,
        questions: setup.questions.map((q, i) =>
          i === qi ? { ...q, options: [...q.options, added] } : q,
        ),
      });
      setAnswers((a) => ({ ...a, [s.questionId]: { optionIds: [added.id] } }));
    } else if (s.optionId) {
      const optionId = s.optionId;
      setAnswers((a) => ({ ...a, [s.questionId]: { optionIds: [optionId] } }));
    } else if (s.value !== undefined) {
      const value = s.value;
      setAnswers((a) => ({ ...a, [s.questionId]: { value } }));
    }
    setOpen(s.questionId);
  };

  const start = async () => {
    if (!setup || items.length === 0) return;
    setBusy(true);
    setSaveError(null);
    let goalSpaceId = spaceId;
    if (!goalSpaceId) {
      const pickSpace = answers.space?.optionIds?.[0] ?? "";
      if (pickSpace.startsWith("use_")) goalSpaceId = pickSpace.slice(4);
      else {
        const choice =
          NEW_SPACE.find((o) => o.id === pickSpace) ??
          (NEW_SPACE[0] as (typeof NEW_SPACE)[number]);
        const name =
          choice.type === "creator"
            ? (profile.facts.name ?? "You")
            : choice.type === "business"
              ? "My business"
              : "My team";
        const { data: made } = await client.POST("/spaces", {
          params: { header: { "Idempotency-Key": crypto.randomUUID() } },
          body: { name, type: choice.type },
        });
        if (!made) {
          setSaveError("We could not create your Space. Try again.");
          setBusy(false);
          return;
        }
        goalSpaceId = made.id;
      }
      await selectSpace(goalSpaceId);
    }
    const primary = items[0] as Opportunity;
    const inputs = goalInputs(setup.questions, answers);
    // Streams have no deadline: the first stage (Qualify) gets 90 days.
    const deadline =
      primary.deadline ??
      new Date(
        Date.now() + (primary.stream ? 90 : 30) * 86_400_000,
      ).toISOString();
    const body: Schema<"Goal"> = {
      id: "",
      spaceId: goalSpaceId,
      title: setup.goalTitle,
      target: {
        value: primary.value ? primary.value.amount / 100 : 1,
        unit: primary.value?.currency ?? "win",
      },
      dueOn: deadline.slice(0, 10),
      isInFocus: true,
      status: "planned",
      checkInEvery: "weekly",
      maxCheckIns: 12,
      noProgressCheckIns: 3,
      maxCreditsPerCheckIn: 60,
      opportunityId: primary.id,
      inputs: {
        skills: inputs.skills,
        ...(inputs.hoursPerWeek ? { hoursPerWeek: inputs.hoursPerWeek } : {}),
        ...(inputs.budgetPence
          ? { budget: { amount: inputs.budgetPence, currency: "GBP" } }
          : {}),
        setup: inputs.setup,
      },
      createdAt: "",
      updatedAt: "",
      etag: "",
    };
    try {
      const { data: goal, error } = await client.POST("/goals", {
        params: { header: { "Idempotency-Key": crypto.randomUUID() } },
        body,
      });
      const existing = error as Problem | undefined;
      if (existing?.code === "goal_exists" && existing.instance) {
        // Never two of the same Goal: open the one that's already running.
        router.push(existing.instance as Route);
        return;
      }
      if (error || !goal) {
        setSaveError(
          (error as Problem | undefined)?.detail ??
            "We could not start your Workroom.",
        );
        setBusy(false);
        return;
      }
      // Earning stream: Qualify (each requirement) then Earn (first payout).
      if (primary.stream) {
        const texts = [
          ...primary.stream.requirements.map((r) => r.label),
          `First payout from ${primary.stream.platform}`,
        ].slice(0, 8);
        for (const text of texts)
          await client.POST("/goals/{goalId}/criteria", {
            params: {
              path: { goalId: goal.id },
              header: { "Idempotency-Key": crypto.randomUUID() },
            },
            body: { text: text.slice(0, 200) },
          });
      }
      if (primary.trendId) {
        const { data: trend } = await client.GET("/trends/{trendId}", {
          params: { path: { trendId: primary.trendId } },
        });
        const templateId = trend?.suggestedTemplateIds[0];
        if (templateId)
          await client.POST("/goals/{goalId}/plan", {
            params: {
              path: { goalId: goal.id },
              header: { "Idempotency-Key": crypto.randomUUID() },
            },
            body: { templateId },
          });
      }
      try {
        window.sessionStorage.setItem(
          setupKey(goal.id),
          JSON.stringify(body.inputs),
        );
      } catch {
        // Storage blocked: the Workroom is written without the setup answers.
      }
      // Start writing the Workroom now; the Workroom page joins this request.
      void client.POST("/goals/{goalId}/workroom/generate", {
        params: { path: { goalId: goal.id } },
        body: {
          title: goal.title,
          opportunityId: goal.opportunityId,
          dueOn: goal.dueOn,
          inputs: { ...goal.inputs, ...body.inputs },
          facts: profile.facts,
        },
      });
      router.push(`/goals/${goal.id}`);
      router.refresh();
    } catch {
      setSaveError(
        "We could not reach Openapp. Check your connection and try again.",
      );
      setBusy(false);
    }
  };

  const chat = setup ? (
    <AskScout
      context={{
        opportunityIds: ids,
        questions: setup.questions,
        answers,
        facts: profile.facts,
      }}
      starters={STARTERS}
      onApply={apply}
    />
  ) : null;

  let body: React.ReactNode;
  if (ids.length === 0)
    body = (
      <EmptyState
        title="Nothing picked yet"
        action={
          <Button
            size="sm"
            nativeButton={false}
            render={<Link href="/trends" />}
          >
            See trends
          </Button>
        }
      />
    );
  else if (loadError)
    body = (
      <ErrorState
        message={loadError}
        onRetry={() => setAttempt((n) => n + 1)}
      />
    );
  else if (!setup)
    body = (
      <div
        className="flex flex-col gap-4"
        role="status"
        aria-label="Scout is writing your setup"
      >
        <p className="text-sm text-muted-foreground">
          Scout is writing your setup for this opportunity…
        </p>
        <Skeleton className="h-10 w-3/4" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    );
  else {
    const first = items[0];
    body = (
      <div className="motion-fade flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-semibold tracking-tight text-balance">
            {first?.stream ? "Start this stream" : "Go for it"}
          </h1>
          <EventCard items={items} />
          {existing ? (
            <Alert>
              <AlertTitle>You already have a Goal for this</AlertTitle>
              <AlertDescription>
                {existing.title}.{" "}
                <Link href={`/goals/${existing.id}/flow`} className="underline">
                  Open it
                </Link>{" "}
                instead of starting a second one.
              </AlertDescription>
            </Alert>
          ) : null}
          {first ? (
            <FitReasons fit={evaluate(fromOpportunity(first), profile)} />
          ) : null}
        </div>
        <TeamPreview opportunity={first} />
        <SetupRows
          setup={setup}
          answers={answers}
          open={open}
          onOpen={setOpen}
          renderStep={(q) => (
            <SetupStep
              compact
              question={q}
              answer={answers[q.id]}
              reasons={null}
              onAnswer={(answer: Answer) => {
                touched.current = true;
                setAnswers((a) => ({ ...a, [q.id]: answer }));
              }}
            />
          )}
        />
      </div>
    );
  }

  return (
    <div className="@container fixed inset-0 z-40 flex flex-col bg-background">
      <header className="flex items-center gap-3 px-4 py-3 @xl:px-6 @xl:py-4">
        <span className="font-semibold">Openapp</span>
        <span className="hidden text-sm whitespace-nowrap text-muted-foreground @xl:inline">
          Set up your team
        </span>
        <div className="ml-auto flex gap-2">
          {setup ? (
            <>
              <Button
                variant="outline"
                className="h-11 px-4 @5xl:hidden"
                onClick={() => setSheetOpen(true)}
              >
                <MessageCircleIcon aria-hidden />
                Ask Scout
              </Button>
              <Button
                variant="outline"
                className="hidden h-11 px-4 @5xl:inline-flex"
                onClick={() => setChatOpen((o) => !o)}
                aria-pressed={chatOpen}
              >
                <MessageCircleIcon aria-hidden />
                {chatOpen ? "Hide Scout" : "Ask Scout"}
              </Button>
            </>
          ) : null}
          <Button variant="outline" className="h-11 px-4" onClick={exit}>
            <XIcon aria-hidden />
            Exit
          </Button>
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <main className="flex min-h-0 flex-1 justify-center overflow-y-auto px-4 pt-6 pb-32 @xl:px-6 @xl:py-10 @xl:pb-32">
          <div className="flex w-full max-w-2xl flex-col gap-6">
            {body}
            {saveError ? (
              <Alert variant="destructive">
                <AlertTitle>Not started</AlertTitle>
                <AlertDescription>{saveError}</AlertDescription>
              </Alert>
            ) : null}
          </div>
        </main>
        {setup && chatOpen ? (
          <aside className="hidden w-96 shrink-0 flex-col border-l border-border bg-card @5xl:flex">
            <div className="border-b border-border px-5 py-4">
              <p className="font-medium">Ask Scout</p>
              <p className="text-xs text-muted-foreground">
                Knows this opportunity and your Profile
              </p>
            </div>
            {chat}
          </aside>
        ) : null}
      </div>
      {setup ? (
        <footer className="flex items-center gap-4 border-t border-border px-6 py-4">
          <span className="text-sm text-muted-foreground">
            {items[0]?.stream && items[0].stream.automation.mode !== "allowed"
              ? "Agents prepare, you publish. Planning uses a few credits."
              : "Planning uses a few credits. Nothing is sent or paid without your yes."}
          </span>
          <Button
            className="ml-auto h-12 px-6 text-base"
            onClick={() => start()}
            disabled={busy}
          >
            {busy ? "Creating your team…" : "Create my team"}
          </Button>
        </footer>
      ) : null}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent side="bottom" className="h-4/5">
          <SheetHeader>
            <SheetTitle>Ask Scout</SheetTitle>
          </SheetHeader>
          {chat}
        </SheetContent>
      </Sheet>
    </div>
  );
}
