// Live check of every agent model in the catalog: one tiny chat call each.
// Writes docs/evidence/models-live-test.json. Usage:
//   node --env-file=.env scripts/check-models.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { AGENT_MODELS } from "../src/lib/ai/catalog.ts";

const key = process.env.FIREWORKS_API_KEY;
if (!key) throw new Error("FIREWORKS_API_KEY is not set");
const ids = [...AGENT_MODELS.map((m) => m.id), "auto"];
const results = [];
for (const model of ids) {
  const started = Date.now();
  let status = 0;
  let served = null;
  let error = null;
  try {
    const res = await fetch(
      "https://api.fireworks.ai/inference/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: "Reply with ok" }],
          max_tokens: 16,
        }),
      },
    );
    status = res.status;
    const body = await res.json().catch(() => ({}));
    served = body.model ?? null;
    if (!res.ok) error = body.error?.message ?? res.statusText;
  } catch (e) {
    error = String(e);
  }
  results.push({ model, status, served, ms: Date.now() - started, error });
  console.log(status, model, served ?? "", `${Date.now() - started}ms`);
}
await mkdir("docs/evidence", { recursive: true });
await writeFile(
  "docs/evidence/models-live-test.json",
  `${JSON.stringify({ checkedAt: new Date().toISOString(), results }, null, 2)}\n`,
);
const ok = results.filter((r) => r.status === 200).length;
console.log(`${ok}/${results.length} models answered`);
