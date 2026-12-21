"use client";

// Agents and people (Win): who can do a task for you, agents first. No
// subscription: each task is paid on its own, only after you approve it.
import { BotIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page/PageHeader";
import { useWorkspace } from "@/components/shell/workspace-context";
import { EmptyState, ErrorState, ListSkeleton } from "@/components/states";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CreatorCard } from "@/features/providers/client";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";

const ROLE_LABEL = {
  planner: "Plans your goals",
  copywriter: "Writes posts, briefs and forms",
  local_scout: "Finds local people and places",
  booker: "Books people and slots",
  reviews: "Handles reviews and replies",
  reporter: "Reports results",
  factory: "Makes content at scale",
} as const satisfies Record<Schema<"Agent">["role"], string>;

const STATUS_LABEL = {
  working: "Working",
  idle: "Ready",
  paused: "Paused",
} as const satisfies Record<Schema<"Agent">["status"], string>;

function Agents({ spaceId }: { spaceId: string | null }) {
  const agents = useApi(
    () =>
      spaceId
        ? client.GET("/agents", { params: { query: { spaceId } } })
        : Promise.resolve({ data: { items: [] as Schema<"Agent">[] } }),
    [spaceId],
    "We could not load your agents.",
  );
  if (agents.phase === "loading")
    return <ListSkeleton rows={3} label="Loading agents" />;
  if (agents.phase === "error") {
    return <ErrorState message={agents.message} onRetry={agents.retry} />;
  }
  const items = agents.data.items ?? [];
  if (items.length === 0) return <GoalCrews spaceId={spaceId} />;
  return (
    <ul className="motion-stagger grid grid-cols-1 gap-3 @2xl:grid-cols-3">
      {items.map((agent) => (
        <li
          key={agent.id}
          className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">{agent.name}</span>
            <Badge
              variant={agent.status === "working" ? "default" : "secondary"}
            >
              {STATUS_LABEL[agent.status]}
            </Badge>
          </div>
          <p className="text-ui text-muted-foreground">
            {ROLE_LABEL[agent.role]}
          </p>
        </li>
      ))}
    </ul>
  );
}

/** Each Goal's own agents, from its Workroom. Click one to open its page. */
function GoalCrews({ spaceId }: { spaceId: string | null }) {
  const crews = useApi(
    async () => {
      if (!spaceId) return { data: [] as Crew[] };
      const goals = await client.GET("/goals", {
        params: { query: { spaceId } },
      });
      const list = goals.data?.items ?? [];
      const [rooms, plans] = await Promise.all([
        Promise.all(
          list.map((goal) =>
            client.GET("/goals/{goalId}/workroom", {
              params: { path: { goalId: goal.id } },
            }),
          ),
        ),
        Promise.all(
          list.map((goal) =>
            client.GET("/tasks", {
              params: { query: { spaceId, goalId: goal.id } },
            }),
          ),
        ),
      ]);
      return {
        data: list
          .map((goal, i) => {
            const room = rooms[i]?.data;
            // The crew the Workroom planned; agentSettings only holds agents
            // the owner has edited.
            const names = new Set<string>([
              "Planner",
              ...(
                room?.sections.find((s) => s.kind === "agents")?.items ?? []
              ).map((item) => item.title),
              ...(room?.agentSettings ?? []).map((a) => a.name),
              // Agents that own a Task, e.g. agt_creator → Creator.
              ...(plans[i]?.data?.items ?? []).flatMap((t) =>
                t.assignee.type === "agent"
                  ? [
                      t.assignee.agentId
                        .replace(/^agt_/, "")
                        .replace(/^./, (c) => c.toUpperCase()),
                    ]
                  : [],
              ),
            ]);
            return {
              goal,
              agents: [...names].map((name) => ({
                key: name.trim().toLowerCase(),
                name,
              })),
            };
          })
          .filter((c) => c.agents.length > 0),
      };
    },
    [spaceId],
    "We could not load your agents.",
  );
  if (crews.phase === "loading")
    return <ListSkeleton rows={3} label="Loading agents" />;
  if (crews.phase === "error")
    return <ErrorState message={crews.message} onRetry={crews.retry} />;
  if (crews.data.length === 0)
    return (
      <EmptyState
        icon={<BotIcon className="size-6" />}
        title="No agents yet"
        description="Agents join when you commit to a goal. Each one has its skills ready and is paid per task."
      />
    );
  return (
    <div className="flex flex-col gap-6">
      {crews.data.map(({ goal, agents }) => (
        <section key={goal.id} className="flex flex-col gap-2">
          <h2 className="flex items-baseline justify-between gap-3 text-sm font-medium">
            <span className="truncate">{goal.title}</span>
            <span className="shrink-0 text-xs font-normal text-muted-foreground">
              {agents.length} agents
            </span>
          </h2>
          <ul className="grid grid-cols-1 gap-2 @xl:grid-cols-2 @4xl:grid-cols-3">
            {agents.map((agent) => (
              <li key={agent.key}>
                <Link
                  href={`/goals/${goal.id}/agents?agent=${encodeURIComponent(agent.key)}`}
                  className="motion-lift flex items-center gap-3 rounded-2xl border border-border bg-card p-4 hover:border-primary/40 focus-ring"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <BotIcon className="size-4" aria-hidden />
                  </span>
                  <span className="truncate text-sm font-medium">
                    {agent.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

type Crew = {
  goal: Schema<"Goal">;
  agents: { key: string; name: string }[];
};

function People() {
  const providers = useApi(
    () => client.GET("/providers"),
    [],
    "We could not load people.",
  );
  if (providers.phase === "loading")
    return <ListSkeleton rows={3} label="Loading people" />;
  if (providers.phase === "error") {
    return <ErrorState message={providers.message} onRetry={providers.retry} />;
  }
  const items = providers.data.items ?? [];
  if (items.length === 0) {
    return (
      <EmptyState
        icon={<UsersIcon className="size-6" />}
        title="No people yet"
        description="Verified creators and freelancers show up here when they join."
      />
    );
  }
  return (
    <div className="motion-stagger columns-1 gap-3 @2xl:columns-3">
      {items.map((provider) => (
        <CreatorCard key={provider.id} provider={provider} />
      ))}
    </div>
  );
}

export function HirePage() {
  const { spaceId } = useWorkspace();
  return (
    <div className="motion-stagger mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-12 @3xl:px-8">
      <PageHeader
        title="Agents and people"
        description="No subscription. Each task is paid on its own, only after you approve the result."
      />
      <Tabs defaultValue="agents">
        <TabsList
          variant="line"
          activateOnFocus
          className="w-full justify-start gap-1 border-b border-border"
        >
          <TabsTrigger value="agents">Agents</TabsTrigger>
          <TabsTrigger value="people">People</TabsTrigger>
        </TabsList>
        <TabsContent value="agents" className="mt-4">
          <Agents spaceId={spaceId} />
        </TabsContent>
        <TabsContent value="people" className="mt-4">
          <People />
        </TabsContent>
      </Tabs>
    </div>
  );
}
