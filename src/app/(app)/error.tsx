"use client";

import { AlertCircleIcon } from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

// Any page inside the app that throws lands here; the sidebar stays usable.
export default function AppError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
      <Alert variant="destructive">
        <AlertCircleIcon aria-hidden />
        <AlertTitle>This page could not load</AlertTitle>
        <AlertDescription>
          Nothing was changed. Try again in a moment.
        </AlertDescription>
      </Alert>
      <div className="flex gap-2">
        <Button onClick={reset}>Try again</Button>
        <Button variant="outline" render={<Link href="/studio" />}>
          Back to Studio
        </Button>
      </div>
    </div>
  );
}
