// How big the winning teams were: one split bar plus a legend.
import { UsersIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  TEAM_LABEL,
  type TeamBucket,
  teamSizes,
} from "../../../lib/insights.ts";
import { Panel } from "../Panel.tsx";
import type { TrendData } from "../types.ts";

const SHADE = {
  solo: "bg-primary",
  small: "bg-primary/60",
  large: "bg-primary/30",
} as const satisfies Record<TeamBucket, string>;
const FILL = {
  solo: "fill-primary",
  small: "fill-primary/60",
  large: "fill-primary/30",
} as const satisfies Record<TeamBucket, string>;
const W = 100;

export function TeamSize({ data }: { data: TrendData }) {
  const sizes = teamSizes(data.posts);
  if (!sizes) return null;
  const buckets = Object.keys(TEAM_LABEL) as TeamBucket[];
  const total = buckets.reduce((sum, b) => sum + sizes[b], 0);
  let x = 0;
  return (
    <Panel
      icon={<UsersIcon className="size-4" />}
      title="Who wins"
      caption={`${total} teams`}
    >
      <svg
        viewBox={`0 0 ${W} 10`}
        preserveAspectRatio="none"
        className="h-3 w-full overflow-hidden rounded-full"
        role="img"
        aria-label={buckets
          .map((b) => `${TEAM_LABEL[b]} ${sizes[b]}`)
          .join(", ")}
      >
        {buckets.map((b) => {
          const w = (sizes[b] / total) * W;
          const rect = (
            <rect
              key={b}
              x={x}
              y={0}
              width={w}
              height={10}
              className={FILL[b]}
            />
          );
          x += w;
          return rect;
        })}
      </svg>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {buckets.map((b) => (
          <li key={b} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", SHADE[b])} aria-hidden />
            <span className="text-muted-foreground">{TEAM_LABEL[b]}</span>
            <span className="font-semibold tabular-nums">{sizes[b]}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
