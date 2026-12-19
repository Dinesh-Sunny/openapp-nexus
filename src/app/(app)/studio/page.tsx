import type { Metadata } from "next";
import { HomeThread } from "@/components/shell/HomeThread";

export const metadata: Metadata = {
  title: "Studio · Openapp",
};

export default function Page() {
  return <HomeThread />;
}
