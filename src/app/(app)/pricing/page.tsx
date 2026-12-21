import type { Metadata } from "next";
import { Suspense } from "react";
import { PricingPage } from "@/features/billing/client";

export const metadata: Metadata = {
  title: "Pricing · Openapp",
};

export default function Page() {
  return (
    <Suspense>
      <PricingPage />
    </Suspense>
  );
}
