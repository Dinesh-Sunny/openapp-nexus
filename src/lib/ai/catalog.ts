// Fireworks chat models an agent can run on (Fireworks Nexus). Client-safe:
// no keys, no prices math. Every id answered a live call on 2026-12-21;
// re-check with the foreman probe when this list changes.
// Prices (USD per 1M tokens, Standard tier) live in pricing.ts.

export type ModelTier = "fast" | "balanced" | "capable";

export type CatalogModel = {
  id: string;
  name: string;
  maker: string;
  /** Logo in public/brand/models (Lobe Icons, MIT). */
  logo: string;
  tier: ModelTier;
  /** One plain line on what it is good for. */
  note: string;
};

const id = (slug: string) => `accounts/fireworks/models/${slug}`;

export const AGENT_MODELS: readonly CatalogModel[] = [
  {
    id: id("glm-5p3-flash"),
    name: "GLM 5.3 Flash",
    maker: "Z.ai",
    logo: "chatglm-color",
    tier: "fast",
    note: "Quick, cheap, good for most steps",
  },
  {
    id: id("deepseek-v4p1-flash"),
    name: "DeepSeek V4.1 Flash",
    maker: "DeepSeek",
    logo: "deepseek-color",
    tier: "fast",
    note: "Careful planning and checks",
  },
  {
    id: id("deepseek-v4p1-flash-1214"),
    name: "DeepSeek V4.1 Flash 1214",
    maker: "DeepSeek",
    logo: "deepseek-color",
    tier: "fast",
    note: "Newer Flash, half the price",
  },
  {
    id: id("minimax-m3p1-flash"),
    name: "MiniMax M3.1 Flash",
    maker: "MiniMax",
    logo: "minimax-color",
    tier: "fast",
    note: "Fast drafts and summaries",
  },
  {
    id: id("hy4-flash"),
    name: "HY4 Flash",
    maker: "Tencent",
    logo: "hunyuan-color",
    tier: "fast",
    note: "Cheapest for simple jobs",
  },
  {
    id: id("nemotron-lightning-3p5-30b-a3b"),
    name: "Nemotron 3.5 Lightning",
    maker: "NVIDIA",
    logo: "nvidia-color",
    tier: "fast",
    note: "Tiny and very fast",
  },
  {
    id: id("minimax-m3"),
    name: "MiniMax M3",
    maker: "MiniMax",
    logo: "minimax-color",
    tier: "balanced",
    note: "Longer writing at a fair price",
  },
  {
    id: id("nemotron-3-ultra-nvfp4"),
    name: "Nemotron 3 Ultra",
    maker: "NVIDIA",
    logo: "nvidia-color",
    tier: "balanced",
    note: "Strong reasoning, mid price",
  },
  {
    id: id("minimax-m4"),
    name: "MiniMax M4",
    maker: "MiniMax",
    logo: "minimax-color",
    tier: "balanced",
    note: "Agent work with many tool calls",
  },
  {
    id: id("glm-5p3"),
    name: "GLM 5.3",
    maker: "Z.ai",
    logo: "chatglm-color",
    tier: "capable",
    note: "Full GLM for hard tasks",
  },
  {
    id: id("qwen4-max"),
    name: "Qwen 4 Max",
    maker: "Qwen",
    logo: "qwen-color",
    tier: "capable",
    note: "Top writing and code",
  },
  {
    id: id("qwen3p8-max"),
    name: "Qwen 3.8 Max",
    maker: "Qwen",
    logo: "qwen-color",
    tier: "capable",
    note: "Deep reasoning",
  },
  {
    id: id("kimi-k3p1-pro"),
    name: "Kimi K3.1 Pro",
    maker: "Moonshot AI",
    logo: "kimi-color",
    tier: "capable",
    note: "Long research with many pages",
  },
  {
    id: id("kimi-k3"),
    name: "Kimi K3",
    maker: "Moonshot AI",
    logo: "kimi-color",
    tier: "capable",
    note: "The most thorough, the most credits",
  },
];

/** How many credits a model burns, 1 (least) to 4 (most), from its output price. */
const COST: Record<string, 1 | 2 | 3 | 4> = {
  "glm-5p3-flash": 1,
  "deepseek-v4p1-flash": 2,
  "deepseek-v4p1-flash-1214": 1,
  "minimax-m3p1-flash": 1,
  "hy4-flash": 1,
  "nemotron-lightning-3p5-30b-a3b": 1,
  "minimax-m3": 2,
  "nemotron-3-ultra-nvfp4": 2,
  "minimax-m4": 3,
  "glm-5p3": 3,
  "qwen4-max": 3,
  "qwen3p8-max": 3,
  "kimi-k3p1-pro": 4,
  "kimi-k3": 4,
};

export function costLevel(modelId: string): 1 | 2 | 3 | 4 {
  return COST[modelId.split("/").at(-1) ?? ""] ?? 2;
}

export const TIER_LABEL: Record<ModelTier, string> = {
  fast: "Fast",
  balanced: "Balanced",
  capable: "Most capable",
};

/** What an agent runs on when the owner hasn't picked: the speed setting. */
export const DEFAULT_AGENT_MODEL = {
  fast: id("glm-5p3-flash"),
  thorough: id("deepseek-v4p1-flash"),
} as const;

export function catalogModel(
  modelId: string | undefined,
): CatalogModel | undefined {
  return modelId ? AGENT_MODELS.find((m) => m.id === modelId) : undefined;
}

/** Only ids in the catalog can be sent to Fireworks from an agent setting. */
export function isAgentModel(modelId: unknown): modelId is string {
  return (
    typeof modelId === "string" && AGENT_MODELS.some((m) => m.id === modelId)
  );
}

/** The model an agent's settings point at (its pick, else its speed default). */
export function agentModel(settings: {
  model?: string;
  speed?: "fast" | "thorough";
}): CatalogModel | undefined {
  return catalogModel(
    settings.model ??
      DEFAULT_AGENT_MODEL[settings.speed === "thorough" ? "thorough" : "fast"],
  );
}
