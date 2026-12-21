// Formats a contract Measure: currency units as money, the rest as "value unit".
import type { Schema } from "@/lib/api/index.ts";

const CURRENCY = /^[A-Z]{3}$/;

export function formatMeasure(measure: Schema<"Measure">): string {
  if (CURRENCY.test(measure.unit)) {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: measure.unit,
      notation: "compact",
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }).format(measure.value);
  }
  const value = new Intl.NumberFormat("en-GB", { notation: "compact" }).format(
    measure.value,
  );
  return measure.unit ? `${value} ${measure.unit}` : value;
}

export function formatGrowth(percent: number): string {
  const rounded = Math.round(percent);
  return `${rounded > 0 ? "+" : ""}${rounded}%`;
}

/** False for results with no stated amount (stored as value 0, no unit). */
export function hasAmount(measure: Schema<"Measure">): boolean {
  return !(measure.value === 0 && measure.unit.trim() === "");
}
