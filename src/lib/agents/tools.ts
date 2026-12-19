import { tool } from "langchain";
import { z } from "zod";
import type { ApprovalStore } from "../goal-loop/approvals.ts";
import type { ProposedAction } from "../goal-loop/types.ts";
import { assertConsumedApproval, GATED_KINDS } from "./gated.ts";

export const actionSchema = z.object({
  taskId: z.string().describe("Task the action belongs to, e.g. tsk_5Rt0"),
  what: z.string().describe("What will happen, in the owner's words"),
  because: z.string().describe("Why this action moves the Goal"),
  costCredits: z
    .number()
    .int()
    .nonnegative()
    .describe("Credit cost of the action"),
  amount: z
    .object({
      amount: z.number().int().describe("Minor units (pence)"),
      currency: z.string().regex(/^[A-Z]{3}$/),
    })
    .optional()
    .describe("Money involved, all in"),
});

export interface ActionToolDeps {
  approvals: ApprovalStore;
  spaceId: string;
  runId: string;
  /** Approval resolved by code for this call; the model never picks it. */
  approvalId?: string;
  /** Carries out an allowed action (writes the Output, records the Result). */
  perform: (action: ProposedAction) => Promise<{ outputId?: string }>;
}

const DESCRIPTIONS: Record<ProposedAction["kind"], string> = {
  draft: "Draft content or a plan; never spends, books or posts.",
  book: "Book a provider or slot; gated by the owner's Approval.",
  pay: "Pay a provider or boost; gated by the owner's Approval.",
  post: "Publish content; gated by the owner's Approval.",
  re_ask: "Ask the owner again about a changed action; gated.",
  activate: "Activate a skill or agent; gated by the owner's Approval.",
  accept:
    "Accept a job offer as a creator; gated by an Approval consumed once.",
};

/** One LangChain tool per action kind; gated tools claim a consumed Approval once. */
export function createActionTools(deps: ActionToolDeps) {
  const gate = {
    approvals: deps.approvals,
    spaceId: deps.spaceId,
    runId: deps.runId,
  };
  const kinds: ProposedAction["kind"][] = ["draft", ...GATED_KINDS];
  return kinds.map((kind) =>
    tool(
      async (input) => {
        const action: ProposedAction = {
          kind,
          taskId: input.taskId,
          what: input.what,
          because: input.because,
          costCredits: input.costCredits,
          ...(input.amount ? { amount: input.amount } : {}),
        };
        assertConsumedApproval(gate, action, deps.approvalId);
        const { outputId } = await deps.perform(action);
        return outputId ? `done:${outputId}` : "done";
      },
      { name: kind, description: DESCRIPTIONS[kind], schema: actionSchema },
    ),
  );
}
