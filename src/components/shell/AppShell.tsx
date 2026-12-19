"use client";

// Agentbase shell (board 4.S): 288px sidebar with resizable divider, workspace
// with page content. Built from shadcn sidebar/resizable primitives and the
// assistant-ui runtime; restyled only through the tokens in globals.css.
import {
  AssistantRuntimeProvider,
  useAui,
  useAuiState,
  useLocalRuntime,
} from "@assistant-ui/react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  BarChart3Icon,
  BookOpenIcon,
  BrainIcon,
  BriefcaseIcon,
  CalendarDaysIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  FolderIcon,
  ListChecksIcon,
  MenuIcon,
  PanelLeftIcon,
  PlusIcon,
  SearchIcon,
  TargetIcon,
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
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
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  createGoalSteerAdapter,
  GoalSidePanel,
} from "@/features/goal-plan/client";
import { createOnboardingAdapter } from "@/features/onboarding/client";
import { SpaceSwitcher } from "@/features/spaces/client";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Schema } from "@/lib/api/index.ts";
import { SPACE_CHANGED_EVENT } from "@/lib/workspace-events";
import { WorkspaceProvider } from "./workspace-context";

const NAV_ITEMS = [
  { label: "Today", icon: CalendarDaysIcon },
  { label: "Goals", icon: TargetIcon, href: "/goals/new" },
  { label: "Playbooks", icon: BookOpenIcon, href: "/playbooks" },
  { label: "Tasks", icon: ListChecksIcon },
  { label: "Jobs", icon: BriefcaseIcon, href: "/jobs" },
  { label: "Results", icon: BarChart3Icon },
  { label: "What we know", icon: BrainIcon },
  { label: "Spaces", icon: FolderIcon, href: "/spaces" },
] as const;

