"use client";

import {
  AssistantRuntimeProvider,
  useAuiState,
  useLocalRuntime,
} from "@assistant-ui/react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
  MenuIcon,
  PanelLeftIcon,
  SparklesIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import {
  ThreadListItems,
  ThreadListRoot,
} from "@/components/assistant-ui/elements/thread-list.aui";
import {
  composerAttachmentAdapter,
  composerDictationAdapter,
  studioSuggestionAdapter,
} from "@/components/composer/adapters";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createGoalSteerAdapter } from "@/features/goal-plan/client";
import {
  createWorkroomAgentAdapter,
  useWorkroomRailGroups,
  useWorkroomStore,
  WorkroomHeader,
  WorkroomNav,
  WorkroomProvider,
  WorkroomRail,
  WorkroomSidePanel,
} from "@/features/workroom/client";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Schema } from "@/lib/api/index.ts";
import { SPACE_CHANGED_EVENT } from "@/lib/workspace-events";
// Agentbase shell (board 4.S): 288px sidebar with resizable divider, workspace
// with page content. Built from shadcn sidebar/resizable primitives and the
// assistant-ui runtime; restyled only through the tokens in globals.css.
import { AccountMenu } from "./AccountMenu";
import { BrandLogo } from "./BrandLogo";
import { MainAgentPanel, MainAgentRail } from "./MainAgentPanel";
import { ModeSwitch } from "./ModeSwitch";
import { modeForPath } from "./modes";
import { NavRail } from "./NavRail";
import { PanelControls, PanelReveal, usePanelShortcuts } from "./PanelControls";
import { setPanel, usePanel } from "./panel-state";
import { railGroups, SidebarNav, SidebarSettings } from "./SidebarNav";
import { createStudioAdapter } from "./studio-adapter";
import { ThemeToggle } from "./ThemeToggle";
import { WorkspaceProvider } from "./workspace-context";

function SidebarBody({
  pathname,
  onCollapse,
  goalId,
  mobile = false,
}: {
  pathname: string;
  onCollapse: () => void;
  mobile?: boolean;
  goalId: string | null;
}) {
  const router = useRouter();
  const hasThreads = useAuiState((s) => s.threads.threadIds.length > 0);
  const [recentsOpen, setRecentsOpen] = useState(true);

  const mode = modeForPath(pathname);

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      {/* Agentbase metrics: 40px control row, 32px brand row, 8px side gutter. */}
      <SidebarHeader className="gap-0 p-0">
        <div className="flex h-10 items-center justify-between px-2">
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-full"
              aria-label="Back"
              onClick={() => router.back()}
            >
              <ArrowLeftIcon aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-full"
              aria-label="Forward"
              onClick={() => router.forward()}
            >
              <ArrowRightIcon aria-hidden />
            </Button>
          </div>
          {mobile ? (
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-full"
              aria-label="Close navigation"
              onClick={onCollapse}
            >
              <PanelLeftIcon aria-hidden />
            </Button>
          ) : (
            <PanelControls side="left" />
          )}
        </div>
        <div className="flex items-center px-2 pt-3">
          <Link
            href="/"
            aria-label="Openapp home page"
            className="inline-flex h-8 items-center rounded-xl px-1 focus-ring"
          >
            <BrandLogo preload className="h-8" />
          </Link>
        </div>
        <div className="px-2 pt-5 pb-4">
          <ModeSwitch mode={mode} />
        </div>
      </SidebarHeader>

      <SidebarContent>
        {goalId ? (
          <WorkroomNav goalId={goalId} pathname={pathname} />
        ) : (
          <SidebarNav mode={mode} pathname={pathname} />
        )}

        {mode === "win" && hasThreads && !goalId ? (
          <>
            {/* History, aligned to the nav text (8px gutter + 10px item padding). */}
            <div className="mt-4 px-2">
              <Collapsible open={recentsOpen} onOpenChange={setRecentsOpen}>
                <CollapsibleTrigger className="flex h-7 items-center gap-1 px-2.5 text-ui text-muted-foreground motion-colors hover:text-foreground">
                  Recents
                  <ChevronDownIcon
                    className="motion-ui size-3.5 data-open:rotate-180"
                    aria-hidden
                  />
                </CollapsibleTrigger>
                <CollapsibleContent className="motion-fade mt-1 pb-3">
                  <ThreadListRoot className="gap-0.5">
                    <ThreadListItems />
                  </ThreadListRoot>
                </CollapsibleContent>
              </Collapsible>
            </div>
          </>
        ) : null}
        <SidebarSettings mode={mode} pathname={pathname} />
      </SidebarContent>

      <SidebarFooter className="@container mt-auto gap-2 border-t border-sidebar-border p-2">
        <ThemeToggle />
        <AccountMenu />
      </SidebarFooter>
    </div>
  );
}

