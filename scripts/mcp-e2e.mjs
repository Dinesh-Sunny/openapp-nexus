// End-to-end check of the Openapp MCP server with the real MCP SDK client.
// Local only: signs in a test account, makes a key, calls every tool.
// Usage: node scripts/mcp-e2e.mjs [baseUrl] [--spend]
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const base =
  process.argv.find((a) => a.startsWith("http")) ?? "http://localhost:3000";
const spend = process.argv.includes("--spend");
const results = [];
const check = (name, pass, note = "") => {
  results.push({ name, pass, note });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${note ? ` - ${note}` : ""}`);
};

const login = await fetch(`${base}/api/dev/test-login`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ email: "a@test.openapp.local" }),
});
const cookie = login.headers
  .getSetCookie()
  .map((c) => c.split(";")[0])
  .join("; ");
check("test login", login.ok && cookie.length > 0);

const made = await fetch(`${base}/api/api-keys`, {
  method: "POST",
  headers: { cookie, "content-type": "application/json" },
  body: JSON.stringify({ name: "E2E MCP check" }),
});
const created = await made.json();
check(
  "create key",
  made.status === 201 && /^oa_/.test(created.key ?? ""),
  created.prefix,
);
const key = created.key;
const auth = { Authorization: `Bearer ${key}` };

// Keys must not manage keys or billing.
const keyOnKeys = await fetch(`${base}/api/api-keys`, { headers: auth });
check(
  "key cannot list keys",
  keyOnKeys.status === 401,
  String(keyOnKeys.status),
);
const keyCredits = await (
  await fetch(`${base}/api/me/credits`, { headers: auth })
).json();
check(
  "key reads credits over REST",
  keyCredits.signedIn === true,
  `balance ${keyCredits.balance}`,
);

const bad = await fetch(`${base}/api/mcp`, {
  method: "POST",
  headers: {
    Authorization: "Bearer oa_wrongwrongwrongwrongwrong",
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  },
  body: JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "x", version: "0" },
    },
  }),
});
check("wrong key refused", bad.status === 401, String(bad.status));

const client = new Client({ name: "openapp-e2e", version: "1.0.0" });
await client.connect(
  new StreamableHTTPClientTransport(new URL(`${base}/api/mcp`), {
    requestInit: { headers: auth },
  }),
);
check(
  "initialize",
  true,
  `${client.getServerVersion()?.name} ${client.getServerVersion()?.version}`,
);
check(
  "server instructions",
  (client.getInstructions() ?? "").includes("openapp_search_opportunities"),
);

const { tools } = await client.listTools();
check("tools/list", tools.length === 14, tools.map((t) => t.name).join(","));

const call = async (name, args = {}) => {
  const r = await client.callTool({ name, arguments: args });
  const text = r.content?.[0]?.text ?? "";
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {}
  return { r, text, data };
};

const who = await call("openapp_whoami");
check(
  "whoami",
  who.data?.email === "a@test.openapp.local",
  `credits ${who.data?.credits}`,
);

const search = await call("openapp_search_opportunities", {
  fit: "any",
  limit: 3,
});
check(
  "search all",
  (search.data?.items?.length ?? 0) > 0,
  `total ${search.data?.total}`,
);
const streams = await call("openapp_search_opportunities", {
  shelf: "earning_streams",
  fit: "any",
  limit: 3,
});
check(
  "search streams",
  streams.data?.items?.every((i) => i.kind === "earning_stream"),
  `total ${streams.data?.total}`,
);
const q = await call("openapp_search_opportunities", {
  query: "hackathon",
  fit: "any",
  closingWithinDays: 60,
  limit: 5,
});
check(
  "search query + closing window",
  Array.isArray(q.data?.items),
  `total ${q.data?.total}`,
);

const oppId = search.data?.items?.[0]?.id;
const opp = await call("openapp_get_opportunity", { opportunityId: oppId });
check(
  "get opportunity",
  opp.data?.id === oppId && Array.isArray(opp.data?.checks),
  opp.data?.title?.slice(0, 50),
);
const missing = await call("openapp_get_opportunity", {
  opportunityId: "opp_nope",
});
check(
  "unknown id gives recovery error",
  missing.r.isError === true && /List them first|No /.test(missing.text),
  missing.text.slice(0, 80),
);

const before = await call("openapp_get_profile");
check("get profile", typeof before.data?.facts === "object");
const upd = await call("openapp_update_profile", {
  facts: { city: "London", country: "United Kingdom" },
  addRules: [{ kind: "skip_topic", text: "crypto", strength: "must" }],
});
const ruleId = upd.data?.rules?.find((r) => r.text === "crypto")?.id;
check("update profile", upd.data?.facts?.city === "London" && !!ruleId);
const rm = await call("openapp_update_profile", { removeRuleIds: [ruleId] });
check("remove rule", !rm.data?.rules?.some((r) => r.id === ruleId));

const goals0 = await call("openapp_list_goals");
check("list goals", Array.isArray(goals0.data), `${goals0.data?.length} goals`);
const streamId = streams.data?.items?.[0]?.id;
const start = await call("openapp_start_goal", { opportunityId: streamId });
const goalId = start.data?.goalId;
check(
  "start goal (stream)",
  !!goalId,
  start.data?.alreadyExists ? "already existed" : start.data?.title,
);
const again = await call("openapp_start_goal", { opportunityId: streamId });
check(
  "start goal twice is safe",
  again.data?.alreadyExists === true && again.data?.goalId === goalId,
);
const goal = await call("openapp_get_goal", { goalId });
check(
  "get goal + stream criteria",
  goal.data?.id === goalId && (goal.data?.criteria?.length ?? 0) > 0,
  `${goal.data?.criteria?.length} criteria, ${goal.data?.tasks?.length} tasks`,
);

for (const [name, args] of [
  ["openapp_plan_goal", { goalId }],
  ["openapp_run_task", { taskId: "tsk_x" }],
  ["openapp_apply_job", { jobId: "job_x" }],
  ["openapp_send_message", { conversationId: "c_x", text: "hi" }],
]) {
  const r = await call(name, args);
  check(
    `${name} without confirm is refused`,
    r.r.isError === true && /confirm: true/.test(r.text),
  );
}

if (spend) {
  const plan = await call("openapp_plan_goal", { goalId, confirm: true });
  // Second run: the plan's budget approval is already waiting for the person.
  check(
    "plan goal (metered) or already waiting",
    !plan.r.isError || /approval waiting/i.test(plan.text),
    plan.text.slice(0, 100),
  );
  const g2 = await call("openapp_get_goal", { goalId });
  const task = g2.data?.tasks?.find(
    (t) => t.assignee !== "owner" && t.status !== "done",
  );
  if (task) {
    const run = await call("openapp_run_task", {
      taskId: task.id,
      confirm: true,
    });
    // The to-do list budget is the person's yes: before it, runs must wait.
    const gated = run.r.isError && /approve/i.test(run.text);
    check(
      "run task waits for the budget approval, or runs",
      gated || !run.r.isError,
      run.text.slice(0, 120),
    );
  } else check("run task (metered)", false, "no agent task after planning");
  const who2 = await call("openapp_whoami");
  check(
    "credits charged",
    who2.data?.credits <= who.data?.credits,
    `${who.data?.credits} -> ${who2.data?.credits}`,
  );
}

const jobs = await call("openapp_find_work", { find: "jobs" });
check("find jobs", Array.isArray(jobs.data), `${jobs.data?.length} jobs`);
const people = await call("openapp_find_work", { find: "people" });
check(
  "find people",
  Array.isArray(people.data),
  `${people.data?.length} people`,
);
const msgs = await call("openapp_messages");
check("messages", !msgs.r.isError, msgs.text.slice(0, 60));

await client.close();

// Revoke: the key stops working at once.
const del = await fetch(`${base}/api/api-keys/${created.id}`, {
  method: "DELETE",
  headers: { cookie },
});
check("revoke key", del.status === 204);
const after = await fetch(`${base}/api/mcp`, {
  method: "POST",
  headers: {
    ...auth,
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
});
check("revoked key refused", after.status === 401, String(after.status));

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
