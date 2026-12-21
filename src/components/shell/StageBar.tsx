// Where a screen sits in its mode's four stages (Discover, Pick, Plan, Do or
// Find, Accept, Do, Get paid). Pages render it with their own stage index.
import { CheckIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { MODES, type Mode } from "./modes";

export function StageBar({ mode, current }: { mode: Mode; current: number }) {
  const stages = MODES[mode].stages;
  return (
    <ol
      aria-label="Stage"
      className="flex flex-wrap items-center gap-1 text-ui"
    >
      {stages.map((stage, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={stage}
            aria-current={active ? "step" : undefined}
            className={cn(
              "flex h-7 items-center gap-1.5 rounded-full pr-3 pl-1",
              active
                ? "bg-primary font-medium text-primary-foreground"
                : done
                  ? "text-foreground"
                  : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-5 items-center justify-center rounded-full text-xs",
                active ? "bg-primary-foreground text-primary" : "bg-muted",
              )}
              aria-hidden
            >
              {done ? <CheckIcon className="size-3" /> : index + 1}
            </span>
            {stage}
            {done ? <span className="sr-only">(done)</span> : null}
          </li>
        );
      })}
    </ol>
  );
}
