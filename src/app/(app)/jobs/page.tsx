import type { Metadata } from "next";
import { MyJobs } from "@/features/get-hired/client";

export const metadata: Metadata = { title: "My jobs · Openapp" };

export default function Page() {
  return <MyJobs />;
}
