import type { Metadata } from "next";
import { OpportunityDetail } from "@/features/opportunities/client";

export const metadata: Metadata = {
  title: "Opportunity · Openapp",
};

export default async function Page({
  params,
}: {
  params: Promise<{ opportunityId: string }>;
}) {
  const { opportunityId } = await params;
  return <OpportunityDetail opportunityId={opportunityId} />;
}
