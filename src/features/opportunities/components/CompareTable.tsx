"use client";

// Pick several (comparison kind): tick the options to go for together, see
// the combined value, then continue to commit them as one goal.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Schema } from "@/lib/api/index.ts";
import { closesLabel, formatMoney } from "../lib/format.ts";
import { FitBar } from "./FitBar.tsx";

function combinedValue(items: readonly Schema<"Opportunity">[]) {
  const currencies = new Set(
    items.map((item) => item.value?.currency).filter(Boolean),
  );
  if (currencies.size !== 1) return null;
  const currency = [...currencies][0] as string;
  return {
    amount: items.reduce((sum, item) => sum + (item.value?.amount ?? 0), 0),
    currency,
  };
}

export function CompareTable({
  opportunities,
}: {
  opportunities: readonly Schema<"Opportunity">[];
}) {
  const router = useRouter();
  const rows = opportunities;
  const showFit = rows.some((item) => item.fitPercent > 0);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const chosen = rows.filter((item) => picked.has(item.id));
  const total = combinedValue(chosen);

  const toggle = (id: string) =>
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="overflow-x-auto rounded-2xl border border-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              <span className="sr-only">Pick</span>
            </TableHead>
            <TableHead>Option</TableHead>
            <TableHead>Up to</TableHead>
            <TableHead>Who qualifies</TableHead>
            <TableHead>Closes</TableHead>
            {showFit ? <TableHead>Your chance</TableHead> : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((item) => (
            <TableRow
              key={item.id}
              data-state={picked.has(item.id) ? "selected" : undefined}
            >
              <TableCell>
                <input
                  id={`pick-${item.id}`}
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={picked.has(item.id)}
                  onChange={() => toggle(item.id)}
                />
              </TableCell>
              <TableCell>
                <label htmlFor={`pick-${item.id}`} className="flex flex-col">
                  <span className="font-medium">{item.title}</span>
                  <span className="text-ui text-muted-foreground">
                    {item.host}
                  </span>
                </label>
              </TableCell>
              <TableCell className="font-medium">
                {formatMoney(item.value)}
              </TableCell>
              <TableCell className="max-w-56 whitespace-normal text-ui text-muted-foreground">
                {item.eligibility.join(", ") || "-"}
              </TableCell>
              <TableCell>{closesLabel(item.deadline)}</TableCell>
              {showFit ? (
                <TableCell>
                  <FitBar percent={item.fitPercent} />
                </TableCell>
              ) : null}
            </TableRow>
          ))}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={2} className="font-medium">
              {chosen.length} picked
            </TableCell>
            <TableCell className="font-medium">
              {total ? formatMoney(total) : chosen.length ? "Mixed" : "-"}
            </TableCell>
            <TableCell colSpan={showFit ? 3 : 2} className="text-right">
              <Button
                size="sm"
                disabled={chosen.length === 0}
                onClick={() =>
                  router.push(
                    `/opportunities/commit?ids=${chosen.map((item) => item.id).join(",")}`,
                  )
                }
              >
                Continue with {chosen.length || "your picks"}
              </Button>
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </div>
  );
}
