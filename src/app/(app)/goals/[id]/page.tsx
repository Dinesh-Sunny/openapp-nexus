import { GoalBoard } from "@/features/goal-plan/client";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <GoalBoard goalId={id} />;
}
