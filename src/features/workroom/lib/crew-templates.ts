// Template crew by event type: jobs, skills, apps and memory for the five
// agents on a Goal. Pure, so the setup screen can preview the team and the
// server can fall back to it when the model is off.
import type { Schema } from "../../../lib/api/index.ts";
import { BASE_TOOLS, defaultAgent } from "./agent-settings.ts";

type Opportunity = Schema<"Opportunity">;
type Agent = Schema<"WorkroomAgent">;

export const CREW = ["Planner", "Scout", "Ideator", "Creator", "Checker"];

export type Kind =
  | "data"
  | "hackathon"
  | "grant"
  | "award"
  | "tender"
  | "creator_payout"
  | "newsletter"
  | "bounty"
  | "gig"
  | "affiliate"
  | "other";

export function eventKind(opp: Opportunity | undefined): Kind {
  if (!opp) return "other";
  // Earning streams carry their own kind (note 134).
  if (opp.stream && opp.stream.streamKind !== "other")
    return opp.stream.streamKind;
  const text =
    `${opp.title} ${opp.host} ${opp.category ?? ""} ${opp.subcategory ?? ""} ${(opp.tags ?? []).join(" ")} ${opp.sourceUrl}`.toLowerCase();
  if (/kaggle|leaderboard|dataset|benchmark|competition/.test(text))
    return "data";
  if (/hackathon|devpost|build|buildathon|hack\b/.test(text))
    return "hackathon";
  if (/tender|procurement|purchasing system|framework/.test(text))
    return "tender";
  if (/award|prize|recognition|scholarship|fellowship/.test(text))
    return "award";
  if (/grant|fund|funding/.test(text)) return "grant";
  return "other";
}

/** Apps an event's entries usually go through, by type and source. */
export function appsFor(kind: Kind, opp: Opportunity | undefined): string[] {
  const url = opp?.sourceUrl ?? "";
  const apps = new Set<string>();
  if (/kaggle\.com/.test(url) || kind === "data") apps.add("Kaggle");
  if (/devpost\.com/.test(url)) apps.add("Devpost");
  if (kind === "data" || kind === "hackathon") apps.add("GitHub");
  if (kind === "grant" || kind === "tender" || kind === "award")
    apps.add("Google Drive");
  if (opp?.stream) {
    const p = opp.stream.platform;
    if (/^x$|twitter/i.test(p)) apps.add("X");
    else if (/youtube/i.test(p)) apps.add("YouTube");
    else if (/github|algora|opire|gitcoin/i.test(p)) {
      apps.add("GitHub");
      if (/algora/i.test(p)) apps.add("Algora");
    } else apps.add(p);
  }
  return [...apps];
}

const TEMPLATES: Record<
  Kind,
  Record<string, { job: string; skills: string[] }>
