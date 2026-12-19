import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export const PLAN_STEPS = [
  { number: 1, label: "Read" },
  { number: 2, label: "Goal" },
  { number: 3, label: "Playbooks" },
  { number: 4, label: "Save" },
] as const;

export type PlanStep = (typeof PLAN_STEPS)[number]["number"];

/** Board 1.0/3.2 step rail: Read -> Goal -> Playbooks -> Save. */
export function StepRail({ current }: { current: PlanStep }) {
  return (
    <ol aria-label="Plan steps" className="flex flex-wrap items-center gap-2">
      {PLAN_STEPS.map((step) => {
        const done = step.number < current;
        const active = step.number === current;
        return (
          <li
            key={step.number}
            aria-current={active ? "step" : undefined}
            className={cn(
              "label flex items-center gap-1.5",
              active ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {done ? (
              <CheckIcon className="size-3.5" aria-hidden />
            ) : (
              <span className="font-mono">{step.number}</span>
            )}
            {step.label}
          </li>
        );
      })}
    </ol>
  );
}
