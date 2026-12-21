"use client";

// The Workroom's right panel (Recraft-style): fixed Chat and Do tabs for the
// main agent, swapped for the selected item's own panel when you pick
// something on the page. Every change goes through the store and Activity.
import { useAui } from "@assistant-ui/react";
import { ArrowLeftIcon } from "lucide-react";
import { type FormEvent, type ReactNode, useMemo, useState } from "react";
import { useRightTab } from "@/components/shell/panel-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GoalThread } from "@/features/goal-plan/client";
import { client } from "@/lib/api/client";
import { WORKROOM_CHANGES_TOOL } from "../lib/agent-adapter.ts";
import { navPages } from "../lib/pages.ts";
import type { Change } from "../lib/patch.ts";
import { ChangesCard } from "./ChangesCard.tsx";
import { useWorkroom, useWorkroomStore } from "./WorkroomProvider.tsx";

const LABEL = {
  reported: "Reported",
  modelled: "Scout's estimate",
  placeholder: "To confirm",
} as const;
const newId = (prefix: string) =>
  `${prefix}_${crypto.randomUUID().slice(0, 6)}`;

function useApply() {
  const store = useWorkroomStore();
  const [message, setMessage] = useState<string | null>(null);
  const apply = async (changes: Change[]) => {
    if (!store) return false;
    const failed = store.getState().apply(changes, "you");
    setMessage(failed ?? "Done. Undo it in Activity.");
    if (failed) return false;
    const { goalId, goal } = store.getState();
    for (const c of changes.filter(
      (x) => x.sectionId === "rules" && x.op === "add_item" && x.item,
    )) {
      if (!goal) break;
      await client.POST("/goals/{goalId}/steer", {
        params: {
          path: { goalId },
          header: {
            "If-Match": goal.etag,
            "Idempotency-Key": crypto.randomUUID(),
          },
        },
        body: { rule: (c.item?.title ?? "").slice(0, 500) },
      });
    }
    return true;
  };
  return { apply, message };
}

