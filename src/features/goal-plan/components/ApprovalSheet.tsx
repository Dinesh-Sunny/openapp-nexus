"use client";

// The fixed approval sheet (canvas V2Approval): what, why, cost breakdown,
// what happens if declined, then Decline or Approve. Shared by the Workroom
// and the Plan and budget board.
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  LoaderIcon,
} from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Schema } from "@/lib/api/index.ts";
import { approvalKindLabel } from "../schema.ts";

type Task = Schema<"Task">;
type Approval = Schema<"Approval">;

export const APPROVAL_STATUS_LABEL: Record<Approval["status"], string> = {
  waiting_for_you: "Waiting for you",
  approved: "Approved",
  declined: "Declined",
  expired: "Expired",
  voided: "Voided",
  consumed: "Approved and consumed",
};

export function approvalBadgeVariant(
  status: Approval["status"],
): "default" | "secondary" | "outline" | "destructive" {
  if (status === "waiting_for_you") return "default";
  if (status === "consumed" || status === "approved") return "secondary";
  if (status === "voided" || status === "expired") return "destructive";
  return "outline";
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function creditsLabel(credits: number): string {
  return `${credits} ${credits === 1 ? "credit" : "credits"}`;
}

function breakdownFor(approval: Approval, fallback: number): number {
  return approval.costCredits ?? fallback;
}

export function ApprovalSheet({
  open,
  onOpenChange,
  latestApproval,
  tasks,
  totalCredits,
  busy,
  actionError,
  decide,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  latestApproval: Approval | null;
  tasks: readonly Task[];
  totalCredits: number;
  busy: "approve" | "decline" | null;
  actionError: string | null;
  decide: (
    approval: Approval,
    decision: "approve" | "decline",
  ) => Promise<unknown>;
}) {
  const breakdownTotal = latestApproval?.costCredits ?? totalCredits;
  const setSheetOpen = onOpenChange;
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 overflow-y-auto sm:max-w-md"
      >
        <SheetHeader>
          <p className="label text-muted-foreground">Budget approval</p>
          <SheetTitle>
            {latestApproval ? latestApproval.what : "Approve this budget?"}
          </SheetTitle>
          <SheetDescription>
            {latestApproval?.why ??
              "Nothing runs or spends until you approve this budget."}
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-4 px-4">
          {latestApproval ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={approvalBadgeVariant(latestApproval.status)}>
                  {APPROVAL_STATUS_LABEL[latestApproval.status]}
                </Badge>
                <span className="font-mono text-xs text-muted-foreground">
                  {approvalKindLabel(latestApproval.kind)} · expires{" "}
                  {formatDate(latestApproval.expiresAt)}
                </span>
              </div>

              <div>
                <p className="label text-muted-foreground">Cost breakdown</p>
                <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
                  {tasks.map((task) => (
                    <li
                      key={task.id}
                      className="flex items-start justify-between gap-3 px-3 py-2 text-sm"
                    >
                      <span className="min-w-0">{task.title}</span>
                      <span className="font-mono text-muted-foreground">
                        {task.estimatedCredits ?? 0}
                      </span>
                    </li>
                  ))}
                  <li className="flex items-center justify-between gap-3 px-3 py-2 text-sm font-medium">
                    <span>Total</span>
                    <span className="font-mono">
                      {creditsLabel(breakdownTotal)}
                    </span>
                  </li>
                </ul>
              </div>

              {latestApproval.ifDeclined ? (
                <p className="text-sm text-muted-foreground">
                  If declined: {latestApproval.ifDeclined}
                </p>
              ) : null}

              {actionError ? (
                <Alert variant="destructive">
                  <AlertCircleIcon aria-hidden />
                  <AlertTitle>We couldn&apos;t record that</AlertTitle>
                  <AlertDescription>{actionError}</AlertDescription>
                </Alert>
              ) : null}

              {latestApproval.status === "consumed" ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckIcon className="size-4" aria-hidden />
                  Budget approved and consumed once. Tasks are queued and no
                  further approval is needed.
                </p>
              ) : null}
            </>
          ) : (
            <p className="text-sm text-muted-foreground">
              There is no budget waiting for you right now.
            </p>
          )}
        </div>

        <SheetFooter>
          {latestApproval ? (
            <>
              <Button
                type="button"
                variant="outline"
                className="rounded-full"
                disabled={
                  busy !== null || latestApproval.status !== "waiting_for_you"
                }
                onClick={() => void decide(latestApproval, "decline")}
              >
                {busy === "decline" ? (
                  <LoaderIcon className="animate-spin" aria-hidden />
                ) : null}
                Decline
              </Button>
              <Button
                type="button"
                className="rounded-full px-4"
                disabled={
                  busy !== null || latestApproval.status !== "waiting_for_you"
                }
                onClick={() => void decide(latestApproval, "approve")}
              >
                {busy === "approve" ? (
                  <LoaderIcon className="animate-spin" aria-hidden />
                ) : latestApproval.status === "consumed" ? (
                  <CheckIcon aria-hidden />
                ) : (
                  <ArrowRightIcon aria-hidden />
                )}
                {latestApproval.status === "consumed"
                  ? "Budget approved"
                  : `Approve budget · ${creditsLabel(breakdownFor(latestApproval, totalCredits))}`}
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="secondary"
              className="rounded-full"
              onClick={() => setSheetOpen(false)}
            >
              Close
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
