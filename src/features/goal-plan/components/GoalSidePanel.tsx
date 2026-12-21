"use client";

// Shell side panel on goal pages: live planner activity above the Workroom's
// main agent thread, which answers and proposes changes the owner applies.
import {
  ActionBarPrimitive,
  AuiIf,
  MessagePrimitive,
  ThreadPrimitive,
  type ToolCallMessagePartComponent,
  useAuiState,
} from "@assistant-ui/react";
import {
  ArrowDownIcon,
  ArrowUpRightIcon,
  CheckIcon,
  CopyIcon,
  RotateCcwIcon,
  SparklesIcon,
} from "lucide-react";
import { createContext, useContext } from "react";
import { MarkdownText } from "@/components/assistant-ui/elements/markdown-text";
import {
  type ComposerMention,
  SharedComposer,
} from "@/components/composer/SharedComposer";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { ThinkingLoader } from "@/components/ui/thinking-loader";
import { cn } from "@/lib/utils";
import {
  GOAL_STEER_TOOL,
  type GoalSteerToolArgs,
  type GoalSteerToolResult,
} from "../thread-adapter.ts";
import { PlannerActivity } from "./PlannerActivity.tsx";

const SteerToolCard: ToolCallMessagePartComponent<
  GoalSteerToolArgs,
  GoalSteerToolResult
> = ({ args, result, status }) => {
  const running = status.type === "running" || !result;
  const failed = result?.status === "error";
  return (
    <div className="my-1.5 rounded-xl border border-border bg-card p-3 text-sm">
      <div className="flex items-center gap-2">
        <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-xs text-muted-foreground">
          {GOAL_STEER_TOOL}
        </span>
        <span className="text-xs text-muted-foreground">
          {running ? "Saving rule…" : failed ? "Not saved" : "Rule saved"}
        </span>
        {!running && !failed ? (
          <CheckIcon className="size-3.5 text-muted-foreground" aria-hidden />
        ) : null}
      </div>
      {args?.rule ? <p className="mt-2">“{args.rule}”</p> : null}
      {result ? (
        <p className="mt-1 text-xs text-muted-foreground">{result.message}</p>
      ) : null}
    </div>
  );
};

type ToolCards = Record<string, ToolCallMessagePartComponent<never, never>>;
const ToolsContext = createContext<ToolCards>({});
const AgentContext = createContext<string>("Main agent");

/** What the agent is doing while it works (affectUI Thinking Loader). */
const PHASES = ["Reading your Goal", "Checking the plan", "Writing"];

function AgentMark({ size = "sm" }: { size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary",
        size === "md" ? "size-9" : "size-6",
      )}
    >
      <SparklesIcon className={size === "md" ? "size-4" : "size-3.5"} />
    </span>
  );
}

/** Quiet until hovered, like affectUI's Message Actions: copy turns into a check, retry spins. */
function AnswerActions() {
  return (
    <ActionBarPrimitive.Root
      hideWhenRunning
      autohide="not-last"
      autohideFloat="single-branch"
      className="motion-ui -ms-1 flex gap-0.5 text-muted-foreground opacity-60 group-hover/answer:opacity-100 group-focus-within/answer:opacity-100"
    >
      <ActionBarPrimitive.Copy
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-lg"
            aria-label="Copy answer"
          />
        }
      >
        <AuiIf condition={(st) => st.message.isCopied}>
          <CheckIcon className="motion-ui" aria-hidden />
        </AuiIf>
        <AuiIf condition={(st) => !st.message.isCopied}>
          <CopyIcon aria-hidden />
        </AuiIf>
      </ActionBarPrimitive.Copy>
      <ActionBarPrimitive.Reload
        render={
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-lg"
            aria-label="Ask again"
          />
        }
      >
        <RotateCcwIcon aria-hidden />
      </ActionBarPrimitive.Reload>
    </ActionBarPrimitive.Root>
  );
}

function GoalMessage() {
  const role = useAuiState((st) => st.message.role);
  const running = useAuiState(
    (st) =>
      st.message.role === "assistant" && st.message.status?.type === "running",
  );
  const empty = useAuiState((st) =>
    st.message.parts.every((p) => p.type === "text" && !p.text.trim()),
  );
  const extra = useContext(ToolsContext);
  const agent = useContext(AgentContext);
  if (role === "user") {
    return (
      <MessagePrimitive.Root className="ms-auto max-w-72 rounded-2xl rounded-br-md bg-primary px-3.5 py-2 text-sm leading-relaxed text-primary-foreground">
        <MessagePrimitive.Parts />
      </MessagePrimitive.Root>
    );
  }
  return (
    <MessagePrimitive.Root className="group/answer flex flex-col gap-1.5">
      <div className="flex items-center gap-2">
        <AgentMark />
        <span className="text-xs font-medium">{agent}</span>
      </div>
      {running && empty ? (
        <ThinkingLoader phases={PHASES} size="sm" variant="plain" />
      ) : (
        <div className="text-sm leading-relaxed">
          <MessagePrimitive.Parts
            components={{
              Text: MarkdownText,
              tools: {
                by_name: { [GOAL_STEER_TOOL]: SteerToolCard, ...extra },
              },
            }}
          />
        </div>
      )}
      <AnswerActions />
    </MessagePrimitive.Root>
  );
}

