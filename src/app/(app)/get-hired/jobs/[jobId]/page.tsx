import type { Metadata } from "next";
import { JobDetail } from "@/features/get-hired/client";

export const metadata: Metadata = {
  title: "Job · Openapp",
};

export default async function Page({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = await params;
  return <JobDetail jobId={jobId} />;
}
