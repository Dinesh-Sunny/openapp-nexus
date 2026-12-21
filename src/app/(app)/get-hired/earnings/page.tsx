import type { Metadata } from "next";
import { Suspense } from "react";
import { Earnings } from "@/features/get-hired/client";

export const metadata: Metadata = {
  title: "Earnings · Openapp",
};

export default function Page() {
  return (
    <Suspense>
      <Earnings />
    </Suspense>
  );
}
