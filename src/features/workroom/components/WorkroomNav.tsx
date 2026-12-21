"use client";

// The sidebar inside a Goal: the same shell nav pieces, with this Workroom's
// own pages (written by its main agent) instead of the app's main nav.
import {
  ActivityIcon,
  ArrowLeftIcon,
  AudioWaveformIcon,
  BookOpenIcon,
  BotIcon,
  FileTextIcon,
  InboxIcon,
  LayoutDashboardIcon,
  LightbulbIcon,
  ListChecksIcon,
  ShieldCheckIcon,
  WalletIcon,
} from "lucide-react";
import Link from "next/link";
import { Group, type NavItem, NavLink } from "@/components/shell/SidebarNav";
import { Skeleton } from "@/components/ui/skeleton";
import { groupNavPages, navPages, type PageKind } from "../lib/pages.ts";
import { useWorkroom } from "./WorkroomProvider.tsx";

const ICON: Record<PageKind, NavItem["icon"]> = {
  overview: LayoutDashboardIcon,
  playbooks: BookOpenIcon,
  flow: ListChecksIcon,
  agents: BotIcon,
  runs: AudioWaveformIcon,
  review: InboxIcon,
  ideas: LightbulbIcon,
  rules: ShieldCheckIcon,
  money: WalletIcon,
  knowledge: FileTextIcon,
  activity: ActivityIcon,
  section: FileTextIcon,
};

export function WorkroomNav({
  goalId,
  pathname,
}: {
  goalId: string;
  pathname: string;
}) {
  const room = useWorkroom((s) => s.room);
  const phase = useWorkroom((s) => s.phase);
  const base = `/goals/${goalId}`;
  return (
    <div className="motion-stagger flex flex-col gap-4">
      <div className="flex flex-col gap-2 px-2">
        <Link
          href="/goals"
          className="motion-colors focus-ring flex h-8 items-center gap-2 rounded-xl px-2.5 text-ui text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" aria-hidden />
          All goals
        </Link>
      </div>
      {phase === "ready" ? (
        groupNavPages(navPages(room)).map((group) => (
          <Group key={group.id} label={group.label}>
            {group.pages.map((page) => (
              <NavLink
                key={page.slug}
                pathname={pathname}
                item={{
                  label: page.title,
                  icon: ICON[page.kind],
                  href: page.slug ? `${base}/${page.slug}` : base,
                  exact: !page.slug,
                }}
              />
            ))}
          </Group>
        ))
      ) : (
        <Group label="Workroom">
          <div
            className="flex flex-col gap-1 px-2.5"
            role="status"
            aria-label="The agent is writing your Workroom"
          >
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-6 w-1/2" />
          </div>
        </Group>
      )}
    </div>
  );
}

/** Icon-rail groups for a Goal (collapsed sidebar): back, then its pages by group. */
export function useWorkroomRailGroups(
  goalId: string,
): { label: string; items: NavItem[] }[] {
  const room = useWorkroom((s) => s.room);
  const base = `/goals/${goalId}`;
  return [
    {
      label: "Goals",
      items: [
        {
          label: "All goals",
          icon: ArrowLeftIcon,
          href: "/goals",
          exact: true,
        },
      ],
    },
    ...groupNavPages(navPages(room)).map((group) => ({
      label: group.label,
      items: group.pages.map((page) => ({
        label: page.title,
        icon: ICON[page.kind],
        href: page.slug ? `${base}/${page.slug}` : base,
        exact: !page.slug,
      })),
    })),
  ];
}
