import { WorkroomPage } from "@/features/workroom/client";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string; page: string }>;
}) {
  const { id, page } = await params;
  return <WorkroomPage goalId={id} slug={page} />;
}
