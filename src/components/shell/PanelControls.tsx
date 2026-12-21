"use client";

// Collapse and hide controls shared by both side panels, plus the slim rail a
// collapsed panel turns into and the edge button that brings a hidden one back.
import {
  EyeOffIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  PanelRightCloseIcon,
  PanelRightOpenIcon,
} from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { type PanelSide, setPanel, togglePanel } from "./panel-state";

const NAME: Record<PanelSide, string> = {
  left: "sidebar",
  right: "agent panel",
};
const SHORTCUT: Record<PanelSide, string> = { left: "B", right: "." };

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            variant="ghost"
            size="icon"
            aria-label={label}
            onClick={onClick}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Collapse to a rail, or hide completely. Sits in the panel's own header. */
export function PanelControls({ side }: { side: PanelSide }) {
  const Collapse = side === "left" ? PanelLeftCloseIcon : PanelRightCloseIcon;
  return (
    <div className="flex items-center gap-1">
      <IconButton
        label={`Collapse ${NAME[side]}`}
        onClick={() => setPanel(side, "collapsed")}
      >
        <Collapse aria-hidden />
      </IconButton>
      <IconButton
        label={`Hide ${NAME[side]} (Ctrl or Cmd + ${SHORTCUT[side]})`}
        onClick={() => setPanel(side, "hidden")}
      >
        <EyeOffIcon aria-hidden />
      </IconButton>
    </div>
  );
}

/** What a collapsed panel becomes: a slim rail you can open or hide. */
export function PanelRail({
  side,
  children,
}: {
  side: PanelSide;
  children?: React.ReactNode;
}) {
  const Open = side === "left" ? PanelLeftOpenIcon : PanelRightOpenIcon;
  return (
    <div
      className={`flex w-12 shrink-0 flex-col items-center gap-2 border-border py-3 ${
        side === "left" ? "border-r" : "border-l"
      }`}
    >
      <IconButton
        label={`Open ${NAME[side]}`}
        onClick={() => setPanel(side, "open")}
      >
        <Open aria-hidden />
      </IconButton>
      {children}
      <div className="mt-auto">
        <IconButton
          label={`Hide ${NAME[side]}`}
          onClick={() => setPanel(side, "hidden")}
        >
          <EyeOffIcon aria-hidden />
        </IconButton>
      </div>
    </div>
  );
}

/** Small button on the page edge that brings a hidden panel back. */
export function PanelReveal({ side }: { side: PanelSide }) {
  const Open = side === "left" ? PanelLeftOpenIcon : PanelRightOpenIcon;
  return (
    <div
      className={`absolute top-2 z-10 rounded-full border border-border bg-background ${side === "left" ? "left-2" : "right-2"}`}
    >
      <IconButton
        label={`Show ${NAME[side]} (Ctrl or Cmd + ${SHORTCUT[side]})`}
        onClick={() => setPanel(side, "open")}
      >
        <Open aria-hidden />
      </IconButton>
    </div>
  );
}

/** Ctrl or Cmd + B for the sidebar, Ctrl or Cmd + . for the agent panel. */
export function usePanelShortcuts(rightAvailable: boolean) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey) return;
      const key = event.key.toLowerCase();
      if (key === "b") {
        event.preventDefault();
        togglePanel("left");
      } else if (key === "." && rightAvailable) {
        event.preventDefault();
        togglePanel("right");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rightAvailable]);
}
