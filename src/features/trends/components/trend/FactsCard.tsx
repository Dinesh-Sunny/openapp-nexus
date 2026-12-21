// At-a-glance facts and tags for the side rail.
import { InfoIcon } from "lucide-react";
import Link from "next/link";
import { formatMoney } from "@/lib/money.ts";
import { FORMAT_LABEL } from "../../lib/facets.ts";
import { Panel } from "./Panel.tsx";
import type { TrendData } from "./types.ts";

export function FactsCard({
  data,
  hideRegions = false,
}: {
  data: TrendData;
  hideRegions?: boolean;
}) {
  const { trend } = data;
  const rows = [
    trend.audiences?.length ? ["Who won", trend.audiences.join(", ")] : null,
    trend.formats?.length
      ? ["Where", trend.formats.map((f) => FORMAT_LABEL[f]).join(", ")]
      : null,
    !hideRegions && trend.regions?.length
      ? ["Regions", trend.regions.join(", ")]
      : null,
    trend.typicalCost
      ? ["Typical cost to start", formatMoney(trend.typicalCost)]
      : null,
  ].filter((row): row is [string, string] => Boolean(row));
  if (rows.length === 0 && !trend.tags?.length) return null;
  return (
    <Panel icon={<InfoIcon className="size-4" />} title="At a glance">
      {rows.length > 0 ? (
        <dl className="flex flex-col gap-3 text-sm">
          {rows.map(([term, value]) => (
            <div key={term} className="flex flex-col gap-0.5">
              <dt className="text-xs text-muted-foreground">{term}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {trend.tags?.length ? (
        <ul className="flex flex-wrap gap-1.5" aria-label="Tags">
          {trend.tags.map((tag) => (
            <li key={tag}>
              <Link
                href={`/trends?tag=${encodeURIComponent(tag)}`}
                className="motion-colors inline-flex h-7 items-center rounded-full border border-border px-3 text-ui hover:bg-muted focus-ring"
              >
                #{tag}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </Panel>
  );
}
