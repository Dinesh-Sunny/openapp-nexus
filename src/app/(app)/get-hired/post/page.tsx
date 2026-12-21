import type { Metadata } from "next";
import { PostJob } from "@/features/get-hired/client";

export const metadata: Metadata = { title: "Post a job · Openapp" };

export default function Page() {
  return <PostJob />;
}
