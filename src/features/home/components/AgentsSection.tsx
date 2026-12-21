// Section 2: the AI agents. One team per Goal; each agent does one job, and
// nothing that spends money or posts happens without the owner's yes.
import {
  CheckerArt,
  CreatorArt,
  IdeaArt,
  PlannerArt,
  ScoutArt,
} from "@/components/brand/door-illustrations";

const AGENTS = [
  {
    name: "Scout",
    Art: ScoutArt,
    does: "Finds what you can win and reads every rule, deadline and judging note.",
  },
  {
    name: "Planner",
    Art: PlannerArt,
    does: "Turns what winning takes into a to-do list, each task tied to a goal.",
  },
  {
    name: "Ideator",
    Art: IdeaArt,
    does: "Brings the angles and ideas worth trying first.",
  },
  {
    name: "Creator",
    Art: CreatorArt,
    does: "Drafts the entry, the post, the pitch or the code.",
  },
  {
    name: "Checker",
    Art: CheckerArt,
    does: "Checks every draft against the rules before it reaches you.",
  },
] as const;

export function AgentsSection() {
  return (
    <section
      id="agents"
      aria-labelledby="agents-title"
      className="scroll-mt-0 bg-background py-16 sm:py-20"
    >
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-6 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
          <h2
            id="agents-title"
            className="text-4xl leading-tight font-bold tracking-tighter sm:text-5xl"
          >
            A team for every goal. You only say yes.
          </h2>
        </div>
        <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-5">
          {AGENTS.map(({ name, Art, does }) => (
            <li
              key={name}
              className="flex flex-col items-center gap-6 bg-background p-6 text-center"
            >
              <Art className="size-28" />
              <span className="flex flex-col gap-2">
                <span className="text-xl font-bold tracking-tight">{name}</span>
                <span className="text-sm leading-relaxed text-muted-foreground">
                  {does}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
