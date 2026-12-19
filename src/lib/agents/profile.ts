import { createDeepAgent } from "deepagents";
import { chatModel } from "../ai/client.ts";
import type { Executor, ProposedAction } from "../goal-loop/types.ts";
import { isGatedKind } from "./gated.ts";

export const PROFILE_PROMPT =
  "You keep the brand's profile current: facts, rules, tone and preferences about the Space.";

/** Deep agent that maintains the Space profile. */
export function createProfileAgent() {
  return createDeepAgent({
    name: "profile",
    model: chatModel("profile"),
    systemPrompt: PROFILE_PROMPT,
    tools: [],
  });
}

/** Runs ungated draft work for the Goal loop; gated kinds belong to the matcher. */
export class ProfileAgent implements Executor {
  readonly #agent: ReturnType<typeof createProfileAgent>;

  constructor(
    agent: ReturnType<typeof createProfileAgent> = createProfileAgent(),
  ) {
    this.#agent = agent;
  }

  async execute(action: ProposedAction): Promise<{ gain: number }> {
    if (isGatedKind(action.kind)) {
      throw new Error(`profile agent never runs gated action ${action.kind}`);
    }
    await this.#agent.invoke({
      messages: [
        { role: "user", content: `${action.what}\nBecause: ${action.because}` },
      ],
    });
    return { gain: 0 };
  }
}
