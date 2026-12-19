"use client";

// Agentbase home: centred welcome + shared composer, wired to the
// assistant-ui LocalRuntime so a pasted link runs the profile read in-thread.
import {
  ActionBarPrimitive,
  AuiIf,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useAui,
  useAuiState,
} from "@assistant-ui/react";
import { FolderIcon, PencilIcon, SparklesIcon, WrenchIcon } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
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
import { Button } from "@/components/ui/button";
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
import { client } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { SPACE_CHANGED_EVENT } from "@/lib/workspace-events";
import { useWorkspace } from "./workspace-context";

const MESSAGE_COMPONENTS = {
  Text: MarkdownText,
  tools: {
    by_name: {
      [READ_LINK_TOOL]: ProfileCard,
      [RESOLVE_TOOL]: ResolverCard,
      [CREATE_SPACE_TOOL]: NewSpaceCard,
      [USE_SPACE_TOOL]: SpaceUsedCard,
      [ASK_SPACE_TOOL]: QuestionCard,
      [IDEA_TOOL]: IdeaProfileCard,
      [IDEA_QUESTION_TOOL]: IdeaQuestionCard,
    },
  },
};

const WELCOME_SUGGESTIONS = [
  "Plan a goal for my cafe",
  "Find a playbook for weekday afternoons",
  "Match creators for my next task",
] as const;

function EditComposer() {
  return (
    <MessagePrimitive.Root className="ms-auto flex w-full max-w-xl flex-col">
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
      <MessagePrimitive.Root className="ms-auto flex max-w-xl flex-col items-end gap-1">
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
    <MessagePrimitive.Root className="text-sm leading-relaxed">
      <MessagePrimitive.Parts components={MESSAGE_COMPONENTS} />
    </MessagePrimitive.Root>
  );
}

function Chip({
  icon,
  label,
  title,
}: {
  icon: ReactNode;
  label: string;
  title: string;
}) {
  return (
    <span
      title={title}
      className="flex items-center gap-1.5 rounded-full px-3 py-1 text-sm text-muted-foreground"
    >
      {icon}
      <span className="max-w-48 truncate text-foreground/80">{label}</span>
    </span>
  );
}

function WorkspaceChips() {
  const { spaceName, profileModel } = useWorkspace();
  const shortModel = profileModel.split("/").pop() ?? profileModel;
  return (
    <div className="flex flex-wrap items-center justify-center gap-1 self-center rounded-full bg-muted/60 p-1">
      <Chip
        icon={<SparklesIcon className="size-3.5" aria-hidden />}
        label={shortModel}
        title={`Profile model: ${profileModel}`}
      />
      <Chip
        icon={<WrenchIcon className="size-3.5" aria-hidden />}
        label="Tools"
        title="Tools: read a business link (read_link)"
      />
      <Chip
        icon={<FolderIcon className="size-3.5" aria-hidden />}
        label={spaceName}
        title={`Project: ${spaceName}`}
      />
    </div>
  );
}

function useMentions(): ComposerMention[] {
  const [mentions, setMentions] = useState<ComposerMention[]>([]);
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const [spacesRes, playbooksRes] = await Promise.all([
          client.GET("/spaces"),
          client.GET("/playbooks"),
        ]);
        if (cancelled) return;
        const spaces = (spacesRes.data?.items ?? []).map((space) => ({
          id: space.id,
          label: space.name,
          type: "space" as const,
        }));
        const playbooks = (playbooksRes.data?.items ?? []).map((playbook) => ({
          id: playbook.id,
          label: playbook.title,
          type: "playbook" as const,
        }));
        setMentions([...spaces, ...playbooks]);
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
  }, []);
  return mentions;
}

export function HomeThread() {
  const isEmpty = useAuiState((s) => s.thread.messages.length === 0);
  const { spaceId } = useWorkspace();
  const aui = useAui();
  const sent = useRef(false);
  const mentions = useMentions();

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
            "mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-6",
            isEmpty && "justify-center",
          )}
        >
          <AuiIf condition={(s) => s.thread.messages.length === 0}>
            <div className="mb-8 flex flex-col items-center gap-4 text-center">
              <div className="flex size-16 items-center justify-center rounded-full bg-muted">
                <SparklesIcon
                  className="size-6 text-muted-foreground"
                  aria-hidden
                />
              </div>
              <h1 className="text-3xl font-semibold tracking-tight">
                What should we grow today?
              </h1>
              {!spaceId ? (
                <p className="text-sm text-muted-foreground">
                  No Space yet.{" "}
                  <Link
                    href="/spaces/new"
                    className="underline underline-offset-4 hover:text-foreground"
                  >
                    Add a Space
                  </Link>{" "}
                  to give your agents a workspace.
                </p>
              ) : null}
            </div>
          </AuiIf>

          <div className="mb-10 flex flex-col gap-6 empty:hidden">
            <ThreadPrimitive.Messages>
              {() => <HomeMessage />}
            </ThreadPrimitive.Messages>
          </div>

          <ThreadPrimitive.ViewportFooter
            className={cn(
              "flex flex-col gap-3",
              !isEmpty && "sticky bottom-0 mt-auto bg-background pb-4",
            )}
          >
            <ThreadFollowupSuggestions />
            <SharedComposer
              variant="studio"
              suggestions={WELCOME_SUGGESTIONS}
              mentions={mentions}
            />
            <WorkspaceChips />
          </ThreadPrimitive.ViewportFooter>
        </div>
      </ThreadPrimitive.Viewport>
      <SelectionToolbar />
    </ThreadPrimitive.Root>
  );
}
