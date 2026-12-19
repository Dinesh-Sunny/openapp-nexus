"use client";

// Agentbase home: centred welcome + big composer with tool chips, wired to the
// assistant-ui LocalRuntime so a pasted link runs the profile read in-thread.
import {
  AuiIf,
  ComposerPrimitive,
  MessagePrimitive,
  ThreadPrimitive,
  useAui,
  useAuiState,
} from "@assistant-ui/react";
import {
  ArrowUpIcon,
  FolderIcon,
  SparklesIcon,
  SquareIcon,
  WrenchIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";
import { MarkdownText } from "@/components/assistant-ui/elements/markdown-text";
import { Button } from "@/components/ui/button";
import { ProfileCard, READ_LINK_TOOL } from "@/features/profile/client";
import { cn } from "@/lib/utils";
import { useWorkspace } from "./workspace-context";

const MESSAGE_COMPONENTS = {
  Text: MarkdownText,
  tools: { by_name: { [READ_LINK_TOOL]: ProfileCard } },
};

function HomeMessage() {
  const role = useAuiState((s) => s.message.role);
  if (role === "user") {
    return (
      <MessagePrimitive.Root className="ms-auto max-w-xl rounded-2xl bg-secondary px-4 py-2 text-sm text-secondary-foreground">
        <MessagePrimitive.Parts />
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

function Composer() {
  const { spaceName, profileModel } = useWorkspace();
  const shortModel = profileModel.split("/").pop() ?? profileModel;

  return (
    <ComposerPrimitive.Root className="flex w-full flex-col gap-2">
      <div className="flex w-full flex-col gap-2 rounded-2xl border border-border bg-card p-2">
        <ComposerPrimitive.Input
          placeholder="Ask anything, or paste your website or Instagram link"
          className="max-h-48 min-h-16 w-full resize-none bg-transparent px-2 py-1.5 text-base leading-6 outline-none placeholder:text-muted-foreground"
          rows={2}
          autoFocus
          enterKeyHint="send"
          aria-label="Message input"
        />
        <div className="flex items-center justify-end gap-1.5">
          <AuiIf condition={(s) => s.thread.isRunning}>
            <ComposerPrimitive.Cancel
              render={
                <Button
                  type="button"
                  size="icon"
                  className="rounded-full"
                  aria-label="Stop generating"
                />
              }
            >
              <SquareIcon className="size-3.5 fill-current" />
            </ComposerPrimitive.Cancel>
          </AuiIf>
          <AuiIf condition={(s) => !s.thread.isRunning}>
            <ComposerPrimitive.Send
              render={
                <Button
                  type="submit"
                  size="icon"
                  className="rounded-full"
                  aria-label="Send message"
                />
              }
            >
              <ArrowUpIcon className="size-4" />
            </ComposerPrimitive.Send>
          </AuiIf>
        </div>
      </div>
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
    </ComposerPrimitive.Root>
  );
}

export function HomeThread({
  initialQuery = null,
}: {
  initialQuery?: string | null;
}) {
  const isEmpty = useAuiState((s) => s.thread.messages.length === 0);
  const { spaceId } = useWorkspace();
  const aui = useAui();
  const router = useRouter();
  const sent = useRef(false);

  // Handoff from the public hero (`/home?q=...`): send once, then drop the
  // query so a refresh does not resend the same message.
  useEffect(() => {
    if (sent.current || !initialQuery) return;
    sent.current = true;
    aui.thread.append(initialQuery);
    router.replace("/home");
  }, [aui, initialQuery, router]);

  return (
    <ThreadPrimitive.Root className="@container flex h-svh min-h-0 flex-col bg-background">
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
            <Composer />
          </ThreadPrimitive.ViewportFooter>
        </div>
      </ThreadPrimitive.Viewport>
    </ThreadPrimitive.Root>
  );
}
