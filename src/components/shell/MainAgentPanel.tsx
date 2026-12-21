"use client";

import { AssistantRuntimeProvider, useLocalRuntime } from "@assistant-ui/react";
// The main agent beside every page that is not a Goal (Goals have their own
// Workroom panel). It runs the platform agent: reads events, trends, fit,
// Goals and Tasks, answers with rows, and offers buttons the owner taps.
import {
  ChevronsLeftIcon,
  PanelRightOpenIcon,
  SparklesIcon,
} from "lucide-react";
import { type ReactNode, useMemo } from "react";
import {
  AnswerCard,
  ASSISTANT_TOOL,
  createAssistantAdapter,
} from "@/features/assistant/client";
import { GoalThread } from "@/features/goal-plan/client";
import { setPanel } from "./panel-state";

const PAGE_HINT: { prefix: string; name: string; intro: string }[] = [
  {
    prefix: "/trends",
    name: "Explore",
    intro:
      "Ask about any event or trend here, like “Which of these close this month and suit a solo developer?”, or tell me what you want to win and I'll set up a Goal.",
  },
  {
    prefix: "/opportunities",
    name: "Opportunity",
    intro:
      "Ask what this one needs, whether you qualify, or how people won it before. Say “go for it” and I'll set up a Goal.",
  },
  {
    prefix: "/fit",
    name: "Profile",
    intro:
      "Tell me about you or what to skip, like “I'm in London, team of 2, no crypto”. I'll explain why something is or isn't a fit.",
  },
  {
    prefix: "/goals",
    name: "Goals",
    intro:
      "Ask how your Goals are going, or start a new one in your own words.",
  },
  {
    prefix: "/connections",
    name: "Connections",
    intro: "Ask which accounts your agents need, and why.",
  },
];

function hintFor(pathname: string) {
  return (
    PAGE_HINT.find((h) => pathname.startsWith(h.prefix)) ?? {
      name: "",
      intro:
        "Ask anything, or tell me what you want to win and I'll find it and set up a Goal.",
    }
  );
}

export function MainAgentPanel({
  pathname,
  controls,
}: {
  pathname: string;
  /** Collapse and hide buttons from the shell. */
  controls?: ReactNode;
}) {
  const hint = hintFor(pathname);
  return (
    <aside
      aria-label="Main agent"
      className="flex h-full min-h-0 flex-col bg-background"
    >
      <div className="flex min-h-13 items-center justify-between gap-2 border-b border-border p-2 pl-4">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="text-sm font-medium">Main agent</span>
          {hint.name ? (
            <span className="truncate text-xs text-muted-foreground">
              on {hint.name}
            </span>
          ) : null}
        </span>
        {controls}
      </div>
      <PanelThread intro={hint.intro} />
    </aside>
  );
}

const TOOLS = { [ASSISTANT_TOOL]: AnswerCard };
const STARTERS = [
  "Which events can I win this month?",
  "Show earning streams I could start",
  "How are my goals going?",
  "What fits my Profile best right now?",
];
const FOLLOW_UPS = ["Show me more", "Which is easiest?", "Start a Goal for it"];

/** Its own runtime: the platform agent, separate from the Studio thread. */
function PanelThread({ intro }: { intro: string }) {
  const adapter = useMemo(() => createAssistantAdapter(), []);
  const runtime = useLocalRuntime(adapter);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <GoalThread
        tools={TOOLS}
        title="Main agent"
        intro={intro}
        placeholder="Ask or tell the main agent anything"
        starters={STARTERS}
        followUps={FOLLOW_UPS}
      />
    </AssistantRuntimeProvider>
  );
}

const ITEM =
  "motion-colors focus-ring relative flex size-11 items-center justify-center rounded-xl text-muted-foreground hover:bg-sidebar-accent hover:text-foreground";

/** The panel folded to a thin rail: open it, or jump straight to chat. */
export function MainAgentRail() {
  return (
    <nav
      aria-label="Main agent (collapsed)"
      className="group/rail flex h-full w-17 flex-col items-center gap-1 py-3"
    >
      <button
        type="button"
        aria-label="Open the agent panel (Ctrl or Cmd + .)"
        title="Open the agent panel (Ctrl or Cmd + .)"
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
      <button
        type="button"
        aria-label="Chat with the main agent"
        title="Chat with the main agent"
        onClick={() => setPanel("right", "open")}
        className={ITEM}
      >
        <SparklesIcon className="size-4" aria-hidden />
      </button>
    </nav>
  );
}
