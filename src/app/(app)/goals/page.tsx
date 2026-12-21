import type { Metadata } from "next";
import { MyGoals } from "@/features/goal-plan/client";

export const metadata: Metadata = {
  title: "My goals · Openapp",
};

export default function Page() {
  return <MyGoals />;
}
