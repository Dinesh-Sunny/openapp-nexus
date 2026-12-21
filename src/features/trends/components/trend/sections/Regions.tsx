// Where the wins happened, from the regions the posts state.
import { MapPinIcon } from "lucide-react";
import { regionCounts } from "../../../lib/insights.ts";
import { Panel } from "../Panel.tsx";
import type { TrendData } from "../types.ts";

export function Regions({ data }: { data: TrendData }) {
  const regions = regionCounts(data.posts);
  if (regions.length < 2) return null;
  return (
    <Panel
      icon={<MapPinIcon className="size-4" />}
      title="Where"
      caption={`${regions.length} places in the posts`}
    >
      <ul className="flex flex-wrap gap-1.5">
        {regions.map(({ region, count }) => (
          <li
            key={region}
            className="inline-flex items-center gap-1.5 rounded-full bg-muted/60 px-3 py-1 text-ui"
          >
            {region}
            <span className="text-muted-foreground tabular-nums">{count}</span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
