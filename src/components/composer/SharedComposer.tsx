"use client";

// One shared composer for the public hero and Studio: assistant-ui composer
// primitives and registry components, with features toggled by props.
import {
  AssistantRuntimeProvider,
  type ChatModelAdapter,
  ComposerPrimitive,
  type ThreadMessage,
  unstable_useMentionAdapter,
  unstable_useSlashCommandAdapter,
  useAui,
  useAuiState,
  useLocalRuntime,
  WebSpeechDictationAdapter,
} from "@assistant-ui/react";
import {
  ArrowUpIcon,
  BookOpenIcon,
  BotIcon,
  FileTextIcon,
  FolderIcon,
  HelpCircleIcon,
  MicIcon,
  PlusIcon,
  QuoteIcon,
  SquareIcon,
  TargetIcon,
  XIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { ComposerAttachments } from "@/components/assistant-ui/elements/attachment.aui";
import { ComposerTriggerPopover } from "@/components/assistant-ui/elements/composer-trigger-popover.aui";
import { DraftRestore } from "@/components/assistant-ui/elements/draft-restore";
import { Suggestions } from "@/components/assistant-ui/elements/suggestions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  composerAttachmentAdapter,
  composerDictationAdapter,
} from "./adapters";

const DRAFT_KEY = "openapp:studio-draft";

export type ComposerMention = {
  id: string;
  label: string;
  type: "space" | "playbook" | "goal" | "agent" | "page";
};

export type ComposerCapabilities = {
  attachments?: boolean;
  dictation?: boolean;
  cancel?: boolean;
  slashCommands?: boolean;
  mentions?: boolean;
  quote?: boolean;
  editMessages?: boolean;
  draftRestore?: boolean;
};

export type SharedComposerProps = {
  variant: "hero" | "studio";
  /** Hero handoff (sessionStorage + navigate). Studio sends through its runtime. */
  onSend?: (text: string) => void;
  running?: boolean;
  suggestions?: readonly string[];
  capabilities?: ComposerCapabilities;
  mentions?: readonly ComposerMention[];
  placeholder?: string;
  inputId?: string;
  submitLabel?: string;
  autoFocus?: boolean;
  className?: string;
  /** Extra controls in the toolbar, after the attachment button (Studio chips). */
  toolbar?: ReactNode;
};

const HERO_CAPABILITIES: Required<ComposerCapabilities> = {
  attachments: true,
  dictation: true,
  cancel: false,
  slashCommands: false,
  mentions: false,
  quote: false,
  editMessages: false,
  draftRestore: false,
};

const STUDIO_CAPABILITIES: Required<ComposerCapabilities> = {
  attachments: true,
  dictation: true,
  cancel: true,
  slashCommands: true,
  mentions: true,
  quote: true,
  editMessages: true,
  draftRestore: true,
};

const MENTION_FORMATTER = {
  serialize: (item: { label: string }) => `@${item.label}`,
  parse: (text: string) => [{ kind: "text" as const, text }],
};

const MENTION_ICON_MAP = {
  Bot: BotIcon,
  FileText: FileTextIcon,
  Folder: FolderIcon,
  BookOpen: BookOpenIcon,
  Target: TargetIcon,
};

const MENTION_KIND: Record<
  ComposerMention["type"],
  { label: string; icon: keyof typeof MENTION_ICON_MAP }
> = {
  space: { label: "Space", icon: "Folder" },
  goal: { label: "Goal", icon: "Target" },
  playbook: { label: "Playbook", icon: "BookOpen" },
  agent: { label: "Agent", icon: "Bot" },
  page: { label: "Page", icon: "FileText" },
};

const SLASH_ICON_MAP = {
  Target: TargetIcon,
  BookOpen: BookOpenIcon,
  HelpCircle: HelpCircleIcon,
};

type SavedDraft = { text: string; savedAt: number };

function formatSavedAt(savedAt: number): string {
  return new Date(savedAt).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function lastUserText(messages: readonly ThreadMessage[]): string {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message?.role !== "user") continue;
    return message.content
      .filter(
        (part): part is Extract<typeof part, { type: "text" }> =>
          part.type === "text",
      )
      .map((part) => part.text)
      .join("\n");
  }
  return "";
}

function ComposerQuote() {
  return (
    <ComposerPrimitive.Quote className="mx-1 mt-1 flex items-start gap-2 rounded-lg bg-muted/60 px-3 py-2">
      <QuoteIcon
        className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
        aria-hidden
      />
      <ComposerPrimitive.QuoteText className="line-clamp-2 min-w-0 flex-1 text-sm text-muted-foreground" />
      <ComposerPrimitive.QuoteDismiss
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="size-8 shrink-0 rounded-full"
            aria-label="Dismiss quote"
          />
        }
      >
        <XIcon aria-hidden />
      </ComposerPrimitive.QuoteDismiss>
    </ComposerPrimitive.Quote>
  );
}