const DEFAULT_STARTERS = [
  "What should I do first?",
  "What's blocking me right now?",
  "Summarise where this Goal stands",
  "Add a rule: never use crypto angles",
];

const DEFAULT_FOLLOW_UPS = [
  "What's next?",
  "Why that order?",
  "Make it shorter",
];

/** The goal thread; other features add their own tool cards and copy. */
export function GoalThread({
  tools = {},
  title = "Main agent",
  placeholder = "Ask, or tell the agent what to change",
  intro = "Ask anything about this Goal, or tell me what to add, change or remove. Nothing changes until you tap Apply.",
  starters = DEFAULT_STARTERS,
  followUps = DEFAULT_FOLLOW_UPS,
  mentions,
}: {
  // biome-ignore lint/suspicious/noExplicitAny: each card declares its own args and result
  tools?: Record<string, ToolCallMessagePartComponent<any, any>>;
  title?: string;
  intro?: string;
  placeholder?: string;
  /** Tap-to-send questions before the first message. */
  starters?: readonly string[];
  /** Short follow-ups under the latest answer. */
  followUps?: readonly string[];
  /** @-mentions: agents and pages of this Goal. */
  mentions?: readonly ComposerMention[];
}) {
  const isEmpty = useAuiState((st) => st.thread.messages.length === 0);
  const isRunning = useAuiState((st) => st.thread.isRunning);
  return (
    <ToolsContext.Provider value={tools as ToolCards}>
      <AgentContext.Provider value={title}>
        <ThreadPrimitive.Root className="relative flex min-h-0 flex-1 flex-col">
          <ThreadPrimitive.Viewport className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-4 pb-2">
            {isEmpty ? (
              <div className="motion-stagger flex flex-col gap-4 pt-2">
                <div className="flex items-start gap-3">
                  <AgentMark size="md" />
                  <div className="flex flex-col gap-1">
                    <p className="text-sm font-medium">{title}</p>
                    <p className="text-sm text-muted-foreground">{intro}</p>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <p className="text-xs text-muted-foreground">Try asking</p>
                  {starters.map((prompt) => (
                    <ThreadPrimitive.Suggestion
                      key={prompt}
                      prompt={prompt}
                      send
                      className="motion-colors focus-ring flex min-h-11 items-center justify-between gap-2 rounded-xl border border-border px-3 text-left text-sm hover:bg-muted"
                    >
                      <span>{prompt}</span>
                      <ArrowUpRightIcon
                        className="size-3.5 shrink-0 text-muted-foreground"
                        aria-hidden
                      />
                    </ThreadPrimitive.Suggestion>
                  ))}
                </div>
              </div>
            ) : null}
            <ThreadPrimitive.Messages>
              {() => <GoalMessage />}
            </ThreadPrimitive.Messages>
            {!isEmpty && !isRunning && followUps.length ? (
              <div className="flex flex-wrap gap-1.5">
                {followUps.map((prompt) => (
                  <ThreadPrimitive.Suggestion
                    key={prompt}
                    prompt={prompt}
                    send
                    className="motion-colors focus-ring rounded-full border border-border px-3 py-1 text-xs hover:bg-muted"
                  >
                    {prompt}
                  </ThreadPrimitive.Suggestion>
                ))}
              </div>
            ) : null}
          </ThreadPrimitive.Viewport>
          <ThreadPrimitive.ScrollToBottom
            render={
              <Button
                variant="outline"
                size="icon-sm"
                className="absolute bottom-28 left-1/2 -translate-x-1/2 rounded-full bg-background disabled:invisible"
                aria-label="Jump to latest"
              />
            }
          >
            <ArrowDownIcon aria-hidden />
          </ThreadPrimitive.ScrollToBottom>
          <ThreadPrimitive.ViewportFooter className="flex flex-col gap-1.5 border-t border-border p-3">
            <SharedComposer
              variant="studio"
              placeholder={placeholder}
              mentions={mentions ?? []}
              capabilities={{
                attachments: false,
                slashCommands: false,
                mentions: Boolean(mentions?.length),
                draftRestore: false,
                quote: false,
                editMessages: false,
              }}
            />
            <p className="flex items-center gap-1.5 px-1 text-xs text-muted-foreground">
              <Kbd keys="enter" /> send
              <span aria-hidden>·</span>
              <Kbd keys={["shift", "enter"]} /> new line
              {mentions?.length ? (
                <>
                  <span aria-hidden>·</span>
                  <Kbd keys="@" /> mention
                </>
              ) : null}
            </p>
          </ThreadPrimitive.ViewportFooter>
        </ThreadPrimitive.Root>
      </AgentContext.Provider>
    </ToolsContext.Provider>
  );
}

export function GoalSidePanel({ goalId }: { goalId: string }) {
  return (
    <aside
      aria-label="Goal assistant"
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <PlannerActivity goalId={goalId} compact />
      </div>
      <GoalThread />
    </aside>
  );
}
