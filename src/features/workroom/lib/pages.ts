// Which pages a Workroom shows, derived from its sections: Overview always,
// one page per section kind the agent wrote, then Activity. Pure.
import type { BlockKind, Workroom } from "./kit.ts";

export type PageKind =
  | "overview"
  | "playbooks"
  | "flow"
  | "agents"
  | "runs"
  | "review"
  | "ideas"
  | "rules"
  | "money"
  | "knowledge"
  | "activity"
  | "section";
export type WorkroomPage = {
  slug: string;
  title: string;
  kind: PageKind;
  sectionId?: string;
  /** False for pages reached from the top header only (Review, Activity). */
  inNav?: boolean;
};

/** Pages listed in the sidebar; Review and Activity live in the header. */
export const navPages = (room: Workroom | null) =>
  workroomPages(room).filter((p) => p.inNav !== false);

const BY_KIND: Partial<
  Record<BlockKind, { slug: string; title: string; kind: PageKind }>
> = {
  playbooks: { slug: "playbooks", title: "Playbooks", kind: "playbooks" },
  tasks: { slug: "flow", title: "To-do list", kind: "flow" },
  agents: { slug: "agents", title: "Agents", kind: "agents" },
  ideas: { slug: "ideas", title: "Ideas", kind: "ideas" },
  rules: { slug: "rules", title: "Rules", kind: "rules" },
  money: { slug: "money", title: "Money", kind: "money" },
  knowledge: { slug: "knowledge", title: "Knowledge", kind: "knowledge" },
};

export function workroomPages(room: Workroom | null): WorkroomPage[] {
  const pages: WorkroomPage[] = [
    { slug: "", title: "Overview", kind: "overview" },
  ];
  const used = new Set<string>();
  for (const section of room?.sections ?? []) {
    // Playbooks are no longer picked by the owner (OOUX 20 Dec 2026): the
    // plan comes from what winning takes, so older Playbooks sections hide.
    if (
      section.kind === "decisions" ||
      section.kind === "progress" ||
      section.kind === "playbooks"
    )
      continue;
    const known = BY_KIND[section.kind];
    const slug =
      known && !used.has(known.slug) ? known.slug : `s-${section.id}`;
    used.add(slug);
    pages.push({
      slug,
      title: known && slug === known.slug ? known.title : section.title,
      kind: known && slug === known.slug ? known.kind : "section",
      sectionId: section.id,
    });
  }
  // The to-do list is backed by the real plan, so it always exists.
  if (!used.has("flow"))
    pages.splice(1, 0, { slug: "flow", title: "To-do list", kind: "flow" });
  // Agents and Runs show the real agent runs, so they always exist too.
  if (!used.has("agents")) {
    const at = pages.findIndex((p) => p.slug === "flow");
    pages.splice(at + 1, 0, {
      slug: "agents",
      title: "Agents",
      kind: "agents",
    });
  }
  const agentsAt = pages.findIndex((p) => p.slug === "agents");
  pages.splice(agentsAt + 1, 0, { slug: "runs", title: "Runs", kind: "runs" });
  // Review gathers everything waiting for the owner; it sits right after Overview.
  pages.splice(1, 0, {
    slug: "review",
    title: "Review",
    kind: "review",
    inNav: false,
  });
  pages.push({
    slug: "activity",
    title: "Activity",
    kind: "activity",
    inNav: false,
  });
  return pages;
}

export type NavGroupId = "plan" | "team" | "notes";

export const NAV_GROUP_LABEL: Record<NavGroupId, string> = {
  plan: "Plan",
  team: "Team",
  notes: "Notes",
};

const GROUP_OF: Partial<Record<PageKind, NavGroupId>> = {
  overview: "plan",
  flow: "plan",
  review: "plan",
  agents: "team",
  runs: "team",
  playbooks: "team",
};

/** Workroom pages in nav groups: Plan, Team, then what the agent wrote. */
export function groupNavPages(
  pages: WorkroomPage[],
): { id: NavGroupId; label: string; pages: WorkroomPage[] }[] {
  const order: NavGroupId[] = ["plan", "team", "notes"];
  return order
    .map((id) => ({
      id,
      label: NAV_GROUP_LABEL[id],
      pages: pages.filter((p) => (GROUP_OF[p.kind] ?? "notes") === id),
    }))
    .filter((g) => g.pages.length > 0);
}
