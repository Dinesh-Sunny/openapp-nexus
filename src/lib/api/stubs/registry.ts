// Registry of resources that answer from stubs until real data lands. To swap a
// resource to real data, build its route handlers and delete its line here.
// Listed with its operations in STUBS.md at the repo root.
import { agents } from "./resources/agents.ts";
import { audits } from "./resources/audits.ts";
import { connections } from "./resources/connections.ts";
import { findings } from "./resources/findings.ts";
import { fitProfile } from "./resources/fit-profile.ts";
import { market, samplePayouts } from "./resources/market.ts";
import { payments } from "./resources/payments.ts";
import { workroom } from "./resources/workroom.ts";
import type { StubResource } from "./types.ts";

export const STUB_RESOURCES: readonly StubResource[] = [
  audits,
  findings,
  connections,
  market,
  samplePayouts,
  payments,
  agents,
  fitProfile,
  workroom,
];
