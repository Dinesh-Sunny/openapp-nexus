import { createDeepAgent } from "deepagents";
import { toolStrategy } from "langchain";
import { z } from "zod";
import { chatModel } from "../ai/client.ts";
import type { PlanInput, Planner, PlanResult } from "../goal-loop/types.ts";
import { actionSchema } from "./tools.ts";

export const PLANNER_PROMPT =
  "You plan one Check-in for a Goal. Propose only actions that move the gap; the loop decides stops and approvals.";

const planResultSchema = z.object({
  nextPlan: z.string(),
  actions: z.array(
    actionSchema.extend({
      kind: z.enum(["draft", "book", "pay", "post", "re_ask", "activate"]),
    }),
  ),
});

/** Deep agent that proposes the next Check-in's plan. */
export function createPlannerAgent() {
  return createDeepAgent({
    name: "planner",
    model: chatModel("plan"),
    systemPrompt: PLANNER_PROMPT,
    tools: [],
    responseFormat: toolStrategy(planResultSchema),
  });
}

/** Goal-loop Planner backed by the planner deep agent. */
export class PlannerAgent implements Planner {
  readonly #agent: ReturnType<typeof createPlannerAgent>;

  constructor(
    agent: ReturnType<typeof createPlannerAgent> = createPlannerAgent(),
  ) {
    this.#agent = agent;
  }

  async plan(input: PlanInput): Promise<PlanResult> {
    const result = await this.#agent.invoke({
      messages: [
        {
          role: "user",
          content: JSON.stringify({
            goal: input.goal,
            gap: input.gap,
            rules: input.rules,
            checkInNumber: input.checkInNumber,
          }),
        },
      ],
    });
    const plan = result.structuredResponse;
    if (!plan) throw new Error("planner returned no plan");
    return plan;
  }
}