function ShellRuntime({
  goalId,
  currentSpaceId,
  children,
}: {
  goalId: string | null;
  currentSpaceId: string | null;
  children: ReactNode;
}) {
  const store = useWorkroomStore();
  const runtime = useLocalRuntime(
    goalId && store
      ? createWorkroomAgentAdapter(
          goalId,
          store,
          () => window.location.pathname.split("/")[3] || "overview",
        )
      : goalId
        ? createGoalSteerAdapter(goalId)
        : createStudioAdapter(currentSpaceId),
    {
      adapters: {
        attachments: composerAttachmentAdapter,
        dictation: composerDictationAdapter,
        suggestion: studioSuggestionAdapter,
      },
    },
  );
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {children}
    </AssistantRuntimeProvider>
  );
}

function GoalRail({ goalId, pathname }: { goalId: string; pathname: string }) {
  const groups = useWorkroomRailGroups(goalId);
  return <NavRail pathname={pathname} groups={groups} />;
}

function MainRail({
  pathname,
  spaces,
  currentSpaceId,
}: {
  pathname: string;
  spaces: Schema<"Space">[];
  currentSpaceId: string | null;
}) {
  const isBusiness =
    spaces.find((space) => space.id === currentSpaceId)?.type === "business";
  const groups = railGroups(modeForPath(pathname), isBusiness);
  return <NavRail pathname={pathname} groups={groups} />;
}

