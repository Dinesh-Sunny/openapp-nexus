"use client";

// Agentbase-style shell (board 4.S): nav sidebar + workspace + assistant thread.
// Built from the assistant-ui registry ThreadList, AssistantSidebar and Thread;
// restyled only through the tokens in globals.css.
import {
  AssistantRuntimeProvider,
  type ChatModelAdapter,
  useLocalRuntime,
} from "@assistant-ui/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AssistantSidebar } from "@/components/assistant-ui/elements/assistant-sidebar.aui";
import { ThreadList } from "@/components/assistant-ui/elements/thread-list.aui";
import { cn } from "@/lib/utils";

const SPACE_NAME = "Brew & Bloom";

const NAV_GROUPS = [
  {
    label: "Work",
    items: [
      { href: "/", label: "Profile" },
      { href: "/playbooks", label: "Playbooks" },
    ],
  },
] as const;

const SOON_GROUPS = [
  { label: "Work", items: ["Today", "Goals", "Tasks", "Results"] },
  {
    label: "What we know",
    items: ["Assets", "Accounts", "Memory", "Findings"],
  },
] as const;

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

function Sidebar({ pathname }: { pathname: string }) {
  return (
    <aside className="flex w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r border-line bg-ash/60 px-4 py-5">
      <div>
        <Link href="/" className="font-heading text-lg">
          Openapp
        </Link>
        <p className="mt-1 text-xs text-muted-foreground">
          {SPACE_NAME} · Business
        </p>
      </div>

      {NAV_GROUPS.map((group) => (
        <nav key={group.label} aria-label={group.label}>
          <p className="eyebrow text-muted-foreground">{group.label}</p>
          <ul className="mt-2 space-y-1">
            {group.items.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "block px-2 py-1.5 text-sm transition-colors",
                      active
                        ? "bg-secondary font-medium text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      ))}

      <div>
        <p className="eyebrow text-muted-foreground">Threads</p>
        <div className="mt-2 text-sm">
          <ThreadList />
        </div>
      </div>

      {SOON_GROUPS.map((group) => (
        <div key={group.label}>
          <p className="eyebrow text-muted-foreground">{group.label}</p>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground/60">
            {group.items.map((item) => (
              <li key={item} className="px-2 py-1">
                {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </aside>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const runtime = useLocalRuntime(shellAdapter);
  const title = PAGE_TITLES[pathname] ?? "Workspace";

  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <AssistantSidebar>
        <div className="flex min-h-svh w-full">
          <Sidebar pathname={pathname} />
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="border-b border-line px-6 py-3">
              <p className="label text-muted-foreground">
                {SPACE_NAME} › {title}
              </p>
            </header>
            <div className="min-w-0 flex-1">{children}</div>
          </div>
        </div>
      </AssistantSidebar>
    </AssistantRuntimeProvider>
  );
}
