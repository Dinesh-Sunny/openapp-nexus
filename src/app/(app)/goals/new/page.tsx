import { redirect } from "next/navigation";
import { createDb } from "@/db/index";
import { getNewGoalContext } from "@/features/goal-plan";
import { NewGoalForm } from "@/features/goal-plan/client";
import { getCurrentSpaceFromCookies } from "@/features/spaces";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ playbook?: string }>;
}) {
  const { playbook } = await searchParams;
  const space = await getCurrentSpaceFromCookies(createDb());
  if (!space) redirect("/spaces/new");
  const context = await getNewGoalContext(createDb(), space, playbook);
  return (
    <NewGoalForm
      spaceName={context.space.name}
      template={context.template}
      profile={context.profile}
    />
  );
}
