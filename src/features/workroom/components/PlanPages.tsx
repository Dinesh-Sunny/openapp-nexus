"use client";

// The plan's budget approval as a Workroom decision (canvas V2Approval):
// Tasks and Approvals come from the planner through usePlan, decisions go
// through the shared ApprovalSheet.
import { useState } from "react";
import {
  ApprovalSheet,
  creditsLabel,
  usePlan,
} from "@/features/goal-plan/client";
import type { Item } from "../lib/kit.ts";

/** The plan's approval as the first decision, so Overview leads with it. */
export function useApprovalDecision(goalId: string) {
  const plan = usePlan(goalId);
  const [open, setOpen] = useState(false);
  const approval = plan.pendingApproval;
  const decision: Item | null = approval
    ? {
        id: `approval_${approval.id}`,
        title: approval.what,
        because:
          approval.why?.slice(0, 120) ??
          "Nothing runs or spends until you approve",
        detail: `Cost: ${creditsLabel(approval.costCredits ?? plan.totalCredits)} · ${approval.ifDeclined ? `If declined: ${approval.ifDeclined}` : "You can decline"}`,
        action: "Review and approve",
      }
    : null;
  const sheet = (
    <ApprovalSheet
      open={open}
      onOpenChange={setOpen}
      latestApproval={plan.latestApproval}
      tasks={plan.tasks}
      totalCredits={plan.totalCredits}
      busy={plan.busy}
      actionError={plan.actionError}
      decide={async (a, d) => {
        const done = await plan.decide(a, d);
        if (done === "approve") setOpen(false);
      }}
    />
  );
  return { plan, decision, openSheet: () => setOpen(true), sheet };
}
