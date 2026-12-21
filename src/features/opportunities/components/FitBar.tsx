// How well an Opportunity fits you, as a bar and a number.
import { Progress } from "@/components/ui/progress";

export function FitBar({ percent }: { percent: number }) {
  return (
    <div className="flex items-center gap-2">
      <Progress
        value={percent}
        className="w-20"
        aria-label={`${percent}% fit`}
      />
      <span className="text-ui text-muted-foreground tabular-nums">
        {percent}%
      </span>
    </div>
  );
}
