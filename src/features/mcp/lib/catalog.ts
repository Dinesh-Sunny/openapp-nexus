// What the Openapp MCP server offers and how each AI tool connects to it.
// Pure data: used by the setup page and checked against the server in tests.

export type ToolKind = "read" | "credits" | "people" | "free_write";

export const MCP_TOOLS: {
  name: string;
  title: string;
  kind: ToolKind;
  does: string;
}[] = [
  {
    name: "openapp_whoami",
    title: "Who am I",
    kind: "read",
    does: "Your account, Space and credits",
  },
  {
    name: "openapp_search_opportunities",
    title: "Find opportunities",
    kind: "read",
    does: "Competitions and earning streams, best fit first",
  },
  {
    name: "openapp_get_opportunity",
    title: "Opportunity details",
    kind: "read",
    does: "Rules, prize, requirements and each fit check",
  },
  {
    name: "openapp_get_profile",
    title: "Read Profile",
    kind: "read",
    does: "Your facts and rules",
  },
  {
    name: "openapp_update_profile",
    title: "Update Profile",
    kind: "free_write",
    does: "Saves facts and rules you tell it",
  },
  {
    name: "openapp_list_goals",
    title: "List Goals",
    kind: "read",
    does: "What you're going for",
  },
  {
    name: "openapp_get_goal",
    title: "Goal details",
    kind: "read",
    does: "Criteria, Tasks, outputs, approvals waiting",
  },
  {
    name: "openapp_start_goal",
    title: "Go for it",
    kind: "free_write",
    does: "Creates a Goal from an opportunity",
  },
  {
    name: "openapp_plan_goal",
    title: "Plan a Goal",
    kind: "credits",
    does: "Agents plan the Tasks",
  },
  {
    name: "openapp_run_task",
    title: "Run a Task",
    kind: "credits",
    does: "An agent prepares a draft",
  },
  {
    name: "openapp_find_work",
    title: "Find work or people",
    kind: "read",
    does: "Get hired jobs and people",
  },
  {
    name: "openapp_apply_job",
    title: "Apply for a job",
    kind: "people",
    does: "Sends your application",
  },
  {
    name: "openapp_messages",
    title: "Read messages",
    kind: "read",
    does: "Get hired conversations",
  },
  {
    name: "openapp_send_message",
    title: "Send a message",
    kind: "people",
    does: "Replies as you",
  },
];

export const KIND_LABEL: Record<ToolKind, string> = {
  read: "Reads only",
  free_write: "Saves, free",
  credits: "Uses credits - asks you first",
  people: "Reaches people - asks you first",
};

export type ClientId =
  "claude_code" | "codex" | "claude_desktop" | "cursor" | "vscode" | "other";

export type ClientGuide = {
  id: ClientId;
  name: string;
  /** Default name for the key, so the keys list says where each one lives. */
  keyName: string;
  /** Where the snippet goes, in a few words. */
  where: string;
  language: "bash" | "toml" | "json" | "text";
  /** Shown as the code block's title. */
  filename: string;
  snippet: (url: string, key: string) => string;
  /** A second block, e.g. the shell line that holds the key. */
  extra?: {
    filename: string;
    language: "bash";
    code: (key: string) => string;
  };
  steps: string[];
  /** Optional one-click link. */
  installLink?: (url: string, key: string) => string;
  docs: string;
};

const b64 = (s: string) =>
  typeof btoa === "function" ? btoa(s) : Buffer.from(s).toString("base64");

