"use client";

// Workroom pages inside the shell: Overview (canvas V2Overview: decisions
// first, progress and the agent team beside them) and every other page the
// main agent wrote, plus Activity with Undo. Content comes from the store.
import Link from "next/link";
import { EmptyState, ErrorState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { CriteriaCard, isPlaybookPick } from "@/features/goal-plan/client";
import type { Item, Section } from "../lib/kit.ts";
import { workroomPages } from "../lib/pages.ts";
import { ActivityFeed } from "./ActivityFeed.tsx";
import { RunsPage, TracePage } from "./AgentRunsPages.tsx";
import { Block } from "./Block.tsx";
import { MoneyPage } from "./MoneyPage.tsx";
import { PageBar } from "./PageBar.tsx";
import { useApprovalDecision } from "./PlanPages.tsx";
import { RulesPage } from "./RulesPage.tsx";
import { ReviewPage, TaskPipeline, TeamPage } from "./TeamPages.tsx";
import { useAction } from "./use-action.ts";
import { useWorkroom } from "./WorkroomProvider.tsx";

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="motion-stagger mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-10 @3xl:px-8">
      {children}
    </div>
  );
}

/** An existing Workroom loading: page title, then its main cards. */
function PageSkeleton() {
  return (
    <Frame>
      <div role="status" aria-label="Loading" className="flex flex-col gap-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 gap-4 @3xl:grid-cols-2">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
        <Skeleton className="h-40 rounded-2xl" />
      </div>
    </Frame>
  );
}

