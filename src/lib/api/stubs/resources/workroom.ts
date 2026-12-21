// Workroom kept in this browser until its table lands (needs a migration on
// the production database, waiting for approval). Same contract shape as the
// real endpoint, so swapping is removing it from ../registry.ts.
import type { Schema } from "../../index.ts";
import { STUB_HEADER } from "../respond.ts";
import type { StubResource } from "../types.ts";

type Workroom = Schema<"Workroom">;
const KEY = "openapp:workroom:";

function goalIdOf(request: Request): string {
  const parts = new URL(request.url).pathname.split("/");
  return decodeURIComponent(parts[parts.indexOf("goals") + 1] ?? "");
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { [STUB_HEADER]: "workroom" } });

export const workroom: StubResource = {
  resource: "workroom",
  routes: [
    {
      method: "GET",
      path: "/goals/{goalId}/workroom",
      respond: (request) => {
        try {
          const raw = window.localStorage.getItem(KEY + goalIdOf(request));
          if (raw) return json(JSON.parse(raw) as Workroom);
        } catch {
          // Storage blocked or corrupt: treat as not written yet.
        }
        return json(
          { title: "No Workroom yet", status: 404, code: "not_found" },
          404,
        );
      },
    },
    {
      method: "PUT",
      path: "/goals/{goalId}/workroom",
      respond: async (request) => {
        const body = (await request.json()) as Workroom;
        if (
          !body ||
          !Array.isArray(body.sections) ||
          body.sections.length === 0
        )
          return json(
            { title: "Invalid Workroom", status: 422, code: "invalid" },
            422,
          );
        const saved = {
          ...body,
          goalId: goalIdOf(request),
          updatedAt: new Date().toISOString(),
        };
        try {
          window.localStorage.setItem(
            KEY + saved.goalId,
            JSON.stringify(saved),
          );
        } catch {
          return json(
            {
              title: "Could not save in this browser",
              status: 422,
              code: "storage",
            },
            422,
          );
        }
        return json(saved);
      },
    },
  ],
};
