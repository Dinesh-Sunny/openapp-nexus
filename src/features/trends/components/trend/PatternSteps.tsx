// What winners did: each pattern with how many win posts back it.
import { SparklesIcon } from "lucide-react";
import { Panel } from "./Panel.tsx";
import type { TrendData } from "./types.ts";

export function PatternSteps({ data }: { data: TrendData }) {
  const { patterns, patternEvidence } = data.trend;
  if (patterns.length === 0) return null;
  const backing = new Map(
    (patternEvidence ?? []).map((e) => [e.pattern, e.postIds.length]),
  );
  return (
    <Panel
      icon={<SparklesIcon className="size-4" />}
      title="What winners did"
      caption="Patterns seen again and again in the win posts"
    >
      <ol className="motion-stagger flex flex-col gap-3">
        {patterns.map((pattern, index) => (
          <li key={pattern} className="flex gap-3">
            <span
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
              aria-hidden
            >
              {index + 1}
            </span>
            <div className="flex flex-col gap-0.5 pt-0.5">
              <p className="text-sm leading-snug">{pattern}</p>
              {backing.get(pattern) ? (
                <p className="text-xs text-muted-foreground">
                  Seen in {backing.get(pattern)} win posts
                </p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
