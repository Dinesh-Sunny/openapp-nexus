import type { Metadata } from "next";
import { TrendPage } from "@/features/trends/client";

export const metadata: Metadata = {
  title: "Trend · Openapp",
};

export default async function Page({
  params,
}: {
  params: Promise<{ trendId: string }>;
}) {
  const { trendId } = await params;
  return <TrendPage trendId={trendId} />;
}
