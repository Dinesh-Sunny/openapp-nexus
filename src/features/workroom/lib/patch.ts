// Applies changes proposed by the main agent to a Workroom. Pure: returns a
// new Workroom, or the reason a change can't apply. Each result is checked
// against the block kit, so a change can never break the rules.
import type { Schema } from "@/lib/api/index.ts";
import { checkWorkroom, type Workroom } from "./kit.ts";

export type Change = Schema<"WorkroomChange">;

export function applyChange(
  workroom: Workroom,
  change: Change,
): { workroom: Workroom } | { error: string } {
  const sections = [...workroom.sections];
  const at = sections.findIndex((s) => s.id === change.sectionId);
  const section = at >= 0 ? sections[at] : undefined;
  switch (change.op) {
    case "add_section":
      if (!change.section) return { error: "No section to add." };
      if (sections.some((s) => s.id === change.section?.id))
        return { error: "That section already exists." };
      sections.push(change.section);
      break;
    case "update_section":
      if (!section || !change.section)
        return { error: "That section is gone." };
      sections[at] = { ...section, ...change.section, id: section.id };
      break;
    case "remove_section":
      if (!section) return { error: "That section is gone." };
      sections.splice(at, 1);
      break;
    case "add_item":
      if (!section || !change.item) return { error: "Nothing to add there." };
      sections[at] = { ...section, items: [...section.items, change.item] };
      break;
    case "update_item": {
      if (!section || !change.item) return { error: "That item is gone." };
      const i = section.items.findIndex((x) => x.id === change.itemId);
      if (i < 0) return { error: "That item is gone." };
      const items = [...section.items];
      items[i] = {
        ...(items[i] as Schema<"WorkroomItem">),
        ...change.item,
        id: change.itemId as string,
      };
      sections[at] = { ...section, items };
      break;
    }
    case "remove_item":
      if (!section) return { error: "That section is gone." };
      sections[at] = {
        ...section,
        items: section.items.filter((x) => x.id !== change.itemId),
      };
      break;
  }
  const next = { ...workroom, sections, updatedAt: new Date().toISOString() };
  const problems = checkWorkroom(next);
  return problems.length
    ? { error: `That change breaks a rule: ${problems[0]}` }
    : { workroom: next };
}
