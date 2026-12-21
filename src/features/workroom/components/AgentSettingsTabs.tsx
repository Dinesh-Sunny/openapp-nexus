"use client";

// Approvals the owner agreed to, for earned autonomy. The agent's settings
// themselves live in AgentWorkspace (one section per part of the agent).
import { useEffect, useState } from "react";
import { client } from "@/lib/api/client";
import { useWorkroom } from "./WorkroomProvider.tsx";

/** Approvals the owner agreed to in this Space, for earned autonomy. */
export function useApprovedCount() {
  const spaceId = useWorkroom((s) => s.goal?.spaceId);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!spaceId) return;
    let cancelled = false;
    void Promise.all(
      (["approved", "consumed"] as const).map((status) =>
        client.GET("/approvals", { params: { query: { spaceId, status } } }),
      ),
    ).then((pages) => {
      if (cancelled) return;
      setCount(pages.reduce((n, p) => n + (p.data?.items.length ?? 0), 0));
    });
    return () => {
      cancelled = true;
    };
  }, [spaceId]);
  return count;
}
