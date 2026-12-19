import { createDb } from "@/db/index";
import { getNewGoalContext } from "@/features/goal-plan";
import { NewGoalForm } from "@/features/goal-plan/client";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ playbook?: string }>;
}) {
  const { playbook } = await searchParams;
  const context = await getNewGoalContext(createDb(), playbook);
  return (
    <NewGoalForm
      spaceId={context.space.id}
      spaceName={context.space.name}
      template={context.template}
      profile={context.profile}
    />
  );
}
