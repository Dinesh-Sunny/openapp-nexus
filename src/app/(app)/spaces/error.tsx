"use client";

import { AlertCircleIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export default function SpacesError({ reset }: { reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-6">
      <Alert variant="destructive">
        <AlertCircleIcon aria-hidden />
        <AlertTitle>Could not load your Spaces</AlertTitle>
        <AlertDescription>
          Nothing was changed. Try again in a moment.
        </AlertDescription>
      </Alert>
      <Button className="self-start" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
