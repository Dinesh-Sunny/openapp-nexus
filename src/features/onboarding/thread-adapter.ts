"use client";

// LocalRuntime adapter for the Studio thread: the first message of a thread is
// routed by the resolver before anything else runs. Depending on the decision
// it selects an existing Space, creates a new one, or asks one question card;
// then it continues onboarding with read-link (a link) or an idea profile.
import type {
  ChatModelAdapter,
  ThreadAssistantMessagePart,
  ThreadMessage,
} from "@assistant-ui/react";
import { client } from "@/lib/api/client";
import type { Problem, Schema } from "@/lib/api/index.ts";
import {
  findLink,
  INITIAL_READ_LINK_STATE,
  READ_LINK_TOOL,
  type ReadLinkState,
  type ReadLinkToolArgs,
  type ReadLinkToolResult,
  readLinkStream,
} from "../profile/client.ts";
import { selectSpace } from "../spaces/client.ts";
import { type AskAnswer, resolveAskAnswer } from "./schema.ts";
import {
  type IdeaState,
  INITIAL_IDEA_STATE,
  readIdeaStream,
} from "./stream.ts";
import {
  ASK_SPACE_TOOL,
  type AskSpaceToolArgs,
  type AskSpaceToolResult,
  CREATE_SPACE_TOOL,
  IDEA_QUESTION_TOOL,
  IDEA_TOOL,
  type IdeaQuestionToolArgs,
  type IdeaQuestionToolResult,
  type IdeaToolArgs,
  type IdeaToolResult,
  RESOLVE_TOOL,
  type ResolveToolArgs,
  type ResolveToolResult,
  type SpaceCardToolArgs,
  type SpaceCardToolResult,
  USE_SPACE_TOOL,
} from "./tool-types.ts";

const FOLLOW_UP_GUIDANCE =
  "This thread has its Space. Start a new thread to route another idea, or ask for a goal or a playbook next.";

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

type ToolCallPart = Extract<ThreadAssistantMessagePart, { type: "tool-call" }>;

function toolPart(
  toolCallId: string,
  toolName: string,
  args: ToolCallPart["args"],
  result: ToolCallPart["result"],
  preliminary: boolean,
  isError = false,
): ThreadAssistantMessagePart {
  return {
    type: "tool-call",
    toolCallId,
    toolName,
    args,
    argsText: JSON.stringify(args),
    result,
    isPreliminary: preliminary,
    isError,
  };
}

/** The ask question from the latest assistant turn, when it is still pending. */
function findPendingAsk(
  messages: readonly ThreadMessage[],
): AskSpaceToolResult | null {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (!message || message.role !== "assistant") continue;
    for (const part of message.content) {
      if (part.type === "tool-call" && part.toolName === ASK_SPACE_TOOL) {
        const result = part.result as AskSpaceToolResult | undefined;
        if (result?.options.length && result.question) return result;
      }
    }
    return null;
  }
  return null;
}

function readLinkResult(url: string, state: ReadLinkState): ReadLinkToolResult {
  return {
    url,
    phase: state.phase,
    fields: state.fields,
    steps: state.steps,
    error: state.error,
    saved: state.result,
  };
}

function ideaResult(
  spaceId: string,
  text: string,
  state: IdeaState,
): IdeaToolResult {
  return {
    spaceId,
    text,
    phase: state.phase,
    fields: state.fields,
    questions: state.questions,
    steps: state.steps,
    error: state.error,
    model: state.model,
    saved: state.result,
  };
}

/**
 * Creates the Studio thread adapter. `previousSpaceId` is the Space that was
 * current before the thread started, used by the New Space card's Undo.
 */
