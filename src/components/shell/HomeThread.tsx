"use client";

import {
  ActionBarPrimitive,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useAui,
  useAuiState,
} from "@assistant-ui/react";
import { FolderIcon, PencilIcon, StoreIcon } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ThreadFollowupSuggestions } from "@/components/assistant-ui/elements/follow-up-suggestions.aui";
import { MarkdownText } from "@/components/assistant-ui/elements/markdown-text";
import {
  QuoteBlock,
  SelectionToolbar,
} from "@/components/assistant-ui/elements/quote.aui";
import {
  type ComposerMention,
  SharedComposer,
} from "@/components/composer/SharedComposer";
import { EmptyState } from "@/components/states";
import { Button } from "@/components/ui/button";
import { AnswerCard, ASSISTANT_TOOL } from "@/features/assistant/client";
import { GoalsList } from "@/features/goal-plan/client";
import {
  ASK_SPACE_TOOL,
  CREATE_SPACE_TOOL,
  IDEA_QUESTION_TOOL,
  IDEA_TOOL,
  IdeaProfileCard,
  IdeaQuestionCard,
  NewSpaceCard,
  QuestionCard,
  RESOLVE_TOOL,
  ResolverCard,
  SpaceUsedCard,
  USE_SPACE_TOOL,
} from "@/features/onboarding/client";
import { ProfileCard, READ_LINK_TOOL } from "@/features/profile/client";
import { TrendingWins } from "@/features/trends/client";
import { client } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { SPACE_CHANGED_EVENT } from "@/lib/workspace-events";
// Studio home (Win mode): intent chips, headline and the composer, then
// Continue (active goals) and Trending wins, or the business entry when the
// owner picks "Grow my business". Once a thread starts it becomes the chat
// column. Wired to the assistant-ui LocalRuntime so a pasted link runs the
// profile read in-thread.
import { useAddSpaceHref } from "./add-space";
import { MODES } from "./modes";
import { useWorkspace } from "./workspace-context";

/** Tool cards for the main agent's thread, shared with MainAgentPanel. */
export const HOME_TOOLS = {
  [ASSISTANT_TOOL]: AnswerCard,
  [READ_LINK_TOOL]: ProfileCard,
  [RESOLVE_TOOL]: ResolverCard,
  [CREATE_SPACE_TOOL]: NewSpaceCard,
  [USE_SPACE_TOOL]: SpaceUsedCard,
  [ASK_SPACE_TOOL]: QuestionCard,
  [IDEA_TOOL]: IdeaProfileCard,
  [IDEA_QUESTION_TOOL]: IdeaQuestionCard,
};

const MESSAGE_COMPONENTS = {
  Text: MarkdownText,
  tools: { by_name: HOME_TOOLS },
};

type Intent = "business" | "win";

const INTENTS = {
  business: {
    label: "Grow my business",
    placeholder:
      "Paste your website, Instagram or Google listing, or ask a question",
    suggestions: [
      "Get more Google reviews for my cafe",
      "Fill my weekday afternoons",
      "Find my first 100 customers",
    ],
  },
  win: {
    label: "Win prizes and credits",
    placeholder:
      "Ask anything, or say what you want to win. / for shortcuts, @ for a Goal",
    suggestions: [
      "Which events can I win this month?",
      "Show earning streams I could start",
      "How are my goals going?",
    ],
  },
} as const satisfies Record<
  Intent,
  { label: string; placeholder: string; suggestions: readonly string[] }
>;

function IntentChips({
  intent,
  onChange,
}: {
  intent: Intent;
  onChange: (intent: Intent) => void;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {(Object.keys(INTENTS) as Intent[]).map((key) => (
        <Button
          key={key}
          type="button"
          size="sm"
          variant={intent === key ? "default" : "outline"}
          aria-pressed={intent === key}
          className="rounded-full"
          onClick={() => onChange(key)}
        >
          {INTENTS[key].label}
        </Button>
      ))}
      <Button
        size="sm"
        variant="outline"
        className="rounded-full"
        nativeButton={false}
        render={<Link href={MODES.get_hired.home} />}
      >
        Get hired
      </Button>
    </div>
  );
}

