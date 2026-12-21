import type { Metadata } from "next";
import { Suspense } from "react";
import { OpportunitiesPick } from "@/features/opportunities/client";

export const metadata: Metadata = {
  title: "Pick · Openapp",
};

export default function Page() {
  return (
    <Suspense>
      <OpportunitiesPick />
    </Suspense>
  );
}
