"use client";
// Which events already have a Goal in this Space: opportunityId -> Goal.
// Event pages and Explore rows use it to show "Your Goal" instead of
// starting a second Goal for the same event.
import { useMemo } from "react";
import { useWorkspace } from "@/components/shell/workspace-context";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import type { Schema } from "@/lib/api/index.ts";

export function useGoalLinks(): Map<string, Schema<"Goal">> {
  const { spaceId } = useWorkspace();
  const goals = useApi(
    () =>
      spaceId
        ? client.GET("/goals", {
            params: { query: { spaceId, status: "planned,running,paused" } },
          })
        : Promise.resolve({ data: { items: [] } }),
    [spaceId],
    "",
  );
  return useMemo(() => {
    const map = new Map<string, Schema<"Goal">>();
    if (goals.phase !== "done") return map;
    for (const g of goals.data.items ?? [])
      if (g.opportunityId && !map.has(g.opportunityId))
        map.set(g.opportunityId, g);
    return map;
  }, [goals]);
}
