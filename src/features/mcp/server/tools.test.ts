import assert from "node:assert/strict";
import { test } from "node:test";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { CLIENTS, KEY_PLACEHOLDER, MCP_TOOLS } from "../lib/catalog.ts";
import { registerTools } from "./tools.ts";

type Registered = Record<
  string,
  {
    annotations?: { readOnlyHint?: boolean };
    handler: (
      args: Record<string, unknown>,
      extra: unknown,
    ) => Promise<{ isError?: boolean; content: { text: string }[] }>;
  }
>;

function setup() {
  const server = new McpServer({ name: "t", version: "0" });
  registerTools(server, {
    authorization: "Bearer oa_test",
    userId: "u1",
    spaceId: null,
    origin: "http://localhost:3000",
  });
  return (server as unknown as { _registeredTools: Registered })
    ._registeredTools;
}

test("the setup page lists exactly the tools the server offers", () => {
  const tools = setup();
  assert.deepEqual(
    Object.keys(tools).sort(),
    MCP_TOOLS.map((t) => t.name).sort(),
  );
});

test("read tools are marked read-only; writing tools are not", () => {
  const tools = setup();
  for (const t of MCP_TOOLS) {
    const ro = tools[t.name]?.annotations?.readOnlyHint === true;
    assert.equal(ro, t.kind === "read", t.name);
  }
});

test("spending credits and reaching people need confirm: true", async () => {
  const tools = setup();
  const cases: [string, Record<string, unknown>][] = [
    ["openapp_plan_goal", { goalId: "gol_x", confirm: false }],
    ["openapp_run_task", { taskId: "tsk_x", confirm: false }],
    ["openapp_apply_job", { jobId: "job_x", confirm: false }],
    [
      "openapp_send_message",
      { conversationId: "c_x", text: "hi", confirm: false },
    ],
  ];
  for (const [name, args] of cases) {
    const result = await tools[name]?.handler(args, {});
    assert.equal(result?.isError, true, name);
    assert.match(result?.content[0]?.text ?? "", /confirm: true/, name);
  }
});

test("every client snippet carries the URL and, unless it prompts, the key", () => {
  for (const c of CLIENTS) {
    const s = c.snippet("https://app.example/api/mcp", KEY_PLACEHOLDER);
    assert.ok(s.includes("https://app.example/api/mcp"), c.id);
    const withKey = s + (c.extra ? c.extra.code(KEY_PLACEHOLDER) : "");
    if (c.id !== "vscode") assert.ok(withKey.includes(KEY_PLACEHOLDER), c.id);
    if (c.language === "json") JSON.parse(s);
  }
});
