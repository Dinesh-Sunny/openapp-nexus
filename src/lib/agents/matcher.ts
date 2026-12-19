import { MemorySaver } from "@langchain/langgraph";
import { createDeepAgent } from "deepagents";
import { chatModel } from "../ai/client.ts";
import type { ApprovalStore } from "../goal-loop/approvals.ts";
import type { Executor, ProposedAction } from "../goal-loop/types.ts";
import {
  assertConsumedApproval,
  GATED_INTERRUPTS,
  isGatedKind,
} from "./gated.ts";
import { type ActionToolDeps, createActionTools } from "./tools.ts";

export const MATCHER_PROMPT =
  "You match a gated action to the right provider or channel. Every gated tool needs the owner's Approval, already consumed in code.";

export interface MatcherDeps {
  approvals: ApprovalStore;
  spaceId: string;
  runId: string;
  perform: ActionToolDeps["perform"];
}

/** Deep agent that carries out actions through gated tools with human-in-the-loop interrupts. */
export function createMatcherAgent(deps: MatcherDeps) {
  return createDeepAgent({
    name: "matcher",
    model: chatModel("plan"),
    systemPrompt: MATCHER_PROMPT,
    tools: createActionTools(deps),
    interruptOn: GATED_INTERRUPTS,
    // Human-in-the-loop interrupts need a checkpointer.
    checkpointer: new MemorySaver(),
  });
}

/** Goal-loop Executor for gated actions; refuses without a consumed Approval. */
export class MatcherAgent implements Executor {
  readonly #deps: MatcherDeps;
  readonly #agent: ReturnType<typeof createMatcherAgent>;
  #lastOutputId: string | undefined;

  constructor(deps: MatcherDeps) {
    this.#deps = deps;
    this.#agent = createMatcherAgent({
      ...deps,
      perform: async (action) => {
        const result = await deps.perform(action);
        this.#lastOutputId = result.outputId;
        return result;
      },
    });
  }

  async execute(
    action: ProposedAction,
  ): Promise<{ gain: number; outputId?: string }> {
    assertConsumedApproval(this.#deps, action);
    if (!isGatedKind(action.kind)) return { gain: 0 };
    this.#lastOutputId = undefined;
    await this.#agent.invoke(
      {
        messages: [{ role: "user", content: JSON.stringify({ action }) }],
      },
      { configurable: { thread_id: this.#deps.runId } },
    );
    return {
      gain: 0,
      ...(this.#lastOutputId ? { outputId: this.#lastOutputId } : {}),
    };
  }
}