> = {
  data: {
    Planner: {
      job: "Turns what winning takes into Tasks and a credit budget",
      skills: [
        "Break the competition into milestones",
        "Plan around the final submission deadline",
      ],
    },
    Scout: {
      job: "Reads the competition rules, data and evaluation metric",
      skills: [
        "Read competition rules and timeline",
        "Find the evaluation metric and submission format",
        "Study top public notebooks and past winners",
      ],
    },
    Ideator: {
      job: "Designs the approach that scores best on the metric",
      skills: [
        "Design a baseline, then improvements",
        "Pick models and methods that fit the metric",
        "Plan experiments within the time you have",
      ],
    },
    Creator: {
      job: "Builds the solution and the submission file",
      skills: [
        "Write and run Python for the task",
        "Produce the submission file in the exact format",
        "Keep the code reproducible in a repo",
      ],
    },
    Checker: {
      job: "Verifies scores, format and rules before you submit",
      skills: [
        "Validate the submission format",
        "Check results against the evaluation metric",
        "Check the entry against every rule",
      ],
    },
  },
  hackathon: {
    Planner: {
      job: "Turns the judging criteria into Tasks and a credit budget",
      skills: [
        "Plan a build that fits the time",
        "Order work by judging weight",
      ],
    },
    Scout: {
      job: "Reads the rules, tracks, judging criteria and past winners",
      skills: [
        "Read hackathon rules and tracks",
        "Find judging criteria and required deliverables",
        "Study past winning projects",
      ],
    },
    Ideator: {
      job: "Finds the idea that scores highest with these judges",
      skills: [
        "Generate ideas that fit the track",
        "Score ideas against judging criteria",
        "Plan a demo that shows the value fast",
      ],
    },
    Creator: {
      job: "Builds the project, demo and write-up",
      skills: [
        "Build a working prototype",
        "Write the project description",
        "Script and plan the demo video",
      ],
    },
    Checker: {
      job: "Checks every deliverable against the rules before you submit",
      skills: [
        "Check required deliverables are complete",
        "Check the entry against every rule",
        "Review the demo and write-up for clarity",
      ],
    },
  },
  grant: {
    Planner: {
      job: "Turns the funder's criteria into Tasks and a credit budget",
      skills: [
        "Plan the application around the deadline",
        "Order sections by scoring weight",
      ],
    },
    Scout: {
      job: "Reads the call, eligibility and scoring criteria",
      skills: [
        "Read the funding call and eligibility",
        "Find scoring criteria and required documents",
        "Study previously funded projects",
      ],
    },
    Ideator: {
      job: "Shapes the project so it fits what the funder scores",
      skills: [
        "Frame the project for the funder's aims",
        "Draft impact and outcomes",
        "Plan a realistic budget outline",
      ],
    },
    Creator: {
      job: "Drafts the application and supporting documents",
      skills: [
        "Draft each application section",
        "Prepare supporting documents",
        "Keep within word limits",
      ],
    },
    Checker: {
      job: "Checks eligibility, completeness and limits before you submit",
      skills: [
        "Check eligibility against the call",
        "Check every required document is there",
        "Check word limits and formats",
      ],
    },
  },
  award: {
    Planner: {
      job: "Turns the award criteria into Tasks and a credit budget",
      skills: ["Plan the nomination around the deadline"],
    },
    Scout: {
      job: "Reads the criteria, eligibility and past winners",
      skills: [
        "Read award criteria and eligibility",
        "Study past winners",
        "Find what evidence judges want",
      ],
    },
    Ideator: {
      job: "Picks the story and evidence that fit the criteria best",
      skills: [
        "Choose the strongest achievements",
        "Map evidence to each criterion",
      ],
    },
    Creator: {
      job: "Drafts the entry and gathers the evidence",
      skills: ["Draft the entry or nomination", "Gather proof and references"],
    },
    Checker: {
      job: "Checks the entry against the criteria before you submit",
      skills: [
        "Check every criterion is answered",
        "Check eligibility and limits",
      ],
    },
  },
  tender: {
    Planner: {
      job: "Turns the tender requirements into Tasks and a credit budget",
      skills: ["Plan the bid around the deadline"],
    },
    Scout: {
      job: "Reads the tender, lots, eligibility and award criteria",
      skills: [
        "Read tender documents and lots",
        "Find mandatory requirements and award criteria",
        "Check who is allowed to bid",
      ],
    },
    Ideator: {
      job: "Shapes the bid around the award criteria",
      skills: ["Plan the technical approach", "Plan the price approach"],
    },
    Creator: {
      job: "Drafts the bid documents",
      skills: ["Draft the technical response", "Prepare required forms"],
    },
    Checker: {
      job: "Checks mandatory requirements before you submit",
      skills: [
        "Check every mandatory requirement",
        "Check formats and page limits",
      ],
    },
  },
  creator_payout: {
    Planner: {
      job: "Sets a weekly posting rhythm and tracks you to the payout thresholds",
      skills: [
        "Plan a weekly content calendar",
        "Track followers and impressions against the thresholds",
      ],
    },
    Scout: {
      job: "Finds what your target readers engage with this week",
      skills: [
        "Spot rising topics in your niche",
        "Study top posts and why they worked",
        "Read the platform's payout and originality rules",
      ],
    },
    Ideator: {
      job: "Turns your expertise into post ideas in your own voice",
      skills: [
        "Pull ideas from your notes and work",
        "Write hooks that fit the platform",
      ],
    },
    Creator: {
      job: "Drafts posts and threads for you to edit and publish yourself",
      skills: [
        "Draft posts and threads",
        "Edit to your voice and length",
        "Never posts, likes or follows for you",
      ],
    },
    Checker: {
      job: "Checks each draft is original and within the platform's rules",
      skills: [
        "Originality and copying check",
        "AI disclosure where the platform asks",
        "Best time to post",
      ],
    },
  },
  newsletter: {
    Planner: {
      job: "Plans the issue schedule and growth targets",
      skills: ["Plan a send schedule", "Track opens and subscribers"],
    },
    Scout: {
      job: "Finds sponsor offers and Boosts that fit your readers",
      skills: ["Match ad offers to your audience", "Read the ad network rules"],
    },
    Ideator: {
      job: "Plans each issue's topics and angles",
      skills: ["Pick issue topics", "Write subject lines"],
    },
    Creator: {
      job: "Drafts the issue for you to approve and send",
      skills: ["Draft the issue", "Place the chosen ads"],
    },
    Checker: {
      job: "Checks ad labels, links and claims before you send",
      skills: ["Ad label check", "Link and claim check"],
    },
  },
  bounty: {
    Planner: {
      job: "Picks bounties you can finish and plans the work",
      skills: ["Size the work", "Plan around review time"],
    },
    Scout: {
      job: "Finds fresh bounties in your stack with few competitors",
      skills: [
        "Search open bounties by language",
        "Check how many people already tried",
        "Read the claim rules",
      ],
    },
    Ideator: {
      job: "Reads the issue and the codebase and proposes the fix",
      skills: ["Read the repo", "Propose an approach"],
    },
    Creator: {
      job: "Writes and tests the fix on a branch for you to open as a PR",
      skills: ["Write the fix", "Write tests", "Draft the PR description"],
    },
    Checker: {
      job: "Runs the tests and checks the maintainer's rules",
      skills: ["Run the test suite", "Check contribution guidelines"],
    },
  },
  gig: {
    Planner: {
      job: "Plans which gigs to go for and your delivery time",
      skills: ["Plan orders and delivery dates"],
    },
    Scout: {
      job: "Finds gigs and buyer requests you can win",
      skills: ["Search gigs by skill", "Read the platform's AI-use rules"],
    },
    Ideator: {
      job: "Finds the angle that wins the buyer",
      skills: ["Read the brief", "Find the winning angle"],
    },
    Creator: {
      job: "Drafts proposals and the delivery for you to send",
      skills: ["Draft proposals", "Draft the delivery"],
    },
    Checker: {
      job: "Checks the delivery meets the brief",
      skills: ["Brief checklist", "Quality check"],
    },
  },
  affiliate: {
    Planner: {
      job: "Plans content around programs that fit your audience",
      skills: ["Plan a content schedule", "Track clicks and sales"],
    },
    Scout: {
      job: "Finds affiliate programs that fit what you already recommend",
      skills: ["Compare commission and cookie terms", "Read program rules"],
    },
    Ideator: {
      job: "Finds honest angles: reviews, comparisons, how-tos",
      skills: ["Pick review and comparison topics"],
    },
    Creator: {
      job: "Drafts clearly disclosed posts for you to publish",
      skills: ["Draft disclosed posts", "Add tracked links"],
    },
    Checker: {
      job: "Checks every post is labelled as an ad and every claim is true",
      skills: ["#ad label check (ASA/CMA)", "Claim check"],
    },
  },
  other: {
    Planner: {
      job: "Turns what winning takes into Tasks and a credit budget",
      skills: ["Plan around the deadline"],
    },
    Scout: {
      job: "Reads the official page and finds what winning takes",
      skills: ["Read the official rules", "Find criteria and deadlines"],
    },
    Ideator: {
      job: "Finds the best way to win this one",
      skills: ["Generate and compare approaches"],
    },
    Creator: { job: "Makes the entry", skills: ["Draft the entry"] },
    Checker: {
      job: "Checks the entry against the rules before you submit",
      skills: ["Check the entry against every rule"],
    },
  },
};

