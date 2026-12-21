// The Workroom's main agent on the shell's LocalRuntime: each message goes to
// askWorkroom with the current Workroom and the page the owner is looking at.
// Proposed changes come back as a tool part; the owner applies them from the
// card, which writes through the Workroom store and logs to Activity.
import type { ChatModelAdapter, ThreadMessage } from "@assistant-ui/react";
import { client } from "@/lib/api/client";
import type { Change } from "./patch.ts";
import type { WorkroomStore } from "./store.ts";

export const WORKROOM_CHANGES_TOOL = "workroom_changes";
export type WorkroomChangesArgs = { changes: Change[] };
export type WorkroomChangesResult = { proposed: number };

function textOf(message: ThreadMessage): string {
  return message.content
    .filter((p): p is Extract<typeof p, { type: "text" }> => p.type === "text")
    .map((p) => p.text)
    .join("\n");
}

export function createWorkroomAgentAdapter(
  goalId: string,
  store: WorkroomStore,
  page: () => string,
): ChatModelAdapter {
  return {
    async *run({ messages, abortSignal }) {
      const last = [...messages].reverse().find((m) => m.role === "user");
      const message = (last ? textOf(last) : "").trim().slice(0, 1000);
      const { room, selected } = store.getState();
      const section = selected
        ? room?.sections.find((x) => x.id === selected.sectionId)
        : undefined;
      const index = section
        ? section.items.findIndex((x) => x.id === selected?.itemId)
        : -1;
      const focus =
        section && index >= 0
          ? `[Selected: ${section.title} item ${index + 1}: ${section.items[index]?.title}] `
          : "";
      if (!message) return;
      if (!room) {
        yield {
          content: [
            {
              type: "text",
              text: "Your Workroom is still being written. Ask again in a moment.",
            },
          ],
        };
        return;
      }
      const history = messages
        .slice(0, -1)
        .slice(-12)
        .map((m) => ({
          role: m.role === "user" ? ("you" as const) : ("scout" as const),
          text: textOf(m).slice(0, 1500),
        }))
        .filter((m) => m.text);
      const { data } = await client.POST("/goals/{goalId}/workroom/ask", {
        params: { path: { goalId } },
        body: {
          workroom: room,
          history,
          message: `[Owner is on the ${page()} page] ${focus}${message}`.slice(
            0,
            1000,
          ),
        },
        signal: abortSignal,
      });
      if (!data) {
        yield {
          content: [
            {
              type: "text",
              text: "I couldn't reach Openapp. Check your connection and try again.",
            },
          ],
        };
        return;
      }
      const changes = data.changes ?? [];
      const args: WorkroomChangesArgs = { changes };
      yield {
        content: [
          { type: "text", text: data.text },
          ...(changes.length
            ? [
                {
                  type: "tool-call" as const,
                  toolCallId: `${WORKROOM_CHANGES_TOOL}_${Date.now()}`,
                  toolName: WORKROOM_CHANGES_TOOL,
                  args,
                  argsText: JSON.stringify(args),
                  result: {
                    proposed: changes.length,
                  } satisfies WorkroomChangesResult,
                },
              ]
            : []),
        ],
      };
    },
  };
}
