import type { Metadata } from "next";
import { PeoplePage } from "@/features/get-hired/client";

export const metadata: Metadata = { title: "Hire people · Openapp" };

export default function Page() {
  return <PeoplePage />;
}
