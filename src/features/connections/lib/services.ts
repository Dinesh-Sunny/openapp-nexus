// The services Openapp can connect to, grouped by what they are for. This is
// product configuration keyed by the contract enum, not user data.
import type { Schema } from "@/lib/api/index.ts";

export type Service = Schema<"Connection">["service"];
export type ConnectionKind = Schema<"Connection">["kind"];

type ServiceConfig = { name: string; kind: ConnectionKind; use: string };

export const SERVICES = {
  claude: {
    name: "Claude",
    kind: "ai_account",
    use: "Your agents run on your own plan",
  },
  chatgpt: {
    name: "ChatGPT",
    kind: "ai_account",
    use: "Your agents run on your own plan",
  },
  gemini: {
    name: "Gemini",
    kind: "ai_account",
    use: "Your agents run on your own plan",
  },
  buffer: {
    name: "Buffer",
    kind: "posting",
    use: "Post to X, LinkedIn and Instagram at once",
  },
  instagram: {
    name: "Instagram",
    kind: "posting",
    use: "Post and read comments",
  },
  google: {
    name: "Google",
    kind: "data",
    use: "Reviews, Business Profile and Calendar",
  },
  till: {
    name: "Till",
    kind: "data",
    use: "Sales, so results show real money",
  },
} as const satisfies Record<Service, ServiceConfig>;

export const KIND_GROUPS = [
  { kind: "ai_account", title: "AI that runs your agents" },
  { kind: "posting", title: "Post and reach people" },
  { kind: "data", title: "Your numbers and accounts" },
] as const satisfies readonly { kind: ConnectionKind; title: string }[];

export function servicesOfKind(kind: ConnectionKind): Service[] {
  return (Object.keys(SERVICES) as Service[]).filter(
    (key) => SERVICES[key].kind === kind,
  );
}