function EditComposer() {
  return (
    <MessagePrimitive.Root className="motion-enter ms-auto flex w-full max-w-xl flex-col">
      <ComposerPrimitive.Root className="flex w-full flex-col gap-2 rounded-2xl border border-border bg-card p-2">
        <ComposerPrimitive.Input
          className="max-h-48 min-h-16 w-full resize-none bg-transparent px-2 py-1.5 text-base leading-6 outline-none"
          rows={2}
          autoFocus
          enterKeyHint="send"
          aria-label="Edit message"
        />
        <div className="flex items-center justify-end gap-1.5">
          <ComposerPrimitive.Cancel
            render={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11 rounded-full px-4"
              />
            }
          >
            Cancel
          </ComposerPrimitive.Cancel>
          <ComposerPrimitive.Send
            render={
              <Button
                type="button"
                size="sm"
                className="min-h-11 rounded-full px-4"
              />
            }
          >
            Send
          </ComposerPrimitive.Send>
        </div>
      </ComposerPrimitive.Root>
    </MessagePrimitive.Root>
  );
}

function HomeMessage() {
  const role = useAuiState((s) => s.message.role);
  const isEditing = useAuiState((s) => s.message.composer.isEditing);
  const isRunning = useAuiState((s) => s.thread.isRunning);
  if (isEditing) return <EditComposer />;
  if (role === "user") {
    return (
      <MessagePrimitive.Root className="motion-enter ms-auto flex max-w-xl flex-col items-end gap-1">
        <MessagePrimitive.Quote>
          {(quote) => <QuoteBlock {...quote} />}
        </MessagePrimitive.Quote>
        <div className="rounded-2xl bg-secondary px-4 py-2 text-sm text-secondary-foreground">
          <MessagePrimitive.Parts />
        </div>
        {!isRunning ? (
          <ActionBarPrimitive.Root className="flex items-center">
            <ActionBarPrimitive.Edit
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-11 rounded-full text-muted-foreground"
                  aria-label="Edit message"
                />
              }
            >
              <PencilIcon aria-hidden />
            </ActionBarPrimitive.Edit>
          </ActionBarPrimitive.Root>
        ) : null}
      </MessagePrimitive.Root>
    );
  }
  return (
    <MessagePrimitive.Root className="motion-enter text-sm leading-relaxed">
      <MessagePrimitive.Parts components={MESSAGE_COMPONENTS} />
    </MessagePrimitive.Root>
  );
}

/** Which Space the agent works in; tap to change it. */
function WorkspaceChips() {
  const { spaceName } = useWorkspace();
  return (
    <Link
      href="/spaces"
      title="Your agents work in this Space. Tap to change it."
      className="flex h-9 items-center gap-1.5 rounded-full px-3 text-ui text-muted-foreground motion-colors hover:bg-muted hover:text-foreground focus-ring"
    >
      <FolderIcon className="size-3.5" aria-hidden />
      <span className="max-w-40 truncate">{spaceName}</span>
    </Link>
  );
}

function useMentions(spaceId: string | null): ComposerMention[] {
  const [mentions, setMentions] = useState<ComposerMention[]>([]);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [spacesRes, goalsRes] = await Promise.all([
          client.GET("/spaces"),
          spaceId
            ? client.GET("/goals", {
                params: {
                  query: { spaceId, status: "planned,running,paused" },
                },
              })
            : Promise.resolve({ data: { items: [] } }),
        ]);
        if (cancelled) return;
        const spaces = (spacesRes.data?.items ?? []).map((space) => ({
          id: space.id,
          label: space.name,
          type: "space" as const,
        }));
        const goals = (goalsRes.data?.items ?? []).map((goal) => ({
          id: goal.id,
          label: goal.title,
          type: "goal" as const,
        }));
        setMentions([...goals, ...spaces]);
      } catch {
        // Mentions stay empty when the lists cannot load; the composer still works.
      }
    };
    void load();
    const refresh = () => void load();
    window.addEventListener(SPACE_CHANGED_EVENT, refresh);
    return () => {
      cancelled = true;
      window.removeEventListener(SPACE_CHANGED_EVENT, refresh);
    };
  }, [spaceId]);
  return mentions;
}