export const CLIENTS: ClientGuide[] = [
  {
    id: "claude_code",
    name: "Claude Code",
    keyName: "Claude Code",
    where: "Run in your terminal",
    language: "bash",
    filename: "Terminal",
    snippet: (url, key) =>
      `claude mcp add --transport http --scope user openapp ${url} \\\n  --header "Authorization: Bearer ${key}"`,
    steps: [
      "Run the command once. --scope user makes Openapp available in every project.",
      "Start claude and type /mcp: openapp should show as connected.",
    ],
    docs: "https://code.claude.com/docs/en/mcp",
  },
  {
    id: "codex",
    name: "Codex",
    keyName: "Codex",
    where: "~/.codex/config.toml, plus your shell profile",
    language: "toml",
    filename: "~/.codex/config.toml",
    snippet: (url) =>
      `[mcp_servers.openapp]\nurl = "${url}"\nbearer_token_env_var = "OPENAPP_API_KEY"`,
    extra: {
      filename: "~/.zshrc (or ~/.bashrc)",
      language: "bash",
      code: (key) => `export OPENAPP_API_KEY="${key}"`,
    },
    steps: [
      "Add the [mcp_servers.openapp] block to ~/.codex/config.toml.",
      "Add the export line to your shell profile, then open a new terminal.",
      "Start codex and type /mcp to see the Openapp tools.",
    ],
    docs: "https://learn.chatgpt.com/docs/extend/mcp?surface=cli",
  },
  {
    id: "claude_desktop",
    name: "Claude Desktop",
    keyName: "Claude Desktop",
    where: "Settings > Developer > Edit config",
    language: "json",
    filename: "claude_desktop_config.json",
    snippet: (url, key) =>
      JSON.stringify(
        {
          mcpServers: {
            openapp: {
              command: "npx",
              args: [
                "-y",
                "mcp-remote",
                url,
                "--header",
                // biome-ignore lint/suspicious/noTemplateCurlyInString: mcp-remote expands it
                "Authorization:${OPENAPP_AUTH}",
              ],
              env: { OPENAPP_AUTH: `Bearer ${key}` },
            },
          },
        },
        null,
        2,
      ),
    steps: [
      "Open Claude Desktop > Settings > Developer > Edit config (claude_desktop_config.json).",
      "Add the openapp entry inside mcpServers. It needs Node.js for npx.",
      "Quit and reopen Claude Desktop. Openapp appears under the tools menu.",
    ],
    docs: "https://modelcontextprotocol.io/docs/develop/connect-local-servers",
  },
  {
    id: "cursor",
    name: "Cursor",
    keyName: "Cursor",
    where: "~/.cursor/mcp.json (all projects)",
    language: "json",
    filename: "~/.cursor/mcp.json",
    snippet: (url, key) =>
      JSON.stringify(
        {
          mcpServers: {
            openapp: { url, headers: { Authorization: `Bearer ${key}` } },
          },
        },
        null,
        2,
      ),
    steps: [
      "Use the install button, or paste this into ~/.cursor/mcp.json.",
      "Open MCP settings and check openapp shows a green dot.",
    ],
    installLink: (url, key) =>
      `cursor://anysphere.cursor-deeplink/mcp/install?name=openapp&config=${encodeURIComponent(
        b64(
          JSON.stringify({ url, headers: { Authorization: `Bearer ${key}` } }),
        ),
      )}`,
    docs: "https://cursor.com/docs/context/mcp",
  },
  {
    id: "vscode",
    name: "VS Code",
    keyName: "VS Code",
    where: ".vscode/mcp.json - VS Code asks for the key",
    language: "json",
    filename: ".vscode/mcp.json",
    snippet: (url) =>
      JSON.stringify(
        {
          inputs: [
            {
              type: "promptString",
              id: "openapp-key",
              description: "Openapp API key",
              password: true,
            },
          ],
          servers: {
            openapp: {
              type: "http",
              url,
              // biome-ignore lint/suspicious/noTemplateCurlyInString: VS Code expands it
              headers: { Authorization: "Bearer ${input:openapp-key}" },
            },
          },
        },
        null,
        2,
      ),
    steps: [
      "Save this as .vscode/mcp.json (or run MCP: Open User Configuration).",
      "Start the server; VS Code asks for the key once and stores it safely. Paste your key.",
    ],
    docs: "https://code.visualstudio.com/docs/agents/reference/mcp-configuration",
  },
  {
    id: "other",
    name: "Other tools",
    keyName: "AI tool",
    where: "Any MCP client that supports Streamable HTTP",
    language: "text",
    filename: "Connection details",
    snippet: (url, key) =>
      `Transport: Streamable HTTP\nURL: ${url}\nHeader: Authorization: Bearer ${key}`,
    steps: [
      "Add a remote (HTTP) MCP server with this URL and header.",
      'Tools that only run local servers can use: npx -y mcp-remote <URL> --header "Authorization: Bearer <key>".',
    ],
    docs: "https://modelcontextprotocol.io",
  },
];

/** Things to ask an AI tool once Openapp is connected. */
export const TRY_PROMPTS = [
  "Find hackathons I qualify for that close this month",
  "What earning streams could I start this week?",
  "Show my Goals and what's waiting for me",
  "Start a Goal for the best one, then plan it (ask before using credits)",
];

export const KEY_PLACEHOLDER = "oa_your_key_here";
