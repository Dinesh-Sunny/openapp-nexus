import { createDeepAgent } from "deepagents";
import { toolStrategy } from "langchain";
import { z } from "zod";
import { chatModel } from "../ai/client.ts";
import type { Executor, ProposedAction } from "../goal-loop/types.ts";

export const CHECKER_PROMPT =
  "You check what an action actually changed for the Goal and report the measured gain honestly.";

const checkResultSchema = z.object({
  gain: z.number().nonnegative(),
  outputId: z.string().optional(),
});

/** Deep agent that checks whether an action moved the Goal's measure. */
export function createCheckerAgent() {
  return createDeepAgent({
    name: "checker",
    model: chatModel("check"),
    systemPrompt: CHECKER_PROMPT,
    tools: [],
    responseFormat: toolStrategy(checkResultSchema),
  });
}

/** Goal-loop Executor backed by the checker deep agent. */
export class CheckerAgent implements Executor {
  readonly #agent: ReturnType<typeof createCheckerAgent>;

  constructor(
    agent: ReturnType<typeof createCheckerAgent> = createCheckerAgent(),
  ) {
    this.#agent = agent;
  }

  async execute(
    action: ProposedAction,
  ): Promise<{ gain: number; outputId?: string }> {
    const result = await this.#agent.invoke({
      messages: [
        {
          role: "user",
          content: JSON.stringify({ action }),
        },
      ],
    });
    const check = result.structuredResponse;
    if (!check) throw new Error("checker returned no result");
    return check;
  }
}
