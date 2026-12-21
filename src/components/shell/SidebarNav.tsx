"use client";

// Sidebar navigation, organised by what the person can do right now:
// - Main: Home, Explore and Profile (plus "Your business" only when the Space is one).
// - Your goals: each active goal by name, shown only once goals exist.
// - Library: Playbooks and Agents and people.
// - Settings (bottom): Connections and Spaces.
// Get hired mode has its own short list. Nothing empty or irrelevant is shown.
import {
  BriefcaseIcon,
  CoinsIcon,
  CompassIcon,
  FolderIcon,
  HomeIcon,
  MessageCircleIcon,
  PlugIcon,
  SearchIcon,
  StoreIcon,
  TargetIcon,
  TerminalSquareIcon,
  UserRoundIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useApi } from "@/hooks/use-api";
import { client } from "@/lib/api/client";
import type { Mode } from "./modes";
import { useWorkspace } from "./workspace-context";

/** Agentbase nav item: 32px tall, 10px side padding, 13px text, 14px radius. */
export const NAV_ITEM = "motion-colors h-8 gap-2 rounded-xl px-2.5 text-ui";

export type NavItem = {
  label: string;
  icon: typeof HomeIcon;
  href: string;
  /** Other path prefixes that belong to this item (e.g. a Trend's opportunities). */
  also?: readonly string[];
  /** Active only on this exact path (a mode home that prefixes others). */
  exact?: boolean;
};

const MAIN = {
  win: [
    { label: "Home", icon: HomeIcon, href: "/studio" },
    {
      label: "Explore",
      icon: CompassIcon,
      href: "/trends",
      also: ["/opportunities"],
    },
    { label: "Profile", icon: UserRoundIcon, href: "/fit" },
  ],
  get_hired: [
    { label: "Home", icon: HomeIcon, href: "/get-hired", exact: true },
    { label: "Find jobs", icon: SearchIcon, href: "/get-hired/jobs" },
    { label: "My jobs", icon: BriefcaseIcon, href: "/jobs" },
    { label: "Hire people", icon: UsersIcon, href: "/get-hired/people" },
    {
      label: "Messages",
      icon: MessageCircleIcon,
      href: "/get-hired/messages",
    },
    { label: "Earnings", icon: WalletIcon, href: "/get-hired/earnings" },
  ],
} as const satisfies Record<Mode, readonly NavItem[]>;

const BUSINESS_ITEM: NavItem = {
  label: "Your business",
  icon: StoreIcon,
  href: "/business",
};

const LIBRARY: readonly NavItem[] = [
  { label: "Agents and people", icon: UsersIcon, href: "/people" },
];

const SETTINGS: readonly NavItem[] = [
  { label: "Connections", icon: PlugIcon, href: "/connections" },
  { label: "Use in AI tools", icon: TerminalSquareIcon, href: "/connect" },
  { label: "Spaces", icon: FolderIcon, href: "/spaces" },
  { label: "Plans and credits", icon: CoinsIcon, href: "/pricing" },
];

export function isActive(pathname: string, item: NavItem): boolean {
  if (item.exact) return pathname === item.href;
  return [item.href, ...(item.also ?? [])].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function NavLink({
  item,
  pathname,
}: {
  item: NavItem;
  pathname: string;
}) {
  const Icon = item.icon;
  const active = isActive(pathname, item);
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        className={NAV_ITEM}
        isActive={active}
        render={
          <Link
            href={item.href as Route}
            aria-current={active ? "page" : undefined}
          />
        }
      >
        <Icon aria-hidden />
        <span>{item.label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function Group({
  label,
  action,
  children,
}: {
  label?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <SidebarGroup className="px-2 py-0">
      {label ? (
        <SidebarGroupLabel className="flex h-7 items-center justify-between px-2.5 text-ui">
          {label}
          {action}
        </SidebarGroupLabel>
      ) : null}
      <SidebarMenu className="gap-0.5">{children}</SidebarMenu>
    </SidebarGroup>
  );
}

/** Active goals of the current Space, by name. Hidden until there is one. */
function YourGoals({ pathname }: { pathname: string }) {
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
  const items = goals.phase === "done" ? (goals.data.items ?? []) : [];
  if (items.length === 0) return null;
  return (
    <Group
      label="Your goals"
      action={
        <Link
          href="/goals"
          className="motion-colors rounded-md px-1 text-xs hover:text-foreground focus-ring"
        >
          All
        </Link>
      }
    >
      {items.slice(0, 5).map((goal) => (
        <NavLink
          key={goal.id}
          pathname={pathname}
          item={{
            label: goal.title,
            icon: TargetIcon,
            href: `/goals/${goal.id}`,
          }}
        />
      ))}
    </Group>
  );
}

export function SidebarNav({
  mode,
  pathname,
}: {
  mode: Mode;
  pathname: string;
}) {
  const { spaceId, spaces } = useWorkspace();
  const isBusiness =
    spaces.find((space) => space.id === spaceId)?.type === "business";
  const main: readonly NavItem[] =
    mode === "win" && isBusiness ? [...MAIN.win, BUSINESS_ITEM] : MAIN[mode];

  return (
    <div className="motion-stagger flex flex-col gap-4">
      <Group>
        {main.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
      </Group>
      {mode === "win" ? (
        <>
          <YourGoals pathname={pathname} />
          <Group label="Library">
            {LIBRARY.map((item) => (
              <NavLink key={item.href} item={item} pathname={pathname} />
            ))}
          </Group>
        </>
      ) : null}
    </div>
  );
}

/** Settings sit last (most-used first): what agents may use, and your Spaces. */
export function SidebarSettings({
  mode,
  pathname,
}: {
  mode: Mode;
  pathname: string;
}) {
  if (mode !== "win") return null;
  return (
    <div className="mt-auto pt-4">
      <Group>
        {SETTINGS.map((item) => (
          <NavLink key={item.href} item={item} pathname={pathname} />
        ))}
      </Group>
    </div>
  );
}

/** Icon-rail groups (collapsed sidebar): the same destinations and groups, no labels. */
export function railGroups(
  mode: Mode,
  isBusiness: boolean,
): { label: string; items: readonly NavItem[] }[] {
  const main: readonly NavItem[] =
    mode === "win" && isBusiness ? [...MAIN.win, BUSINESS_ITEM] : MAIN[mode];
  if (mode !== "win") return [{ label: "Get hired", items: main }];
  return [
    { label: "Main", items: main },
    {
      label: "Your goals",
      items: [{ label: "Your goals", icon: TargetIcon, href: "/goals" }],
    },
    { label: "Library", items: LIBRARY },
    { label: "Settings", items: SETTINGS },
  ];
}
