import type { Metadata } from "next";
import { Suspense } from "react";
import { ExplorePage } from "@/features/trends/client";

export const metadata: Metadata = {
  title: "Explore · Openapp",
};

export default function Page() {
  return (
    <Suspense>
      <ExplorePage />
    </Suspense>
  );
}