export function memoryFor(opp: Opportunity | undefined): Agent["memory"] {
  if (!opp) return [];
  const at = new Date().toISOString();
  const facts = [
    opp.deadline ? `Closes ${opp.deadline.slice(0, 10)}` : null,
    opp.value ? `Prize ${opp.value.amount / 100} ${opp.value.currency}` : null,
    opp.eligibility.length
      ? `Who can apply: ${opp.eligibility.join("; ")}`
      : null,
    `Official page: ${opp.sourceUrl}`,
  ].filter((x): x is string => Boolean(x));
  return facts.map((text, i) => ({
    id: `m_evt_${i}`,
    text: text.slice(0, 300),
    source: opp.sourceUrl,
    at,
    category: "goal" as const,
  }));
}

/** Template crew: event-specific jobs, skills, apps and memory. */
export function offlineCrew(opp: Opportunity | undefined): Agent[] {
  const kind = eventKind(opp);
  const apps = appsFor(kind, opp);
  const title = opp?.title ?? "this Goal";
  return CREW.map((name) => {
    const t = TEMPLATES[kind][name] ?? TEMPLATES.other[name];
    const base = defaultAgent(name);
    return {
      ...base,
      instructions: [
        `${t?.job ?? "Do the Task you are handed"} for "${title}".`,
        "Work only from the official page and sources you can cite; if a rule or number isn't there, say so and ask.",
        "Never submit, send, post or pay: draft it and ask for a yes.",
      ].join(" "),
      skills: t?.skills ?? [],
      connections: (name === "Creator" || name === "Scout" || name === "Checker"
        ? apps
        : []
      ).map((label, i) => ({
        id: `c_${name.toLowerCase()}_${i}`,
        label,
        actsAs: "agent" as const,
      })),
      tools: BASE_TOOLS,
      memory: memoryFor(opp),
    };
  });
}

export type CrewPreview = {
  name: string;
  job: string;
  skills: string[];
  apps: string[];
};

/** What each agent will do for this event, for the setup screen. */
export function crewPreview(opp: Opportunity | undefined): CrewPreview[] {
  const kind = eventKind(opp);
  const apps = appsFor(kind, opp);
  return CREW.map((name) => {
    const t = TEMPLATES[kind][name] ?? TEMPLATES.other[name];
    return {
      name,
      job: t?.job ?? "Does the Task it is handed",
      skills: t?.skills ?? [],
      apps:
        name === "Creator" || name === "Scout" || name === "Checker"
          ? apps
          : [],
    };
  });
}
