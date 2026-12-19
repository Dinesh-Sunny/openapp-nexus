// NDJSON events streamed by POST /api/spaces/read-link (components.schemas.ReadLink*).
import type { Profile, ProfileField } from "./schema.ts";

export type ReadLinkStepName = "fetch_page" | "extract" | "model" | "save";

export type ReadLinkEvent =
  | {
      type: "step";
      step: ReadLinkStepName;
      status: "start" | "done" | "failed";
      label: string;
    }
  | {
      type: "field";
      field: ProfileField;
      status: "found" | "not_found";
      value: Profile[ProfileField]["value"];
      source: Profile[ProfileField]["source"];
    }
  | { type: "source"; field: ProfileField; url: string; quote: string }
  | { type: "done"; spaceId: string; agentRunId: string }
  | { type: "error"; code: string; message: string };
