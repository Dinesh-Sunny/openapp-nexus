import type { Metadata } from "next";
import { MyHireProfile } from "@/features/get-hired/client";

export const metadata: Metadata = { title: "Your hire profile · Openapp" };

export default function Page() {
  return <MyHireProfile />;
}
