// Small secondary label naming the Fireworks model that ran an agent step.
import { displayModel } from "@/lib/ai/models";
import { cn } from "@/lib/utils";

export function ModelBadge({
  model,
  label,
  className,
}: {
  model: string;
  label?: string;
  className?: string;
}) {
  return (
    <span
      title={model}
      className={cn("font-mono text-xs text-muted-foreground", className)}
    >
      {label ? `${label} ` : null}
      {displayModel(model)}
    </span>
  );
}
