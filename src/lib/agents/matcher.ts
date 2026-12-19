import { MemorySaver } from "@langchain/langgraph";
import { createDeepAgent } from "deepagents";
import { chatModel } from "../ai/client.ts";
import { ApprovalError, type ApprovalStore } from "../goal-loop/approvals.ts";
import { UNGATED_KIND } from "../goal-loop/config.ts";
import type {
  ExecuteContext,
  Executor,
  ProposedAction,
} from "../goal-loop/types.ts";
import { GATED_INTERRUPTS } from "./gated.ts";
import { type ActionToolDeps, createActionTools } from "./tools.ts";

export const MATCHER_PROMPT =
  "You match a gated action to the right provider or channel. Every gated tool needs the owner's Approval, already consumed in code.";

type ActionTools = ReturnType<typeof createActionTools>;

export interface MatcherDeps {
  approvals: ApprovalStore;
  perform: ActionToolDeps["perform"];
  /** Test seam: runs the agent for one call. Defaults to a fresh deep agent per call. */
  run?: (
    action: ProposedAction,
    tools: ActionTools,
    threadId: string,
  ) => Promise<void>;
}

/** Deep agent with human-in-the-loop interrupts for agent-initiated gated actions. */
export function createMatcherAgent(deps: ActionToolDeps) {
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

/** Code already holds the consumed Approval, so no second human interrupt is raised. */
async function runMatcherAgent(
  action: ProposedAction,
  tools: ActionTools,
  threadId: string,
): Promise<void> {
  const agent = createDeepAgent({
    name: "matcher",
    model: chatModel("plan"),
    systemPrompt: MATCHER_PROMPT,
    tools,
    checkpointer: new MemorySaver(),
  });
  await agent.invoke(
    { messages: [{ role: "user", content: JSON.stringify({ action }) }] },
    { configurable: { thread_id: threadId } },
  );
}

/** Goal-loop Executor for gated actions; refuses without a consumed Approval. */
export class MatcherAgent implements Executor {
  readonly #deps: MatcherDeps;

  constructor(deps: MatcherDeps) {
    this.#deps = deps;
  }

  async execute(
    action: ProposedAction,
    context: ExecuteContext,
  ): Promise<{ gain: number; outputId?: string }> {
    if (action.kind === UNGATED_KIND) return { gain: 0 };
    const gate = {
      approvals: this.#deps.approvals,
      spaceId: context.spaceId,
      runId: context.runId,
    };
    // Resolve the Approval code consumed for this run and action; fail closed.
    const approval = this.#deps.approvals.findConsumed(
      gate.spaceId,
      action,
      gate.runId,
    );
    if (!approval) {
      throw new ApprovalError(
        "approval_required",
        `${action.kind} for ${action.taskId} needs a consumed Approval`,
      );
    }
    // The gated tool claims the Approval for its one execution.
    let outputId: string | undefined;
    const tools = createActionTools({
      ...gate,
      approvalId: approval.id,
      perform: async (performed) => {
        const result = await this.#deps.perform(performed);
        outputId = result.outputId;
        return result;
      },
    });
    const run = this.#deps.run ?? runMatcherAgent;
    await run(action, tools, `${gate.runId}:${action.taskId}`);
    return { gain: 0, ...(outputId ? { outputId } : {}) };
  }
}
