// Counts the tokens every Fireworks call uses inside one piece of work (a
// Task run, a plan, a question), so it can be charged at real cost.
import { AsyncLocalStorage } from "node:async_hooks";
import { costUsd, type Usage } from "./pricing.ts";

export type Meter = { calls: Usage[] };

const store = new AsyncLocalStorage<Meter>();

/** Runs work with a fresh meter; every model call inside is counted. */
export async function withMeter<T>(
  work: () => Promise<T>,
): Promise<{ result: T; meter: Meter }> {
  const meter: Meter = { calls: [] };
  const result = await store.run(meter, work);
  return { result, meter };
}

export function recordUsage(u: Usage): void {
  store.getStore()?.calls.push(u);
}

export function meterTotals(meter: Meter) {
  let tokens = 0;
  let usd = 0;
  for (const c of meter.calls) {
    tokens += c.inputTokens + c.outputTokens;
    usd += costUsd(c);
  }
  return { calls: meter.calls.length, tokens, usd };
}
