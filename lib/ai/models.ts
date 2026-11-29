/**
 * THE ONLY place model ids and prices live (rule 5).
 *
 * Prices are USD per million tokens, Anthropic first party API rates as of 2026-11.
 * Verify against https://platform.claude.com/docs/en/about-claude/pricing before launch.
 * Cache writes are billed at 1.25x input (5 minute TTL); cache reads at the listed rate.
 */

export type ModelTier = "large" | "mid" | "small";
export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export type ModelConfig = {
  id: string;
  inputPerMTok: number;
  outputPerMTok: number;
  cacheReadPerMTok: number;
  cacheWritePerMTok: number;
  /** Server side refusal fallbacks are available on this model. */
  supportsServerFallback: boolean;
};

export const MODELS: Record<ModelTier, ModelConfig> = {
  // Research synthesis, business plan, investor panel
  large: {
    id: "claude-opus-5-5",
    inputPerMTok: 4,
    outputPerMTok: 20,
    cacheReadPerMTok: 0.2,
    cacheWritePerMTok: 5,
    supportsServerFallback: true,
  },
  // Mentor chat, customer interviews, drafts
  mid: {
    id: "claude-sonnet-5-5",
    inputPerMTok: 2,
    outputPerMTok: 10,
    cacheReadPerMTok: 0.1,
    cacheWritePerMTok: 2.5,
    supportsServerFallback: true,
  },
  // Classification, grading checks, short replies
  small: {
    id: "claude-haiku-5-5",
    inputPerMTok: 0.1,
    outputPerMTok: 0.5,
    cacheReadPerMTok: 0.01, // assumed 0.1x input; confirm on the pricing page
    cacheWritePerMTok: 0.125,
    supportsServerFallback: false,
  },
};

/**
 * Models a server side fallback may route to. Priced so usage logs stay accurate when a
 * fallback serves the request. Keep in sync with the fallback chain the API uses.
 * Cache rates here are assumed at 0.1x input; confirm on the pricing page.
 */
export const FALLBACK_MODELS: Record<string, Omit<ModelConfig, "id" | "supportsServerFallback">> = {
  "claude-opus-5": { inputPerMTok: 5, outputPerMTok: 25, cacheReadPerMTok: 0.5, cacheWritePerMTok: 6.25 },
  "claude-opus-4-8": { inputPerMTok: 5, outputPerMTok: 25, cacheReadPerMTok: 0.5, cacheWritePerMTok: 6.25 },
  "claude-sonnet-5": { inputPerMTok: 2, outputPerMTok: 10, cacheReadPerMTok: 0.2, cacheWritePerMTok: 2.5 },
};

/**
 * Server tool prices, USD. Web search is billed per search on top of tokens; web fetch has no
 * extra charge beyond tokens. Verify on the pricing page before launch.
 */
export const SERVER_TOOL_PRICES = {
  webSearchPerRequestUsd: 0.01, // $10 per 1,000 searches
} as const;

/** Per operation routing. Add a row here for every new AI call. */
export const ROUTES = {
  "phase0.clarify": { tier: "small", effort: "low", maxTokens: 2_000 },
  "phase0.brief": { tier: "mid", effort: "medium", maxTokens: 4_000 },
  "phase1.research": { tier: "large", effort: "medium", maxTokens: 32_000 },
  "phase1.summary": { tier: "mid", effort: "medium", maxTokens: 3_000 },
  "phase2.research": { tier: "large", effort: "high", maxTokens: 48_000 },
  "phase2.battlecard": { tier: "mid", effort: "medium", maxTokens: 6_000 },
  "mentor.chat": { tier: "mid", effort: "low", maxTokens: 2_000 },
} as const satisfies Record<string, { tier: ModelTier; effort: Effort; maxTokens: number }>;

export type Operation = keyof typeof ROUTES;

export function priceFor(modelId: string): Omit<ModelConfig, "id" | "supportsServerFallback"> | null {
  const tier = Object.values(MODELS).find((m) => m.id === modelId);
  return tier ?? FALLBACK_MODELS[modelId] ?? null;
}
