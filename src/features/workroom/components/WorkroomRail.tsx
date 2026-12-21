"use client";

// The collapsed agent panel (mirror of the sidebar rail, as in Fireworks
// Nexus): a 68px icon rail on the right. Chat and Do open the panel on that
// tab; Review and Activity show their counts; the agent mark turns into an
// expand button on hover.
import {
  ChevronsLeftIcon,
  EyeOffIcon,
  ListPlusIcon,
  PanelRightOpenIcon,
  SparklesIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactElement, ReactNode } from "react";
import { openRight, setPanel } from "@/components/shell/panel-state";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useWorkroom } from "./WorkroomProvider.tsx";

function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children as ReactElement} />
      <TooltipContent side="left">{label}</TooltipContent>
    </Tooltip>
  );
}

const ITEM =
  "motion-colors focus-ring relative flex size-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground";

export function WorkroomRail({ goalId }: { goalId: string }) {
  const pathname = usePathname();
  const _waiting = useWorkroom(
    (s) =>
      s.room?.sections
        .find((x) => x.kind === "decisions")
        ?.items.filter((i) => i.status !== "done").length ?? 0,
  );
  const _activity = useWorkroom((s) => s.activity.length);
  const _base = `/goals/${goalId}`;
  const _linkClass = (href: string) =>
    `${ITEM} ${pathname === href ? "bg-sidebar-accent text-sidebar-accent-foreground" : ""}`;
  return (
    <nav
      aria-label="Main agent (collapsed)"
      className="group/rail flex h-full w-17 flex-col items-center gap-1 py-3"
    >
      <Tip label="Open the agent panel (Ctrl or Cmd + .)">
        <button
          type="button"
          aria-label="Open agent panel"
          onClick={() => setPanel("right", "open")}
          className={`${ITEM} mb-3`}
        >
          <PanelRightOpenIcon
            aria-hidden
            className="motion-ui size-4 group-hover/rail:opacity-0 group-focus-within/rail:opacity-0"
          />
          <ChevronsLeftIcon
            aria-hidden
            className="motion-ui absolute size-4 opacity-0 group-hover/rail:opacity-100 group-focus-within/rail:opacity-100"
          />
        </button>
      </Tip>
      <Tip label="Chat with the main agent">
        <button
          type="button"
          aria-label="Chat with the main agent"
          onClick={() => openRight("chat")}
          className={ITEM}
        >
          <SparklesIcon className="size-4" aria-hidden />
        </button>
      </Tip>
      <Tip label="Do: add a rule, Task, idea or limit">
        <button
          type="button"
          aria-label="Do: quick actions"
          onClick={() => openRight("do")}
          className={ITEM}
        >
          <ListPlusIcon className="size-4" aria-hidden />
        </button>
      </Tip>
      <div className="mt-auto border-t border-sidebar-border pt-2">
        <Tip label="Hide agent panel">
          <button
            type="button"
            aria-label="Hide agent panel"
            onClick={() => setPanel("right", "hidden")}
            className={ITEM}
          >
            <EyeOffIcon className="size-4" aria-hidden />
          </button>
        </Tip>
      </div>
    </nav>
  );
}
