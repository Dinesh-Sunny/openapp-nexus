import type { Metadata } from "next";
import { ConnectPage } from "@/features/mcp/client";

export const metadata: Metadata = {
  title: "Use in AI tools · Openapp",
};

export default function Page() {
  return <ConnectPage />;
}
