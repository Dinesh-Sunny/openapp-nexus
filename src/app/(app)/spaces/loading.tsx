import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div className="@container mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6">
      <div className="space-y-2">
        <Skeleton className="h-7 w-32" />
        <Skeleton className="h-4 w-56" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="h-48 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}
