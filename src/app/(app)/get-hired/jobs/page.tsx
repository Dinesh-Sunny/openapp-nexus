import type { Metadata } from "next";
import { FindJobs } from "@/features/get-hired/client";

export const metadata: Metadata = {
  title: "Find jobs · Openapp",
};

export default function Page() {
  return <FindJobs />;
}
