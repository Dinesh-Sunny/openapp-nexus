import type { Metadata } from "next";
import { HirePage } from "@/features/hire/client";

export const metadata: Metadata = {
  title: "Agents and people · Openapp",
};

export default function Page() {
  return <HirePage />;
}