function SidebarBody({
  pathname,
  onCollapse,
  spaces,
  currentSpaceId,
}: {
  pathname: string;
  onCollapse: () => void;
  spaces: Schema<"Space">[];
  currentSpaceId: string | null;
}) {
  const router = useRouter();
  const aui = useAui();
  const hasThreads = useAuiState((s) => s.threads.threadIds.length > 0);
  const [recentsOpen, setRecentsOpen] = useState(true);

  const newThread = () => {
    aui.threads.switchToNewThread();
    if (pathname !== "/studio") router.push("/studio");
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <SidebarHeader className="gap-3 p-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Back"
              onClick={() => router.back()}
            >
              <ArrowLeftIcon aria-hidden />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Forward"
              onClick={() => router.forward()}
            >
              <ArrowRightIcon aria-hidden />
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Collapse sidebar"
            onClick={onCollapse}
          >
            <PanelLeftIcon aria-hidden />
          </Button>
        </div>
        <div className="flex items-center justify-between px-2">
          <Link
            href="/studio"
            className="text-base font-semibold tracking-tight"
          >
            Openapp
          </Link>
          <span title="Search is coming with goals">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Search"
              aria-disabled="true"
              tabIndex={-1}
              className="pointer-events-none opacity-60"
            >
              <SearchIcon aria-hidden />
            </Button>
          </span>
        </div>
        <SpaceSwitcher spaces={spaces} currentSpaceId={currentSpaceId} />
        <Button
          variant="secondary"
          className="w-full justify-start gap-2 rounded-lg"
          onClick={newThread}
        >
          <PlusIcon aria-hidden />
          New Thread
        </Button>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="py-1">
          <SidebarMenu>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              if ("href" in item) {
                const active =
                  item.href === "/goals/new"
                    ? pathname.startsWith("/goals")
                    : item.href === "/spaces"
                      ? pathname.startsWith("/spaces")
                      : pathname === item.href;
                return (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      render={
                        <Link
                          href={item.href}
                          aria-current={active ? "page" : undefined}
                        />
                      }
                      isActive={active}
                    >
                      <Icon aria-hidden />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              }
              return (
                <SidebarMenuItem key={item.label}>
                  <span title={`${item.label} is coming soon`}>
                    <SidebarMenuButton
                      aria-disabled="true"
                      tabIndex={-1}
                      className="pointer-events-none opacity-50"
                    >
                      <Icon aria-hidden />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </span>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>

        <div className="mt-2 px-3">
          <Collapsible open={recentsOpen} onOpenChange={setRecentsOpen}>
            <CollapsibleTrigger className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground">
              Recents
              <ChevronDownIcon
                className="size-3.5 data-open:rotate-180"
                aria-hidden
              />
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2">
              {hasThreads ? (
                <ThreadListRoot className="gap-0.5">
                  <ThreadListItems />
                </ThreadListRoot>
              ) : (
                <p className="text-sm text-muted-foreground">No threads yet.</p>
              )}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </SidebarContent>

      <SidebarFooter className="mt-auto gap-3 border-t border-sidebar-border p-3">
        <div className="rounded-xl border border-sidebar-border bg-card p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-medium">Free during beta</p>
            <span className="font-mono text-xs text-muted-foreground">
              no card needed
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Nothing posts or spends without your yes.
          </p>
        </div>
        <div className="flex items-center gap-2 px-1">
          <Avatar className="size-7">
            <AvatarFallback>G</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm">Guest</p>
            <p className="truncate text-xs text-muted-foreground">Anonymous</p>
          </div>
          <ChevronsUpDownIcon
            className="size-4 text-muted-foreground"
            aria-hidden
          />
        </div>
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
  const runtime = useLocalRuntime(
    goalId
      ? createGoalSteerAdapter(goalId)
      : createOnboardingAdapter(currentSpaceId),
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
  const goalMatch = /^\/goals\/(?!new$)([^/]+)$/.exec(pathname);
  const goalId = goalMatch?.[1] ?? null;
  const isMobile = useIsMobile();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <ShellRuntime
      key={`${goalId ? (currentSpaceId ?? "none") : "home"}:${goalId ?? "home"}`}
      goalId={goalId}
      currentSpaceId={currentSpaceId}
    >
      <TooltipProvider>
        <WorkspaceProvider
          value={{ spaceId: currentSpaceId, spaceName, profileModel }}
        >
          <SidebarProvider className="[--sidebar-width:18rem]">
            {isMobile ? (
              <div className="flex h-svh w-full flex-col">
                <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Open navigation"
                    onClick={() => setMobileOpen(true)}
                  >
                    <MenuIcon aria-hidden />
                  </Button>
                  <Link href="/studio" className="text-sm font-semibold">
                    Openapp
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
                      spaces={spaces}
                      currentSpaceId={currentSpaceId}
                    />
                  </SheetContent>
                </Sheet>
                <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
                {goalId ? (
                  <div className="h-80 shrink-0 border-t border-border">
                    <GoalSidePanel goalId={goalId} />
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="flex h-svh w-full">
                {!sidebarOpen ? (
                  <div className="flex w-12 shrink-0 flex-col items-center border-r border-border py-3">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Open sidebar"
                      onClick={() => setSidebarOpen(true)}
                    >
                      <PanelLeftIcon aria-hidden />
                    </Button>
                  </div>
                ) : null}
                <ResizablePanelGroup orientation="horizontal" className="h-svh">
                  {sidebarOpen ? (
                    <>
                      <ResizablePanel
                        defaultSize={288}
                        minSize={232}
                        maxSize={380}
                      >
                        <Sidebar collapsible="none" className="h-full w-full">
                          <SidebarBody
                            pathname={pathname}
                            onCollapse={() => setSidebarOpen(false)}
                            spaces={spaces}
                            currentSpaceId={currentSpaceId}
                          />
                        </Sidebar>
                      </ResizablePanel>
                      <ResizableHandle withHandle />
                    </>
                  ) : null}
                  <ResizablePanel minSize={480}>
                    <div className="flex h-full min-w-0 flex-col overflow-hidden">
                      <div className="@container min-h-0 flex-1 overflow-y-auto">
                        {children}
                      </div>
                    </div>
                  </ResizablePanel>
                  {goalId ? (
                    <>
                      <ResizableHandle withHandle />
                      <ResizablePanel
                        defaultSize={360}
                        minSize={300}
                        maxSize={520}
                      >
                        <GoalSidePanel goalId={goalId} />
                      </ResizablePanel>
                    </>
                  ) : null}
                </ResizablePanelGroup>
              </div>
            )}
          </SidebarProvider>
        </WorkspaceProvider>
      </TooltipProvider>
    </ShellRuntime>
  );
}