/** Do: quick, structured changes without chat. */
function QuickActions() {
  const room = useWorkroom((s) => s.room);
  const { apply, message } = useApply();
  const [ruleKind, setRuleKind] = useState<"Do" | "Don't">("Don't");
  const [rule, setRule] = useState("");
  const [task, setTask] = useState("");
  const [owner, setOwner] = useState("You");
  const [idea, setIdea] = useState("");
  const [limit, setLimit] = useState("");
  const has = (kind: string) => room?.sections.find((s) => s.kind === kind);
  const tasks = has("tasks");
  const ideas = has("ideas");
  const money = has("money");
  const owners = ["You", ...(has("agents")?.items.map((a) => a.title) ?? [])];

  const submit =
    (fn: () => Promise<boolean>, reset: () => void) => async (e: FormEvent) => {
      e.preventDefault();
      if (await fn()) reset();
    };

  return (
    <div className="flex flex-col gap-5 overflow-y-auto p-3 text-sm">
      <form
        className="flex flex-col gap-2"
        onSubmit={submit(
          () =>
            apply([
              {
                op: "add_item",
                sectionId: "rules",
                item: {
                  id: newId("r"),
                  title: `${ruleKind}: ${rule.trim()}`,
                  source: "You, in chat",
                },
                label: `Add rule ${ruleKind}: ${rule.trim()}`,
              },
            ]),
          () => setRule(""),
        )}
      >
        <label htmlFor="do-rule" className="font-medium">
          Add a rule for your agents
        </label>
        <div className="flex gap-2">
          <NativeSelect
            aria-label="Rule type"
            value={ruleKind}
            onChange={(e) => setRuleKind(e.target.value as "Do" | "Don't")}
          >
            <option>Don&apos;t</option>
            <option>Do</option>
          </NativeSelect>
          <Input
            id="do-rule"
            value={rule}
            onChange={(e) => setRule(e.target.value)}
            placeholder="use crypto angles"
            maxLength={110}
            className="h-11"
          />
        </div>
        <Button
          type="submit"
          variant="outline"
          className="min-h-11 self-start rounded-full px-4"
          disabled={!rule.trim()}
        >
          Add rule
        </Button>
      </form>
      {tasks ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={submit(
            () =>
              apply([
                {
                  op: "add_item",
                  sectionId: tasks.id,
                  item: {
                    id: newId("t"),
                    title: task.trim(),
                    owner,
                    status: owner === "You" ? "waiting" : "todo",
                  },
                  label: `Add Task: ${task.trim()}`,
                },
              ]),
            () => setTask(""),
          )}
        >
          <label htmlFor="do-task" className="font-medium">
            Add a Task
          </label>
          <Input
            id="do-task"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="Record the 2-minute demo"
            maxLength={140}
            className="h-11"
          />
          <NativeSelect
            aria-label="Who does it"
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
          >
            {owners.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </NativeSelect>
          <Button
            type="submit"
            variant="outline"
            className="min-h-11 self-start rounded-full px-4"
            disabled={!task.trim()}
          >
            Add Task
          </Button>
        </form>
      ) : null}
      {ideas ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={submit(
            () =>
              apply([
                {
                  op: "add_item",
                  sectionId: ideas.id,
                  item: { id: newId("i"), title: idea.trim(), owner: "You" },
                  label: `Add idea: ${idea.trim()}`,
                },
              ]),
            () => setIdea(""),
          )}
        >
          <label htmlFor="do-idea" className="font-medium">
            Add your own idea
          </label>
          <Input
            id="do-idea"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="An agent that reads circuit diagrams"
            maxLength={140}
            className="h-11"
          />
          <Button
            type="submit"
            variant="outline"
            className="min-h-11 self-start rounded-full px-4"
            disabled={!idea.trim()}
          >
            Add idea
          </Button>
        </form>
      ) : null}
      {money?.items.find((i) => i.id === "limit") ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={submit(
            () =>
              apply([
                {
                  op: "update_item",
                  sectionId: money.id,
                  itemId: "limit",
                  item: {
                    id: "limit",
                    title: "Spending limit for agent runs",
                    value: `£${Number(limit)}`,
                    status: "planned",
                    label: "reported",
                    detail: "Agents stop and ask when they reach it",
                  },
                  label: `Set the spending limit to £${Number(limit)}`,
                },
              ]),
            () => setLimit(""),
          )}
        >
          <label htmlFor="do-limit" className="font-medium">
            Spending limit for agent runs
          </label>
          <div className="flex items-center gap-2">
            <Input
              id="do-limit"
              type="number"
              inputMode="numeric"
              min={1}
              max={1000}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              placeholder="25"
              className="h-11 max-w-32"
            />
            <span className="text-muted-foreground">GBP</span>
          </div>
          <Button
            type="submit"
            variant="outline"
            className="min-h-11 self-start rounded-full px-4"
            disabled={!(Number(limit) > 0)}
          >
            Set limit
          </Button>
        </form>
      ) : null}
      {message ? (
        <p className="text-muted-foreground" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}

/** The selected item's panel: how it was made, then Change, Reuse, Finish. */
function SelectionPanel({ onAsk }: { onAsk: () => void }) {
  const room = useWorkroom((s) => s.room);
  const selected = useWorkroom((s) => s.selected);
  const select = useWorkroom((s) => s.select);
  const aui = useAui();
  const { apply, message } = useApply();
  const section = room?.sections.find((s) => s.id === selected?.sectionId);
  const index =
    section?.items.findIndex((i) => i.id === selected?.itemId) ?? -1;
  const item = section && index >= 0 ? section.items[index] : undefined;
  const [title, setTitle] = useState(item?.title ?? "");
  if (!section || !item) return null;
  const n = index + 1;
  const ask = () => {
    aui.composer.setText(`About ${section.title} ${n} (${item.title}): `);
    onAsk();
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-3 text-sm">
      <Button
        variant="ghost"
        className="min-h-11 self-start px-2"
        onClick={() => select(null)}
      >
        <ArrowLeftIcon aria-hidden />
        Back to the agent
      </Button>
      <div className="flex flex-col gap-1">
        <span className="text-xs text-muted-foreground">
          {section.title} · {n}
        </span>
        <p className="text-base font-medium">{item.title}</p>
        {item.detail ? (
          <p className="text-muted-foreground">{item.detail}</p>
        ) : null}
        {item.because ? (
          <p>
            <span className="font-medium">Because</span> {item.because}
          </p>
        ) : null}
      </div>
      <section
        aria-label="How it was made"
        className="flex flex-col gap-1 rounded-xl border border-border p-3"
      >
        <p className="label text-muted-foreground">How it was made</p>
        <p>
          By{" "}
          {item.owner && section.kind !== "agents"
            ? item.owner
            : "the main agent"}
          {room?.by ? ` · ${room.by.split("/").pop()}` : ""}
        </p>
        {item.source ? (
          <p className="text-muted-foreground">
            Source:{" "}
            {item.source.startsWith("http") ? "official page" : item.source}
          </p>
        ) : null}
        {item.label ? (
          <Badge variant="outline" className="self-start">
            {LABEL[item.label]}
          </Badge>
        ) : null}
        <p className="text-muted-foreground">
          Follows{" "}
          {room?.sections.find((s) => s.kind === "rules")?.items.length ?? 0}{" "}
          rules in this Workroom
        </p>
      </section>
      <section aria-label="Change" className="flex flex-col gap-2">
        <p className="label text-muted-foreground">Change</p>
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void apply([
              {
                op: "update_item",
                sectionId: section.id,
                itemId: item.id,
                item: { ...item, title: title.trim() },
                label: `Rename ${section.title} ${n} to "${title.trim()}"`,
              },
            ]);
          }}
        >
          <label htmlFor="sel-title" className="sr-only">
            Title
          </label>
          <Input
            id="sel-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={140}
            className="h-11"
          />
          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              variant="outline"
              className="min-h-11 rounded-full px-4"
              disabled={!title.trim() || title.trim() === item.title}
            >
              Save
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 rounded-full px-4"
              onClick={ask}
            >
              Ask the agent about this
            </Button>
          </div>
        </form>
      </section>
      <section aria-label="Reuse" className="flex flex-col gap-2">
        <p className="label text-muted-foreground">Reuse</p>
        <Button
          variant="outline"
          className="min-h-11 self-start rounded-full px-4"
          onClick={() =>
            void apply([
              {
                op: "add_item",
                sectionId: section.id,
                item: {
                  ...item,
                  id: newId("c"),
                  title: `${item.title} (copy)`.slice(0, 140),
                },
                label: `Duplicate ${section.title} ${n}`,
              },
            ])
          }
        >
          Duplicate
        </Button>
      </section>
      <section aria-label="Finish" className="flex flex-col gap-2">
        <p className="label text-muted-foreground">Finish</p>
        <div className="flex flex-wrap gap-2">
          {section.kind === "tasks" &&
          item.owner === "You" &&
          item.status !== "done" ? (
            <Button
              variant="outline"
              className="min-h-11 rounded-full px-4"
              onClick={() =>
                void apply([
                  {
                    op: "update_item",
                    sectionId: section.id,
                    itemId: item.id,
                    item: { ...item, status: "done" },
                    label: `Mark ${section.title} ${n} done`,
                  },
                ])
              }
            >
              Mark done
            </Button>
          ) : null}
          <Button
            variant="destructive"
            className="min-h-11 rounded-full px-4"
            onClick={async () => {
              if (
                await apply([
                  {
                    op: "remove_item",
                    sectionId: section.id,
                    itemId: item.id,
                    label: `Remove ${section.title} ${n}: ${item.title}`,
                  },
                ])
              )
                select(null);
            }}
          >
            Remove
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Every change can be undone in Activity.
        </p>
      </section>
      {message ? (
        <p className="text-muted-foreground" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}

const AGENTS = ["Scout", "Ideator", "Creator", "Checker", "Planner"];
const TOOLS = { [WORKROOM_CHANGES_TOOL]: ChangesCard };

/** The main agent's chat for this Goal: @ an agent or a page to point at it. */
function WorkroomThread() {
  const room = useWorkroom((s) => s.room);
  const title = useWorkroom((s) => s.goal?.title);
  const mentions = useMemo(
    () => [
      ...AGENTS.map((name) => ({
        id: `agent-${name.toLowerCase()}`,
        label: name,
        type: "agent" as const,
      })),
      ...navPages(room).map((page) => ({
        id: `page-${page.slug || "overview"}`,
        label: page.title,
        type: "page" as const,
      })),
    ],
    [room],
  );
  return (
    <GoalThread
      tools={TOOLS}
      mentions={mentions}
      intro={
        title
          ? `I know everything about “${title}”: the plan, your agents and what's waiting for you. Ask, or tell me what to change. Nothing changes until you tap Apply.`
          : undefined
      }
    />
  );
}

export function WorkroomSidePanel({
  controls,
}: {
  /** Collapse and hide buttons from the shell. */
  controls?: ReactNode;
}) {
  const selected = useWorkroom((s) => s.selected);
  const [tab, setTab] = useRightTab();
  return (
    <aside
      aria-label="Main agent"
      className="flex h-full min-h-0 flex-col bg-background"
    >
      {selected ? (
        <div className="flex items-center justify-end border-b border-border p-2">
          {controls}
        </div>
      ) : null}
      {selected ? (
        <SelectionPanel
          key={`${selected.sectionId}-${selected.itemId}`}
          onAsk={() => {
            setTab("chat");
          }}
        />
      ) : null}
      <Tabs
        value={tab}
        onValueChange={(v) => setTab(v === "do" ? "do" : "chat")}
        className={`min-h-0 flex-1 gap-0 ${selected ? "hidden" : "flex"}`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-border p-2">
          <TabsList>
            <TabsTrigger value="chat">Chat</TabsTrigger>
            <TabsTrigger value="do">Do</TabsTrigger>
          </TabsList>
          {controls}
        </div>
        <TabsContent value="chat" className="flex min-h-0 flex-1 flex-col">
          <WorkroomThread />
        </TabsContent>
        <TabsContent value="do" className="min-h-0 flex-1">
          <QuickActions />
        </TabsContent>
      </Tabs>
    </aside>
  );
}
