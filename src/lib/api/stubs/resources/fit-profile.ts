// Fit profile kept in this browser until the database table lands (needs a
// migration on the production database, waiting for approval). Same contract
// shape as the real endpoint, so swapping is removing it from ../registry.ts.
import type { Schema } from "../../index.ts";
import { STUB_HEADER } from "../respond.ts";
import type { StubResource } from "../types.ts";

const KEY = "openapp:fit-profile";
type FitProfile = Schema<"FitProfile">;

function keyFor(spaceId: string | null): string {
  return spaceId ? `${KEY}:${spaceId}` : KEY;
}

function read(spaceId: string | null): FitProfile {
  try {
    const raw = window.localStorage.getItem(keyFor(spaceId));
    if (raw) return JSON.parse(raw) as FitProfile;
  } catch {
    // Storage blocked or corrupt: start empty.
  }
  return { facts: {}, rules: [] };
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { [STUB_HEADER]: "fit-profile" } });

/** Signed in: the real endpoint answers (see market.ts SIGNED_IN_KEY). */
function live(): boolean {
  try {
    return window.localStorage.getItem("openapp:signed-in") === "1";
  } catch {
    return false;
  }
}

/** The profile kept in this browser before sign-in (handed over once). */
export function browserFitProfile(): FitProfile | null {
  const p = read(null);
  return p.rules.length || Object.keys(p.facts).length ? p : null;
}

export const fitProfile: StubResource = {
  resource: "fit-profile",
  routes: [
    {
      method: "GET",
      path: "/fit-profile",
      live,
      respond: (request) =>
        json(read(new URL(request.url).searchParams.get("spaceId"))),
    },
    {
      method: "PUT",
      path: "/fit-profile",
      live,
      respond: async (request) => {
        const body = (await request.json()) as FitProfile;
        if (
          !body ||
          typeof body !== "object" ||
          !Array.isArray(body.rules) ||
          typeof body.facts !== "object"
        ) {
          return json(
            { title: "Invalid profile", status: 422, code: "invalid" },
            422,
          );
        }
        const saved: FitProfile = {
          ...body,
          updatedAt: new Date().toISOString(),
        };
        try {
          window.localStorage.setItem(
            keyFor(body.spaceId ?? null),
            JSON.stringify(saved),
          );
        } catch {
          return json(
            {
              title: "Could not save in this browser",
              status: 503,
              code: "not_available_yet",
            },
            503,
          );
        }
        return json(saved);
      },
    },
  ],
};