function ComposerSurface({
  variant,
  onSend,
  running,
  suggestions,
  capabilities,
  mentions,
  placeholder,
  inputId,
  submitLabel,
  autoFocus = true,
  className,
  toolbar,
}: SharedComposerProps) {
  const aui = useAui();
  const router = useRouter();
  const defaults = variant === "hero" ? HERO_CAPABILITIES : STUDIO_CAPABILITIES;
  const caps = { ...defaults, ...capabilities };

  const text = useAuiState((s) => s.composer.text);
  const isEmpty = useAuiState((s) => s.thread.isEmpty);
  const stateRunning = useAuiState((s) => s.thread.isRunning);
  const canDictate = useAuiState((s) => s.thread.capabilities.dictation);
  const dictating = useAuiState((s) => s.composer.dictation != null);
  const isRunning = running ?? stateRunning;

  const [hint, setHint] = useState<string | null>(null);
  const [savedDraft, setSavedDraft] = useState<SavedDraft | null>(null);
  const previousText = useRef<string | null>(null);

  useEffect(() => {
    if (!caps.draftRestore) return;
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as SavedDraft;
      if (parsed.text.trim()) setSavedDraft(parsed);
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }
  }, [caps.draftRestore]);

  useEffect(() => {
    if (!caps.draftRestore) return;
    if (text.trim()) {
      localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ text, savedAt: Date.now() }),
      );
    } else if (previousText.current) {
      localStorage.removeItem(DRAFT_KEY);
    }
    previousText.current = text;
  }, [text, caps.draftRestore]);

  const slash = unstable_useSlashCommandAdapter({
    commands: [
      {
        id: "goal",
        description: "Plan a new goal",
        icon: "Target",
        execute: () => router.push("/goals/new"),
      },
      {
        id: "explore",
        description: "Open competitions you can enter",
        icon: "BookOpen",
        execute: () => router.push("/trends"),
      },
      {
        id: "streams",
        description: "Ways to earn every month",
        icon: "BookOpen",
        execute: () => router.push("/trends?shelf=streams"),
      },
      {
        id: "profile",
        description: "Your Profile and rules",
        icon: "BookOpen",
        execute: () => router.push("/fit"),
      },
      {
        id: "help",
        description: "Show available commands",
        icon: "HelpCircle",
        execute: () =>
          setHint(
            "Type a question for the main agent, @ to name a Goal, or /goal, /explore, /streams, /profile.",
          ),
      },
    ],
    removeOnExecute: true,
    iconMap: SLASH_ICON_MAP,
  });

  const mention = unstable_useMentionAdapter({
    items: (mentions ?? []).map((item) => ({
      id: item.id,
      type: item.type,
      label: item.label,
      description: MENTION_KIND[item.type].label,
      icon: MENTION_KIND[item.type].icon,
    })),
    includeModelContextTools: false,
    formatter: MENTION_FORMATTER,
    iconMap: MENTION_ICON_MAP,
  });

  const showSuggestions =
    Boolean(suggestions?.length) && (variant === "hero" || isEmpty);

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      {caps.draftRestore && savedDraft && !text.trim() ? (
        <DraftRestore
          draft={savedDraft.text}
          savedAt={formatSavedAt(savedDraft.savedAt)}
          onRestore={() => {
            aui.composer.setText(savedDraft.text);
            setSavedDraft(null);
          }}
          onDiscard={() => {
            localStorage.removeItem(DRAFT_KEY);
            setSavedDraft(null);
          }}
        />
      ) : null}

      <ComposerPrimitive.TriggerPopoverRoot>
        <ComposerPrimitive.Root className="relative flex w-full flex-col gap-2">
          <ComposerPrimitive.AttachmentDropzone
            render={
              <div
                data-slot="shared-composer-box"
                className={cn(
                  "motion-ui flex w-full flex-col rounded-2xl bg-card p-2 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 data-dragging:border-dashed data-dragging:border-ring data-dragging:bg-muted/40",
                  variant === "hero"
                    ? "gap-2 border-2 border-input"
                    : "gap-1 border border-border",
                )}
              />
            }
          >
            {caps.quote ? <ComposerQuote /> : null}
            {caps.attachments ? <ComposerAttachments /> : null}
            <ComposerPrimitive.Input
              id={inputId}
              placeholder={placeholder}
              className={cn(
                "max-h-48 w-full resize-none bg-transparent px-2 py-1.5 text-base leading-6 outline-none placeholder:text-muted-foreground",
                variant === "hero" ? "min-h-16" : "min-h-9",
              )}
              rows={variant === "hero" ? 2 : 1}
              autoFocus={autoFocus}
              enterKeyHint="send"
              aria-label="Message input"
            />
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-wrap items-center gap-1">
                {caps.attachments ? (
                  <ComposerPrimitive.AddAttachment
                    multiple
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={cn(
                          "rounded-full text-muted-foreground",
                          variant === "hero"
                            ? "size-11"
                            : "size-7 pointer-coarse:size-11",
                        )}
                        aria-label="Add attachment"
                      />
                    }
                  >
                    <PlusIcon aria-hidden />
                  </ComposerPrimitive.AddAttachment>
                ) : null}
                {toolbar}
              </div>
              <div className="flex items-center gap-1.5">
                {caps.dictation && canDictate && !dictating ? (
                  <ComposerPrimitive.Dictate
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={cn(
                          "rounded-full text-muted-foreground",
                          variant === "hero"
                            ? "size-11"
                            : "size-8 pointer-coarse:size-11",
                        )}
                        aria-label="Start voice input"
                      />
                    }
                  >
                    <MicIcon aria-hidden />
                  </ComposerPrimitive.Dictate>
                ) : null}
                {caps.dictation && canDictate && dictating ? (
                  <ComposerPrimitive.StopDictation
                    render={
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className={cn(
                          "rounded-full text-destructive",
                          variant === "hero"
                            ? "size-11"
                            : "size-8 pointer-coarse:size-11",
                        )}
                        aria-label="Stop voice input"
                      />
                    }
                  >
                    <SquareIcon className="size-3.5 animate-pulse fill-current" />
                  </ComposerPrimitive.StopDictation>
                ) : null}
                {caps.cancel && isRunning ? (
                  <ComposerPrimitive.Cancel
                    render={
                      <Button
                        type="button"
                        size="icon"
                        className={cn(
                          "rounded-full",
                          variant === "hero"
                            ? "size-11"
                            : "size-8 pointer-coarse:size-11",
                        )}
                        aria-label="Stop generating"
                      />
                    }
                  >
                    <SquareIcon className="size-3.5 fill-current" />
                  </ComposerPrimitive.Cancel>
                ) : null}
                {!isRunning ? (
                  <ComposerPrimitive.Send
                    render={
                      <Button
                        type="button"
                        size={variant === "hero" ? "default" : "icon"}
                        className={cn(
                          "rounded-full",
                          variant === "hero"
                            ? "min-h-11 px-5 text-sm"
                            : "size-8 pointer-coarse:size-11",
                        )}
                        aria-label={submitLabel ?? "Send message"}
                      />
                    }
                  >
                    {submitLabel ? (
                      submitLabel
                    ) : (
                      <ArrowUpIcon className="size-4" aria-hidden />
                    )}
                  </ComposerPrimitive.Send>
                ) : null}
              </div>
            </div>
          </ComposerPrimitive.AttachmentDropzone>

          {caps.slashCommands ? (
            <ComposerTriggerPopover
              char="/"
              adapter={slash.adapter}
              action={slash.action}
              iconMap={SLASH_ICON_MAP}
            />
          ) : null}
          {caps.mentions ? (
            <ComposerTriggerPopover
              char="@"
              adapter={mention.adapter}
              directive={mention.directive}
              iconMap={MENTION_ICON_MAP}
            />
          ) : null}
        </ComposerPrimitive.Root>
      </ComposerPrimitive.TriggerPopoverRoot>

      {hint ? (
        <p role="status" className="px-2 text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}

      {showSuggestions && suggestions ? (
        <Suggestions
          suggestions={suggestions}
          selectedSuggestion={null}
          cycle={0}
          onSuggestion={(value) => {
            aui.composer.setText(value);
            aui.composer.send();
          }}
          className={cn(
            "max-w-none self-center",
            variant === "studio" && "gap-1.5 *:px-3 *:py-1.5",
          )}
        />
      ) : null}
    </div>
  );
}

function HeroRuntime(props: SharedComposerProps) {
  const onSendRef = useRef(props.onSend);
  useEffect(() => {
    onSendRef.current = props.onSend;
  });

  const [adapter] = useState<ChatModelAdapter>(() => ({
    async run({ messages }) {
      const text = lastUserText(messages).trim();
      if (text) onSendRef.current?.(text);
      return { content: [{ type: "text", text: "Opening Studio..." }] };
    },
  }));

  const runtime = useLocalRuntime(adapter, {
    adapters: {
      attachments: composerAttachmentAdapter,
      dictation: composerDictationAdapter,
    },
  });

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ComposerSurface {...props} />
    </AssistantRuntimeProvider>
  );
}

export function SharedComposer(props: SharedComposerProps) {
  if (props.variant === "hero") return <HeroRuntime {...props} />;
  return <ComposerSurface {...props} />;
}