/** Shown while the agent writes the Workroom (canvas V2Setup). */
function SettingUp() {
  return (
    <Frame>
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-medium tracking-tight">
          Setting up your Goal
        </h1>
        <p className="text-sm text-muted-foreground">
          Usually under a minute. You can leave this page; we&apos;ll show you
          what&apos;s ready.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>The main agent is writing your Workroom</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3" role="status">
          <ul className="flex flex-col gap-2 text-sm">
            <li>✓ Read your setup answers</li>
            <li className="font-medium">
              ● Reading the opportunity and its rules
            </li>
            <li className="text-muted-foreground">○ Ranking ways to win</li>
            <li className="text-muted-foreground">
              ○ Writing your Tasks, rules and ideas
            </li>
          </ul>
          <Skeleton className="h-2 w-1/3" />
        </CardContent>
      </Card>
    </Frame>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const phase = useWorkroom((s) => s.phase);
  const error = useWorkroom((s) => s.error);
  if (phase === "error")
    return (
      <Frame>
        <ErrorState
          message={error ?? "Something went wrong."}
          onRetry={() => window.location.reload()}
        />
      </Frame>
    );
  // Only a Workroom being written gets the "setting up" story; loading an
  // existing one shows the page's own shape so nothing jumps.
  if (phase === "loading") return <PageSkeleton />;
  if (phase !== "ready") return <SettingUp />;
  return <>{children}</>;
}

export function WorkroomOverview({ goalId }: { goalId: string }) {
  const room = useWorkroom((s) => s.room);
  const goToPage = useAction(goalId);
  const {
    decision: approval,
    openSheet,
    sheet,
    plan,
  } = useApprovalDecision(goalId);
  const onAction = (item: Item) =>
    approval && item.id === approval.id ? openSheet() : goToPage(item);
  const by = (kind: Section["kind"]) =>
    room?.sections.find((s) => s.kind === kind);
  const written = by("decisions");
  // Overview shows only the next thing that needs you; the rest live in Review.
  // Nobody picks a Playbook any more: the plan comes from what winning takes.
  const open = [
    ...(approval ? [approval] : []),
    ...(written?.items.filter(
      (i) => i.status !== "done" && !isPlaybookPick(i),
    ) ?? []),
  ];
  const facts = (by("knowledge")?.items ?? []).map((i) =>
    [i.title, i.value, i.detail].filter(Boolean).join(": "),
  );
  const decisions =
    written && open.length
      ? { ...written, title: "Next for you", items: open.slice(0, 1) }
      : undefined;
  const more = open.length - 1;
  const agents = by("agents");
  const ideas = by("ideas");
  const ideasPage = workroomPages(room).find((p) => p.kind === "ideas");
  return (
    <Gate>
      <Frame>
        <PageBar goalId={goalId} title="Overview" />
        <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-main-aside">
          <div className="flex flex-col gap-4">
            <CriteriaCard goalId={goalId} facts={facts} tasks={plan.tasks} />
            {decisions ? (
              <Block section={decisions} onAction={onAction} />
            ) : null}
            {more > 0 ? (
              <Link
                href={`/goals/${goalId}/review`}
                className="focus-ring self-start text-sm text-primary underline-offset-4 hover:underline"
              >
                {more} more in Review
              </Link>
            ) : null}
            {ideas && ideasPage ? (
              <Link
                href={`/goals/${goalId}/${ideasPage.slug}`}
                className="motion-colors focus-ring flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 text-sm hover:bg-muted"
              >
                <span className="font-medium">Ideas digest</span>
                <span className="text-muted-foreground">
                  {ideas.items.length} ideas to react to
                </span>
                <span className="ml-auto font-medium">Open</span>
              </Link>
            ) : null}
          </div>
          <aside className="flex flex-col gap-4">
            {plan.tasks.length ? (
              <Link
                href={`/goals/${goalId}/flow`}
                className="motion-colors focus-ring flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 text-sm hover:bg-muted"
              >
                <span className="font-medium">To-do list</span>
                <span className="text-muted-foreground tabular-nums">
                  {plan.tasks.filter((t) => t.status === "done").length} of{" "}
                  {plan.tasks.length} done
                </span>
                <span className="ml-auto font-medium">Open</span>
              </Link>
            ) : null}
            {agents ? (
              <Link
                href={`/goals/${goalId}/agents`}
                className="motion-colors focus-ring flex min-h-14 items-center gap-3 rounded-xl border border-border bg-card px-4 text-sm hover:bg-muted"
              >
                <span className="font-medium">Your agent team</span>
                <span className="text-muted-foreground">
                  {agents.items.length +
                    1 +
                    (agents.items.some((i) => /planner/i.test(i.title))
                      ? 0
                      : 1)}{" "}
                  agents
                </span>
                <span className="ml-auto font-medium">Open</span>
              </Link>
            ) : null}
          </aside>
        </div>
        {sheet}
      </Frame>
    </Gate>
  );
}

export function WorkroomPage({
  goalId,
  slug,
}: {
  goalId: string;
  slug: string;
}) {
  const room = useWorkroom((s) => s.room);
  const onAction = useAction(goalId);
  const page = workroomPages(room).find((p) => p.slug === slug);
  const section = room?.sections.find((s) => s.id === page?.sectionId);
  return (
    <Gate>
      <Frame>
        {page ? <PageBar goalId={goalId} title={page.title} /> : null}
        {page?.kind === "activity" ? (
          <ActivityFeed goalId={goalId} />
        ) : page?.kind === "rules" ? (
          <RulesPage />
        ) : page?.kind === "agents" ? (
          <TeamPage goalId={goalId} />
        ) : page?.kind === "review" ? (
          <ReviewPage goalId={goalId} />
        ) : page?.kind === "runs" ? (
          <RunsPage goalId={goalId} />
        ) : page?.kind === "flow" ? (
          <TaskPipeline goalId={goalId} />
        ) : page?.kind === "money" ? (
          <MoneyPage goalId={goalId} />
        ) : section ? (
          <Block section={section} onAction={onAction} />
        ) : (
          <EmptyState
            title="This page isn't in your Workroom"
            description="Ask the main agent to add it, or go back to Overview."
            action={
              <Button
                size="sm"
                nativeButton={false}
                render={<Link href={`/goals/${goalId}`} />}
              >
                Back to Overview
              </Button>
            }
          />
        )}
      </Frame>
    </Gate>
  );
}

/** One agent run, step by step: /goals/[id]/runs/[runId]. */
export function WorkroomTrace({
  goalId,
  runId,
}: {
  goalId: string;
  runId: string;
}) {
  return (
    <Gate>
      <Frame>
        <TracePage goalId={goalId} runId={runId} />
      </Frame>
    </Gate>
  );
}
