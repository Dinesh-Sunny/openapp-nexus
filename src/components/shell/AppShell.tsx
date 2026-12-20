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
  HomeIcon,
  ListChecksIcon,
  MenuIcon,
  PanelLeftIcon,
  PlusIcon,
  SearchIcon,
  TargetIcon,
} from "lucide-react";
import Image from "next/image";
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
import { cn } from "@/lib/utils";
import { SPACE_CHANGED_EVENT } from "@/lib/workspace-events";
import { WorkspaceProvider } from "./workspace-context";

/** Agentbase nav item: 32px tall, 10px side padding, 13px text, 14px radius. */
const NAV_ITEM = "motion-colors h-8 gap-2 rounded-xl px-2.5 text-ui";

const NAV_ITEMS = [
  { label: "Studio", icon: HomeIcon, href: "/studio" },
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

  const navActive = (href: string) =>
    href === "/goals/new"
      ? pathname.startsWith("/goals")
      : href === "/spaces"
        ? pathname.startsWith("/spaces")
        : pathname === href;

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
          <Button
            variant="ghost"
            size="icon-sm"
            className="rounded-full"
            aria-label="Collapse sidebar"
            onClick={onCollapse}
          >
            <PanelLeftIcon aria-hidden />
          </Button>
        </div>
        <div className="flex items-center justify-between px-2 pt-2">
          <Link
            href="/studio"
            aria-label="Openapp Studio"
            className="inline-flex h-8 items-center rounded-xl px-1 focus-ring"
          >
            <Image
              src="/brand/openapp-logo-dark.svg"
              alt="Openapp"
              width={706}
              height={204}
              preload
              className="h-8 w-auto"
            />
          </Link>
          <span title="Search is coming with goals">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Search"
              aria-disabled="true"
              tabIndex={-1}
              className="pointer-events-none rounded-full opacity-60"
            >
              <SearchIcon aria-hidden />
            </Button>
          </span>
        </div>
        <div className="px-2 pt-1 pb-2">
          <SpaceSwitcher
            spaces={spaces}
            currentSpaceId={currentSpaceId}
            variant="plain"
          />
        </div>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup className="px-2 py-0">
          <SidebarMenu className="motion-stagger gap-0.5">
            <SidebarMenuItem>
              <SidebarMenuButton onClick={newThread} className={NAV_ITEM}>
                <PlusIcon aria-hidden />
                <span>New thread</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              if ("href" in item) {
                const active = navActive(item.href);
                return (
                  <SidebarMenuItem key={item.label}>
                    <SidebarMenuButton
                      className={NAV_ITEM}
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
                      className={cn(NAV_ITEM, "pointer-events-none opacity-50")}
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
              {hasThreads ? (
                <ThreadListRoot className="gap-0.5">
                  <ThreadListItems />
                </ThreadListRoot>
              ) : (
                <p className="px-2.5 text-ui text-muted-foreground">
                  No threads yet.
                </p>
              )}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </SidebarContent>

      <SidebarFooter className="mt-auto border-t border-sidebar-border p-2">
        <div className="flex h-9 items-center gap-2 rounded-2xl pr-2.5 pl-2">
          <Avatar className="size-5">
            <AvatarFallback className="text-xs">G</AvatarFallback>
          </Avatar>
          <p className="min-w-0 flex-1 truncate text-sm">
            Guest
            <span className="text-muted-foreground"> · Anonymous</span>
          </p>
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
                    aria-label="Open navigation"
                    onClick={() => setMobileOpen(true)}
                  >
                    <MenuIcon aria-hidden />
                  </Button>
                  <Link href="/studio" aria-label="Openapp Studio">
                    <Image
                      src="/brand/openapp-logo-dark.svg"
                      alt="Openapp"
                      width={706}
                      height={204}
                      className="h-9 w-auto"
                    />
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
