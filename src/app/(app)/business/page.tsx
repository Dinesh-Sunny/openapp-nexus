import type { Metadata } from "next";
import { AuditStart } from "@/features/audits/client";

export const metadata: Metadata = {
  title: "For my business · Openapp",
};

export default function Page() {
  return <AuditStart />;
}
