// NDJSON events streamed by POST /api/spaces/read-link, typed from the contract
// so any drift between the stream and openapi.yaml fails typecheck.
import type { Schema } from "../../lib/api/index.ts";
import type { ProfileField } from "./schema.ts";

export type ReadLinkEvent = Schema<"ReadLinkEvent">;
export type ReadLinkStepName = Schema<"ReadLinkStepEvent">["step"];
export type ReadLinkWireField = Schema<"ReadLinkFieldEvent">["field"];
export type ReadLinkErrorCode = Schema<"ReadLinkErrorEvent">["code"];

/** Profile field -> contract wire name (snake_case enums in openapi.yaml). */
export const WIRE_FIELD: Record<ProfileField, ReadLinkWireField> = {
  whatTheySell: "what_they_sell",
  whoTo: "who_to",
  where: "where",
  priceLevel: "price_level",
  voice: "voice",
  proof: "proof",
};

export const PROFILE_FIELD_BY_WIRE: Record<ReadLinkWireField, ProfileField> = {
  what_they_sell: "whatTheySell",
  who_to: "whoTo",
  where: "where",
  price_level: "priceLevel",
  voice: "voice",
  proof: "proof",
};