export function createOnboardingAdapter(
  previousSpaceId: string | null,
): ChatModelAdapter {
  async function* onboard(
    message: string,
    spaceId: string,
    content: ThreadAssistantMessagePart[],
    abortSignal: AbortSignal,
  ): AsyncGenerator<{ content: ThreadAssistantMessagePart[] }> {
    const link = findLink(message);
    if (link) {
      const toolCallId = `read_link_${Date.now()}`;
      const args: ReadLinkToolArgs = { url: link };
      const index = content.length;
      let state: ReadLinkState = { ...INITIAL_READ_LINK_STATE };
      content[index] = toolPart(
        toolCallId,
        READ_LINK_TOOL,
        args,
        readLinkResult(link, state),
        true,
      );
      yield { content: [...content] };
      for await (const next of readLinkStream(link, abortSignal, spaceId)) {
        state = next;
        if (abortSignal.aborted) return;
        content[index] = toolPart(
          toolCallId,
          READ_LINK_TOOL,
          args,
          readLinkResult(link, state),
          state.phase === "streaming",
          state.phase === "error",
        );
        yield { content: [...content] };
      }
      content.push({
        type: "text",
        text:
          state.phase === "error"
            ? "We could not read that link. Check the address and try again."
            : "Saved to this Space.",
      });
      yield { content: [...content] };
      return;
    }

    const toolCallId = `idea_${Date.now()}`;
    const args: IdeaToolArgs = { spaceId, text: message };
    const index = content.length;
    let state: IdeaState = { ...INITIAL_IDEA_STATE };
    content[index] = toolPart(
      toolCallId,
      IDEA_TOOL,
      args,
      ideaResult(spaceId, message, state),
      true,
    );
    yield { content: [...content] };
    for await (const next of readIdeaStream(spaceId, message, abortSignal)) {
      state = next;
      if (abortSignal.aborted) return;
      content[index] = toolPart(
        toolCallId,
        IDEA_TOOL,
        args,
        ideaResult(spaceId, message, state),
        state.phase === "streaming",
        state.phase === "error",
      );
      yield { content: [...content] };
    }
    if (state.phase === "error") {
      content.push({
        type: "text",
        text: "We could not read your idea. Try again.",
      });
      yield { content: [...content] };
      return;
    }
    for (const [questionIndex, question] of state.questions.entries()) {
      const questionId = `idea_q_${Date.now()}_${questionIndex}`;
      const questionArgs: IdeaQuestionToolArgs = { spaceId, question };
      const questionResult: IdeaQuestionToolResult = { spaceId, question };
      content.push(
        toolPart(
          questionId,
          IDEA_QUESTION_TOOL,
          questionArgs,
          questionResult,
          false,
        ),
      );
    }
    content.push({
      type: "text",
      text:
        state.questions.length > 0
          ? "Saved to this Space. Answer up to two quick questions to finish."
          : "Saved to this Space.",
    });
    yield { content: [...content] };
  }

  async function* resolveAndOnboard(
    message: string,
    abortSignal: AbortSignal,
  ): AsyncGenerator<{ content: ThreadAssistantMessagePart[] }> {
    const content: ThreadAssistantMessagePart[] = [];
    const resolveId = `resolve_${Date.now()}`;
    const resolveArgs: ResolveToolArgs = { message };
    const setResolve = (result: ResolveToolResult, preliminary: boolean) => {
      content[0] = toolPart(
        resolveId,
        RESOLVE_TOOL,
        resolveArgs,
        result,
        preliminary,
        result.phase === "error",
      );
    };
    setResolve(
      { message, phase: "running", resolution: null, error: null },
      true,
    );
    yield { content: [...content] };

    const { data, error } = await client.POST("/spaces/resolve", {
      body: { message },
    });
    if (!data || error) {
      const detail =
        (error as Problem | undefined)?.detail ??
        "We could not route that message. Try again.";
      setResolve(
        { message, phase: "error", resolution: null, error: detail },
        false,
      );
      yield { content: [...content] };
      return;
    }
    setResolve(
      { message, phase: "done", resolution: data, error: null },
      false,
    );
    yield { content: [...content] };

    if (data.decision === "ask") {
      const options = data.options ?? [];
      if (!data.question || options.length < 2) {
        content.push({
          type: "text",
          text: "We could not decide which Space this is for. Try again.",
        });
        yield { content: [...content] };
        return;
      }
      const questionId = `ask_${Date.now()}`;
      const askArgs: AskSpaceToolArgs = {
        questionId,
        question: data.question,
        options,
      };
      const askResult: AskSpaceToolResult = {
        questionId,
        message,
        question: data.question,
        options,
        proposedSpace: data.proposedSpace ?? null,
        reason: data.reason,
        previousSpaceId,
      };
      content.push(
        toolPart(questionId, ASK_SPACE_TOOL, askArgs, askResult, false),
      );
      yield { content: [...content] };
      return;
    }

    const space = data.space;
    if (!space) {
      content.push({
        type: "text",
        text: "We could not open a Space for that message. Try again.",
      });
      yield { content: [...content] };
      return;
    }
    await selectSpace(space.id);
    const cardId = `space_${Date.now()}`;
    const cardArgs: SpaceCardToolArgs = { spaceId: space.id };
    const cardResult: SpaceCardToolResult = {
      space,
      previousSpaceId,
      reason: data.reason,
      oneLine: data.proposedSpace?.oneLine ?? null,
    };
    content.push(
      toolPart(
        cardId,
        data.decision === "use_existing" ? USE_SPACE_TOOL : CREATE_SPACE_TOOL,
        cardArgs,
        cardResult,
        false,
      ),
    );
    yield { content: [...content] };
    yield* onboard(message, space.id, content, abortSignal);
  }

  async function* continueAfterAsk(
    ask: AskSpaceToolResult,
    answer: AskAnswer,
    abortSignal: AbortSignal,
  ): AsyncGenerator<{ content: ThreadAssistantMessagePart[] }> {
    const content: ThreadAssistantMessagePart[] = [];
    let space: Schema<"Space"> | null = null;
    let oneLine: string | null = null;
    if (answer.kind === "new") {
      const proposed = ask.proposedSpace ?? {
        name:
          ask.message.replace(/\s+/g, " ").trim().slice(0, 60) || "New Space",
        type: "other" as const,
        oneLine: ask.message.slice(0, 160),
      };
      oneLine = proposed.oneLine;
      const { data } = await client.POST("/spaces", {
        params: {
          header: { "Idempotency-Key": crypto.randomUUID() },
        },
        body: { name: proposed.name, type: proposed.type },
      });
      space = data ?? null;
      if (!space) {
        yield {
          content: [
            {
              type: "text",
              text: "We could not create that Space. Try again.",
            },
          ],
        };
        return;
      }
      await selectSpace(space.id);
      content.push(
        toolPart(
          `create_${Date.now()}`,
          CREATE_SPACE_TOOL,
          { spaceId: space.id } satisfies SpaceCardToolArgs,
          {
            space,
            previousSpaceId: ask.previousSpaceId,
            reason: ask.reason,
            oneLine,
          } satisfies SpaceCardToolResult,
          false,
        ),
      );
    } else {
      const { data } = await client.GET("/spaces/{spaceId}", {
        params: { path: { spaceId: answer.spaceId } },
      });
      space = data ?? null;
      if (!space) {
        yield {
          content: [
            {
              type: "text",
              text: "We could not open that Space. Try again.",
            },
          ],
        };
        return;
      }
      await selectSpace(space.id);
      content.push(
        toolPart(
          `use_${Date.now()}`,
          USE_SPACE_TOOL,
          { spaceId: space.id } satisfies SpaceCardToolArgs,
          {
            space,
            previousSpaceId: ask.previousSpaceId,
            reason: ask.reason,
            oneLine: null,
          } satisfies SpaceCardToolResult,
          false,
        ),
      );
    }
    yield { content: [...content] };
    yield* onboard(ask.message, space.id, content, abortSignal);
  }

  return {
    async *run({ messages, abortSignal }) {
      const lastUser = lastUserText(messages).trim();
      if (!lastUser) return;
      const userCount = messages.filter(
        (message) => message.role === "user",
      ).length;
      if (userCount === 1) {
        yield* resolveAndOnboard(lastUser, abortSignal);
        return;
      }
      const ask = findPendingAsk(messages);
      if (ask) {
        const answer = resolveAskAnswer(ask.options, lastUser);
        if (!answer) {
          yield {
            content: [{ type: "text", text: "Pick one of the options above." }],
          };
          return;
        }
        yield* continueAfterAsk(ask, answer, abortSignal);
        return;
      }
      yield { content: [{ type: "text", text: FOLLOW_UP_GUIDANCE }] };
    },
  };
}
