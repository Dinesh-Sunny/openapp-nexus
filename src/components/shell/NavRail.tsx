"use client";

// The collapsed sidebar (as in Fireworks Nexus): a 68px icon rail. Every
// destination stays one click away with its name on hover; the logo turns
// into an expand button when the pointer is on the rail.
import { ChevronsRightIcon, EyeOffIcon } from "lucide-react";
import type { Route } from "next";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { AccountMenu } from "./AccountMenu";
import { setPanel } from "./panel-state";
import { isActive, type NavItem } from "./SidebarNav";

/** One group of rail icons; groups are split by a thin line. */
export type RailGroup = { label: string; items: readonly NavItem[] };

import { ThemeToggle } from "./ThemeToggle";

function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children as React.ReactElement} />
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  );
}

function RailLink({ item, pathname }: { item: NavItem; pathname: string }) {
  const Icon = item.icon;
  const active = isActive(pathname, item);
  return (
    <Tip label={item.label}>
      <Link
        href={item.href as Route}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={`motion-colors focus-ring flex size-11 items-center justify-center rounded-xl ${
          active
            ? "nav-active"
            : "text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        }`}
      >
        <Icon className="size-4" aria-hidden />
      </Link>
    </Tip>
  );
}

/** Shows soft fades at the top or bottom when there is more to scroll. */
function useScrollEdges() {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ top: false, bottom: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () =>
      setEdges({
        top: el.scrollTop > 2,
        bottom: el.scrollTop + el.clientHeight < el.scrollHeight - 2,
      });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    for (const child of Array.from(el.children)) observer.observe(child);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);
  return { ref, edges };
}

export function NavRail({
  pathname,
  groups,
}: {
  pathname: string;
  groups: readonly RailGroup[];
}) {
  const { ref, edges } = useScrollEdges();
  const shown = groups.filter((g) => g.items.length > 0);
  return (
    <nav
      aria-label="Main (collapsed)"
      className="group/rail flex h-full w-17 flex-col items-center py-3"
    >
      <Tip label="Open sidebar (Ctrl or Cmd + B)">
        <button
          type="button"
          aria-label="Open sidebar"
          onClick={() => setPanel("left", "open")}
          className="motion-colors focus-ring relative mb-2 flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-sidebar-accent"
        >
          <Image
            src="/brand/openapp-icon.svg"
            alt=""
            width={24}
            height={24}
            className="motion-ui size-8 group-hover/rail:opacity-0 group-focus-within/rail:opacity-0"
          />
          <ChevronsRightIcon
            aria-hidden
            className="motion-ui absolute size-4 opacity-0 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100"
          />
        </button>
      </Tip>
      <div className="flex min-h-0 w-full flex-1 flex-col">
        <div
          ref={ref}
          className={`motion-colors no-scrollbar flex min-h-0 flex-1 flex-col items-center overflow-y-auto overscroll-contain border-y ${
            edges.top ? "border-t-sidebar-border" : "border-t-transparent"
          } ${edges.bottom ? "border-b-sidebar-border" : "border-b-transparent"}`}
        >
          {shown.map((group, index) => (
            <ul
              key={group.label}
              aria-label={group.label}
              className={`flex w-full flex-col items-center gap-1 ${
                index > 0 ? "mt-2 border-t border-sidebar-border pt-2" : ""
              }`}
            >
              {group.items.map((item) => (
                <li key={item.href}>
                  <RailLink item={item} pathname={pathname} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-center gap-1 pt-2">
        <ThemeToggle compact />
        <AccountMenu compact />
        <Tip label="Hide sidebar">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Hide sidebar"
            className="size-11 rounded-xl text-muted-foreground"
            onClick={() => setPanel("left", "hidden")}
          >
            <EyeOffIcon aria-hidden />
          </Button>
        </Tip>
      </div>
    </nav>
  );
}
