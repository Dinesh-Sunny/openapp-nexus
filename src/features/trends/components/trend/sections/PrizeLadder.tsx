// Spread of what people won: every prize as a dot on one scale, with the
// lowest, typical (median) and highest marked.
import { TrophyIcon } from "lucide-react";
import { formatMoney } from "@/lib/money.ts";
import { prizeSpread } from "../../../lib/insights.ts";
import { Panel } from "../Panel.tsx";
import type { TrendData } from "../types.ts";

const W = 300;

export function PrizeLadder({
  data,
  title = "Prize ladder",
}: {
  data: TrendData;
  title?: string;
}) {
  const spread = prizeSpread(data.posts);
  if (!spread) return null;
  const range = spread.max - spread.min || 1;
  const x = (v: number) => 8 + ((v - spread.min) / range) * (W - 16);
  const money = (amount: number) =>
    formatMoney({ amount, currency: spread.currency }, { compact: true });
  return (
    <Panel
      icon={<TrophyIcon className="size-4" />}
      title={title}
      caption={`${spread.values.length} stated`}
    >
      <svg
        viewBox={`0 0 ${W} 40`}
        className="h-10 w-full"
        role="img"
        aria-label={`From ${money(spread.min)} to ${money(spread.max)}, typical ${money(spread.median)}`}
      >
        <line
          x1={8}
          x2={W - 8}
          y1={20}
          y2={20}
          strokeWidth={4}
          strokeLinecap="round"
          className="stroke-muted"
        />
        {spread.values.map((v, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: values can repeat.
          <circle key={i} cx={x(v)} cy={12} r={5} className="fill-primary/50" />
        ))}
        <circle
          cx={x(spread.median)}
          cy={20}
          r={8}
          className="fill-highlight"
        />
      </svg>
      <dl className="flex justify-between gap-2">
        <div>
          <dt className="text-xs text-muted-foreground">Lowest</dt>
          <dd className="text-sm font-semibold tabular-nums">
            {money(spread.min)}
          </dd>
        </div>
        <div className="text-center">
          <dt className="text-xs text-muted-foreground">Typical</dt>
          <dd className="text-sm font-semibold text-highlight tabular-nums">
            {money(spread.median)}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-xs text-muted-foreground">Highest</dt>
          <dd className="text-sm font-semibold tabular-nums">
            {money(spread.max)}
          </dd>
        </div>
      </dl>
    </Panel>
  );
}
