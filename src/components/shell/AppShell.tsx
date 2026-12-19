"use client";

// Agentbase-style shell (board 4.S): nav sidebar + workspace + assistant thread.
// Built from the assistant-ui registry ThreadList/Thread and the vendored
// resizable primitives; restyled only through the tokens in globals.css.
import {
  AssistantRuntimeProvider,
  type ChatModelAdapter,
  useLocalRuntime,
} from "@assistant-ui/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";
import { Thread } from "@/components/assistant-ui/elements/thread.aui";
import { ThreadList } from "@/components/assistant-ui/elements/thread-list.aui";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { cn } from "@/lib/utils";

const NAV_GROUPS: readonly {
  label: string;
  items: readonly { label: string; href?: string }[];
}[] = [
  {
    label: "Work",
    items: [
      { label: "Today" },
      { label: "Goals" },
      { label: "Playbooks", href: "/playbooks" },
      { label: "Tasks" },
      { label: "Results" },
    ],
  },
  {
    label: "What we know",
    items: [
      { label: "Profile", href: "/" },
      { label: "Assets" },
      { label: "Accounts" },
      { label: "Memory" },
      { label: "Findings" },
    ],
  },
];

const PAGE_TITLES: Record<string, string> = {
  "/": "Profile",
  "/playbooks": "Playbooks",
};

// Shell placeholder: the ask bar answers with guidance only until the agent
// runtime lands, so it never pretends to do work.
const shellAdapter: ChatModelAdapter = {
  async *run({ messages }) {
    const last = messages.at(-1);
    const text =
      last?.role === "user"
        ? "The ask bar is a shell placeholder for now. Paste a link on Profile to read your business, or open Playbooks to pick a sourced play. Your messages stay in this thread list."
        : "";
    yield { content: [{ type: "text", text }] };
  },
};

function useIsMobile(): boolean {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(max-width: 767px)");
    const update = () => setMobile(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return mobile;
}

function Sidebar({ pathname }: { pathname: string }) {
  return (
    <aside className="hidden w-56 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line bg-ash/60 px-4 py-5 md:flex">
      <div>
        <Link href="/" className="font-heading text-lg">
          Openapp
        </Link>
        <p className="mt-1 text-xs text-muted-foreground">Business</p>
      </div>

      {NAV_GROUPS.map((group) => (
        <nav key={group.label} aria-label={group.label}>
          <p className="eyebrow text-muted-foreground">{group.label}</p>
          <ul className="mt-2 space-y-1">
            {group.items.map((item) =>
              item.href ? (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className={cn(
                      "block px-2 py-1.5 text-sm transition-colors",
                      pathname === item.href
                        ? "bg-secondary font-medium text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              ) : (
                <li
                  key={item.label}
                  className="px-2 py-1.5 text-sm text-muted-foreground/60"
                >
                  {item.label}
                </li>
              ),
            )}
          </ul>
        </nav>
      ))}

      <div>
        <p className="eyebrow text-muted-foreground">Threads</p>
        <div className="mt-2 text-sm">
          <ThreadList />
        </div>
      </div>
    </aside>
  );
}

function Workspace({
  pathname,
  title,
  children,
}: {
  pathname: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex h-full min-h-svh w-full min-w-0">
      <Sidebar pathname={pathname} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="border-b border-line px-4 py-3 md:px-6">
          <p className="label text-muted-foreground">{title}</p>
        </header>
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

export function AppShell({
  children,
  spaceName,
}: {
  children: ReactNode;
  spaceName: string;
}) {
  const pathname = usePathname();
  const runtime = useLocalRuntime(shellAdapter);
  const mobile = useIsMobile();
  const title = `${spaceName} › ${PAGE_TITLES[pathname] ?? "Workspace"}`;

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      {mobile ? (
        <div className="flex min-h-svh flex-col">
          <Workspace pathname={pathname} title={title}>
            {children}
          </Workspace>
          <section aria-label="Assistant" className="h-96 border-t border-line">
            <Thread />
          </section>
        </div>
      ) : (
        <ResizablePanelGroup orientation="horizontal" className="min-h-svh">
          <ResizablePanel defaultSize={72} minSize={50}>
            <Workspace pathname={pathname} title={title}>
              {children}
            </Workspace>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel
            defaultSize={28}
            minSize={22}
            className="flex flex-col"
          >
            <div className="h-svh">
              <Thread />
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      )}
    </AssistantRuntimeProvider>
  );
}
