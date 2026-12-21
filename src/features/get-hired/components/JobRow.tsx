// One job in a list, like a job board row: who posted it, what to do, where,
// the skills it needs, the pay and your status.
import { MapPinIcon } from "lucide-react";
import Link from "next/link";
import type { Schema } from "@/lib/api/index.ts";
import { formatPay } from "../lib/money.ts";
import { Chips, Initials, StatusPill } from "./Bits.tsx";

const FORMAT = { online: "Remote", in_person: "In person", hybrid: "Hybrid" };

export function JobRow({ job }: { job: Schema<"Job"> }) {
  const business = job.business?.name ?? "A business";
  const where = [
    job.format ? FORMAT[job.format] : null,
    job.business?.location && job.business.location !== "Remote"
      ? job.business.location
      : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <li className="relative flex items-start gap-3 px-4 py-4 motion-colors hover:bg-muted/40">
      <Initials name={business} square />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          href={`/get-hired/jobs/${job.id}`}
          className="font-medium after:absolute after:inset-0 focus-ring"
        >
          {job.title}
        </Link>
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          <span>{business}</span>
          {where ? (
            <span className="inline-flex items-center gap-1">
              <MapPinIcon className="size-3" aria-hidden />
              {where}
            </span>
          ) : null}
          {job.category ? <span>{job.category}</span> : null}
        </span>
        <Chips items={job.skills ?? []} />
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1">
        <span className="font-semibold tabular-nums">
          {formatPay(job.price)}
        </span>
        <StatusPill status={job.status} />
      </div>
    </li>
  );
}

export function JobList({ jobs }: { jobs: Schema<"Job">[] }) {
  return (
    <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
      {jobs.map((job) => (
        <JobRow key={job.id} job={job} />
      ))}
    </ul>
  );
}