export function HomeThread() {
  const addSpace = useAddSpaceHref();
  const isEmpty = useAuiState((s) => s.thread.messages.length === 0);
  const { spaceId } = useWorkspace();
  const aui = useAui();
  const sent = useRef(false);
  const mentions = useMentions(spaceId);
  const [intent, setIntent] = useState<Intent>("win");

  // Same-origin handoff from the public hero (sessionStorage, one-shot): a
  // crafted link can never auto-submit a prompt.
  useEffect(() => {
    if (sent.current) return;
    const handoff = sessionStorage.getItem("openapp:home-handoff");
    if (!handoff) return;
    sent.current = true;
    sessionStorage.removeItem("openapp:home-handoff");
    aui.thread.append(handoff);
  }, [aui]);

  return (
    <ThreadPrimitive.Root className="@container relative flex h-svh min-h-0 flex-col bg-background">
      <ThreadPrimitive.Viewport
        turnAnchor="top"
        className="relative flex flex-1 flex-col overflow-y-auto"
      >
        <div
          className={cn(
            "mx-auto flex w-full flex-1 flex-col px-4",
            isEmpty
              ? "motion-stagger max-w-5xl gap-8 py-12 @3xl:px-8 @3xl:py-16"
              : "max-w-2xl py-6",
          )}
        >
          {isEmpty ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <IntentChips intent={intent} onChange={setIntent} />
              <h1 className="text-2xl font-medium tracking-tight text-balance">
                What do you want to win next?
              </h1>
              {!spaceId ? (
                <p className="text-sm text-muted-foreground">
                  No Space yet.{" "}
                  <Link
                    href={addSpace as Route}
                    className="motion-colors underline underline-offset-4 hover:text-foreground"
                  >
                    Add a Space
                  </Link>{" "}
                  to give your agents a workspace.
                </p>
              ) : null}
            </div>
          ) : null}

          <div className="mb-10 flex flex-col gap-6 empty:hidden">
            <ThreadPrimitive.Messages>
              {() => <HomeMessage />}
            </ThreadPrimitive.Messages>
          </div>

          <ThreadPrimitive.ViewportFooter
            className={cn(
              "flex flex-col gap-3",
              isEmpty
                ? "mx-auto w-full max-w-2xl"
                : "sticky bottom-0 mt-auto bg-background pb-4",
            )}
          >
            <ThreadFollowupSuggestions />
            <SharedComposer
              variant="studio"
              placeholder={INTENTS[intent].placeholder}
              suggestions={INTENTS[intent].suggestions}
              mentions={mentions}
              toolbar={<WorkspaceChips />}
            />
          </ThreadPrimitive.ViewportFooter>

          {isEmpty ? (
            <div className="motion-stagger mt-8 flex flex-col gap-10">
              {intent === "win" ? (
                <>
                  {spaceId ? (
                    <GoalsList spaceId={spaceId} activeOnly title="Continue" />
                  ) : null}
                  <TrendingWins />
                </>
              ) : (
                <EmptyState
                  icon={<StoreIcon className="size-6" />}
                  title="See where your business stands"
                  description="Paste your link above to talk it through, or get a free growth score that compares you with similar businesses nearby."
                  action={
                    <Button
                      size="sm"
                      nativeButton={false}
                      render={<Link href="/business" />}
                    >
                      Get my growth score
                    </Button>
                  }
                />
              )}
            </div>
          ) : null}
        </div>
      </ThreadPrimitive.Viewport>
      <SelectionToolbar />
    </ThreadPrimitive.Root>
  );
}
