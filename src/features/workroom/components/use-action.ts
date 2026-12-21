"use client";

// Where a Workroom decision's button takes the owner: Connections, Overview
// (what winning takes) or the to-do list, read from the decision's own words.
import { useRouter } from "next/navigation";
import type { Item } from "../lib/kit.ts";
import { workroomPages } from "../lib/pages.ts";
import { useWorkroom } from "./WorkroomProvider.tsx";

export function useAction(goalId: string) {
  const router = useRouter();
  const room = useWorkroom((s) => s.room);
  return (item: Item) => {
    const text = `${item.action ?? ""} ${item.title}`;
    if (/connect/i.test(text)) return router.push("/connections");
    if (/playbook|way to win|winning takes|criteri/i.test(text))
      return router.push(`/goals/${goalId}`);
    const page = workroomPages(room).find((p) =>
      /task|plan|flow|to-do/i.test(text) ? p.kind === "flow" : false,
    );
    if (page) router.push(`/goals/${goalId}/${page.slug}`);
  };
}