export function AppShell({
  children,
  spaceName,
  currentSpaceId,
  spaces,
  profileModel,
}: {
  children: ReactNode;
  spaceName: string;
  currentSpaceId: string | null;
  spaces: Schema<"Space">[];
  profileModel: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  useEffect(() => {
    const refresh = () => router.refresh();
    window.addEventListener(SPACE_CHANGED_EVENT, refresh);
    return () => window.removeEventListener(SPACE_CHANGED_EVENT, refresh);
  }, [router]);
  const goalMatch = /^\/goals\/(?!new$)([^/]+)(?:\/[^/]+){0,2}$/.exec(pathname);
  const goalId = goalMatch?.[1] ?? null;
  const isMobile = useIsMobile();
  const left = usePanel("left");
  const right = usePanel("right");
  // The main agent sits on the right of every page; Goals use their Workroom
  // panel, and Studio home is the main agent's own full-width chat.
  const agentPanel = !goalId && pathname !== "/studio";
  usePanelShortcuts(Boolean(goalId) || agentPanel);
  const [mobileOpen, setMobileOpen] = useState(false);

  const shell = (
    <ShellRuntime
      key={`${goalId ? (currentSpaceId ?? "none") : "home"}:${goalId ?? "home"}`}
      goalId={goalId}
      currentSpaceId={currentSpaceId}
    >
      <TooltipProvider>
        <WorkspaceProvider
          value={{
            spaceId: currentSpaceId,
            spaceName,
            profileModel,
            spaces,
          }}
        >
          <SidebarProvider>
            {isMobile ? (
              <div className="flex h-svh w-full flex-col">
                <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    aria-label="Open navigation"
                    onClick={() => setMobileOpen(true)}
                  >
                    <MenuIcon aria-hidden />
                  </Button>
                  <Link href="/" aria-label="Openapp home page">
                    <BrandLogo className="h-9" />
                  </Link>
                </div>
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                  <SheetContent side="left" className="w-72 p-0">
                    <SheetHeader className="sr-only">
                      <SheetTitle>Navigation</SheetTitle>
                    </SheetHeader>
                    <SidebarBody
                      pathname={pathname}
                      onCollapse={() => setMobileOpen(false)}
                      mobile
                      goalId={goalId}
                    />
                  </SheetContent>
                </Sheet>
                <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
                {goalId && right === "open" ? (
                  <div className="h-80 shrink-0 border-t border-border">
                    <WorkroomSidePanel
                      controls={<PanelControls side="right" />}
                    />
                  </div>
                ) : null}
                {goalId && right === "collapsed" ? (
                  <div className="flex shrink-0 items-center gap-2 border-t border-border px-3 py-1">
                    <Button
                      variant="ghost"
                      className="min-h-11 flex-1 justify-start"
                      onClick={() => setPanel("right", "open")}
                    >
                      Main agent
                    </Button>
                    <Button
                      variant="ghost"
                      className="min-h-11"
                      onClick={() => setPanel("right", "hidden")}
                    >
                      Hide
                    </Button>
                  </div>
                ) : null}
                {agentPanel && right === "open" ? (
                  <div className="h-80 shrink-0 border-t border-border">
                    <MainAgentPanel
                      pathname={pathname}
                      controls={<PanelControls side="right" />}
                    />
                  </div>
                ) : null}
                {agentPanel && right !== "open" ? (
                  <div className="shrink-0 border-t border-border px-3 py-1">
                    <Button
                      variant="ghost"
                      className="min-h-11 w-full justify-start"
                      onClick={() => setPanel("right", "open")}
                    >
                      <SparklesIcon aria-hidden />
                      Ask the main agent
                    </Button>
                  </div>
                ) : null}
                {goalId && right === "hidden" ? (
                  <div className="relative">
                    <div className="absolute right-3 bottom-3">
                      <Button onClick={() => setPanel("right", "open")}>
                        Main agent
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex h-svh w-full">
                {/* Sidebar: open (288px), an icon rail (68px) or hidden; the width animates. */}
                <aside
                  aria-label="Sidebar"
                  className={`motion-panel relative h-svh shrink-0 overflow-hidden border-r bg-sidebar ${
                    left === "open"
                      ? "w-72 border-sidebar-border"
                      : left === "collapsed"
                        ? "w-17 border-sidebar-border"
                        : "w-0 border-transparent border-l-0 border-r-0"
                  }`}
                >
                  <div
                    inert={left !== "open"}
                    className={`motion-panel h-full w-72 ${left === "open" ? "opacity-100" : "opacity-0"}`}
                  >
                    <Sidebar collapsible="none" className="h-full w-full">
                      <SidebarBody
                        pathname={pathname}
                        onCollapse={() => setPanel("left", "collapsed")}
                        goalId={goalId}
                      />
                    </Sidebar>
                  </div>
                  <div
                    inert={left !== "collapsed"}
                    className={`motion-panel absolute inset-y-0 left-0 ${left === "collapsed" ? "opacity-100" : "opacity-0"}`}
                  >
                    {goalId ? (
                      <GoalRail goalId={goalId} pathname={pathname} />
                    ) : (
                      <MainRail
                        pathname={pathname}
                        spaces={spaces}
                        currentSpaceId={currentSpaceId}
                      />
                    )}
                  </div>
                </aside>
                <div className="@container relative flex h-svh min-w-0 flex-1 flex-col overflow-hidden">
                  {goalId ? (
                    <WorkroomHeader goalId={goalId} />
                  ) : left === "hidden" ? (
                    <PanelReveal side="left" />
                  ) : null}
                  <div className="@container min-h-0 flex-1 overflow-y-auto">
                    {children}
                  </div>
                </div>
                {goalId ? (
                  /* Agent panel: open (360px), an icon rail (68px) or hidden; the width animates. */
                  <aside
                    aria-label="Main agent panel"
                    className={`motion-panel relative h-svh shrink-0 overflow-hidden border-l ${
                      right === "open"
                        ? "w-90 border-border"
                        : right === "collapsed"
                          ? "w-17 border-border"
                          : "w-0 border-transparent border-l-0 border-r-0"
                    }`}
                  >
                    <div
                      inert={right !== "open"}
                      className={`motion-panel absolute inset-y-0 right-0 w-90 ${right === "open" ? "opacity-100" : "opacity-0"}`}
                    >
                      <WorkroomSidePanel
                        controls={<PanelControls side="right" />}
                      />
                    </div>
                    <div
                      inert={right !== "collapsed"}
                      className={`motion-panel absolute inset-y-0 right-0 ${right === "collapsed" ? "opacity-100" : "opacity-0"}`}
                    >
                      <WorkroomRail goalId={goalId} />
                    </div>
                  </aside>
                ) : null}
                {agentPanel ? (
                  <aside
                    aria-label="Main agent panel"
                    className={`motion-panel relative h-svh shrink-0 overflow-hidden border-l ${
                      right === "open"
                        ? "w-90 border-border"
                        : right === "collapsed"
                          ? "w-17 border-border"
                          : "w-0 border-transparent border-l-0 border-r-0"
                    }`}
                  >
                    <div
                      inert={right !== "open"}
                      className={`motion-panel absolute inset-y-0 right-0 w-90 ${right === "open" ? "opacity-100" : "opacity-0"}`}
                    >
                      <MainAgentPanel
                        pathname={pathname}
                        controls={<PanelControls side="right" />}
                      />
                    </div>
                    <div
                      inert={right !== "collapsed"}
                      className={`motion-panel absolute inset-y-0 right-0 ${right === "collapsed" ? "opacity-100" : "opacity-0"}`}
                    >
                      <MainAgentRail />
                    </div>
                  </aside>
                ) : null}
                {agentPanel && right === "hidden" ? (
                  <Button
                    className="fixed right-6 bottom-6 z-20 h-11 rounded-full px-4 shadow-sm"
                    onClick={() => setPanel("right", "open")}
                  >
                    <SparklesIcon aria-hidden />
                    Ask the main agent
                  </Button>
                ) : null}
              </div>
            )}
          </SidebarProvider>
        </WorkspaceProvider>
      </TooltipProvider>
    </ShellRuntime>
  );
  return goalId ? (
    <WorkroomProvider key={goalId} goalId={goalId}>
      {shell}
    </WorkroomProvider>
  ) : (
    shell
  );
}
