import type { Metadata } from "next";
import { ConnectionsPage } from "@/features/connections/client";

export const metadata: Metadata = {
  title: "Connections · Openapp",
};

export default function Page() {
  return <ConnectionsPage />;
}
