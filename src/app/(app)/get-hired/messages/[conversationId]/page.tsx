import type { Metadata } from "next";
import { ThreadPage } from "@/features/get-hired/client";

export const metadata: Metadata = { title: "Messages · Openapp" };

export default async function Page({
  params,
}: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  return (
    <div className="flex h-svh min-h-0 flex-col">
      <ThreadPage conversationId={conversationId} />
    </div>
  );
}
