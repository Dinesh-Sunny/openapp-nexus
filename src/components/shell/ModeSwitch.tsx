"use client";

// Win / Get hired switch at the top of the sidebar. Each mode is a link to its
// home, so the switch works with the keyboard, new tabs and the back button.
import Link from "next/link";
import { cn } from "@/lib/utils";
import { MODE_ORDER, MODES, type Mode } from "./modes";

export function ModeSwitch({ mode }: { mode: Mode }) {
  return (
    <nav
      aria-label="Mode"
      className="grid grid-cols-2 gap-0.5 rounded-full bg-sidebar-accent p-0.5"
    >
      {MODE_ORDER.map((key) => {
        const active = key === mode;
        return (
          <Link
            key={key}
            href={MODES[key].home}
            aria-current={active ? "page" : undefined}
            className={cn(
              "motion-colors flex h-7 items-center justify-center rounded-full text-ui focus-ring",
              active
                ? "bg-primary font-medium text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {MODES[key].label}
          </Link>
        );
      })}
    </nav>
  );
}
