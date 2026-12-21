// Wins per week over the last 12 weeks, from the win posts' dates.
import { ActivityIcon } from "lucide-react";
import { weeklyWins } from "../../lib/insights.ts";
import { Panel } from "./Panel.tsx";
import type { TrendData } from "./types.ts";

const WEEKS = 12;
const HEIGHT = 48;
const BAR = 14;
const GAP = 8;

export function WinsOverTime({ data }: { data: TrendData }) {
  const counts = weeklyWins(data.posts, WEEKS);
  const total = counts.reduce((sum, n) => sum + n, 0);
  if (total === 0) return null;
  const max = Math.max(...counts, 1);
  const width = WEEKS * BAR + (WEEKS - 1) * GAP;
  return (
    <Panel
      icon={<ActivityIcon className="size-4" />}
      title="Weekly wins"
      caption={`${total} total`}
    >
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        className="h-12 w-full"
        role="img"
        aria-label={`Wins per week, oldest first: ${counts.join(", ")}`}
        preserveAspectRatio="none"
      >
        {counts.map((count, index) => {
          const h = count === 0 ? 3 : Math.max(6, (count / max) * HEIGHT);
          return (
            <rect
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed weekly slots.
              key={index}
              x={index * (BAR + GAP)}
              y={HEIGHT - h}
              width={BAR}
              height={h}
              rx={4}
              className={
                index === WEEKS - 1
                  ? "fill-primary"
                  : count
                    ? "fill-primary/40"
                    : "fill-muted"
              }
            />
          );
        })}
      </svg>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>12 weeks ago</span>
        <span>This week</span>
      </div>
    </Panel>
  );
}
