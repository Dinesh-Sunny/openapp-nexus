import type { Metadata } from "next";
import { MessagesPage } from "@/features/get-hired/client";

export const metadata: Metadata = { title: "Messages · Openapp" };

export default function Page() {
  return <MessagesPage />;
}
