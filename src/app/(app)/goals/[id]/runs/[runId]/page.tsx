import { WorkroomTrace } from "@/features/workroom/client";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; runId: string }>;
}) {
  const { id, runId } = await params;
  return <WorkroomTrace goalId={id} runId={runId} />;
}
