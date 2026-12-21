import type { Metadata } from "next";
import { AuditResult } from "@/features/audits/client";

export const metadata: Metadata = {
  title: "Growth score · Openapp",
};

export default async function Page({
  params,
}: {
  params: Promise<{ auditId: string }>;
}) {
  const { auditId } = await params;
  return <AuditResult auditId={auditId} />;
}
