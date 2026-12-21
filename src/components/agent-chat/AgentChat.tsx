"use client";

// One agent chat for any screen: the shared assistant-ui thread, the shared
// composer (voice included) and markdown replies, on a local runtime whose
// replies come from the caller's `send`. Extra reply cards render as tool
// parts by name, so each feature brings its own cards.
import {
  AssistantRuntimeProvider,
  type ChatModelAdapter,
  MessagePrimitive,
  type ThreadMessage,
  ThreadPrimitive,
  type ToolCallMessagePartComponent,
  useAuiState,
  useLocalRuntime,
} from "@assistant-ui/react";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { MarkdownText } from "@/components/assistant-ui/elements/markdown-text";
import { composerDictationAdapter } from "@/components/composer/adapters";
import { SharedComposer } from "@/components/composer/SharedComposer";

export type ChatTurn = { role: "you" | "agent"; text: string };
export type ChatCard = { toolName: string; result: unknown };
export type ChatReply = { text: string; cards?: ChatCard[] };

function textOf(message: ThreadMessage): string {
  return message.content
    .filter((p): p is Extract<typeof p, { type: "text" }> => p.type === "text")
    .map((p) => p.text)
    .join("\n");
}

// biome-ignore lint/suspicious/noExplicitAny: parts carry each feature's card components
const PartsContext = createContext<any>({ Text: MarkdownText });

function Message() {
  const role = useAuiState((s) => s.message.role);
  const parts = useContext(PartsContext);
  if (role === "user")
    return (
      <MessagePrimitive.Root className="motion-enter ms-auto flex max-w-xs flex-col items-end">
        <div className="rounded-2xl bg-secondary px-4 py-2 text-sm text-secondary-foreground">
          <MessagePrimitive.Parts />
        </div>
      </MessagePrimitive.Root>
    );
  return (
    <MessagePrimitive.Root className="motion-enter text-sm leading-relaxed">
      <MessagePrimitive.Parts components={parts} />
    </MessagePrimitive.Root>
  );
}

export function AgentChat({
  send,
  cards,
  starters,
  placeholder,
  emptyText,
}: {
  send: (
    message: string,
    history: ChatTurn[],
    signal: AbortSignal,
  ) => Promise<ChatReply>;
  // biome-ignore lint/suspicious/noExplicitAny: each card declares its own result type
  cards: Record<string, ToolCallMessagePartComponent<any, any>>;
  starters: readonly string[];
  placeholder: string;
  emptyText: string;
}) {
  // The adapter is created once; it calls the latest `send` through a ref.
  const sendRef = useRef(send);
  useEffect(() => {
    sendRef.current = send;
  });
  const [adapter] = useState<ChatModelAdapter>(() => ({
    async run({ messages, abortSignal }) {
      const last = messages.at(-1);
      const message = (last ? textOf(last) : "").trim().slice(0, 1000);
      const history = messages
        .slice(0, -1)
        .slice(-12)
        .map((m) => ({
          role: m.role === "user" ? ("you" as const) : ("agent" as const),
          text: textOf(m).slice(0, 1500),
        }))
        .filter((m) => m.text);
      const reply = await sendRef.current(
        message || "Help",
        history,
        abortSignal,
      );
      return {
        content: [
          { type: "text" as const, text: reply.text },
          ...(reply.cards ?? []).map((card, i) => ({
            type: "tool-call" as const,
            toolCallId: `${card.toolName}_${Date.now()}_${i}`,
            toolName: card.toolName,
            args: {},
            argsText: "{}",
            result: card.result as never,
          })),
        ],
      };
    },
  }));
  const runtime = useLocalRuntime(adapter, {
    adapters: { dictation: composerDictationAdapter },
  });
  const parts = { Text: MarkdownText, tools: { by_name: cards } };

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <PartsContext.Provider value={parts}>
        <ThreadPrimitive.Root className="flex h-full min-h-0 flex-col">
          <ThreadPrimitive.Viewport className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-5">
            <ThreadPrimitive.Empty>
              <p className="text-sm text-muted-foreground">{emptyText}</p>
            </ThreadPrimitive.Empty>
            <ThreadPrimitive.Messages components={{ Message }} />
          </ThreadPrimitive.Viewport>
          <div className="border-t border-border p-3">
            <SharedComposer
              variant="studio"
              placeholder={placeholder}
              suggestions={starters}
              autoFocus={false}
              capabilities={{
                dictation: true,
                attachments: false,
                cancel: true,
                slashCommands: false,
                mentions: false,
                quote: false,
                editMessages: false,
                draftRestore: false,
              }}
            />
          </div>
        </ThreadPrimitive.Root>
      </PartsContext.Provider>
    </AssistantRuntimeProvider>
  );
}
