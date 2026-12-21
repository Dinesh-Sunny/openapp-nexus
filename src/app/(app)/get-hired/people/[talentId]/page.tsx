import type { Metadata } from "next";
import { TalentProfile } from "@/features/get-hired/client";

export const metadata: Metadata = { title: "Profile · Openapp" };

export default async function Page({
  params,
}: {
  params: Promise<{ talentId: string }>;
}) {
  const { talentId } = await params;
  return <TalentProfile talentId={talentId} />;
}
