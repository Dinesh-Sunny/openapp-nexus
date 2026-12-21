import type { Metadata } from "next";
import { FitPage } from "@/features/fit/client";

export const metadata: Metadata = {
  title: "Profile · Openapp",
};

export default function Page() {
  return <FitPage />;
}
