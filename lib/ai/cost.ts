import { priceFor } from "./models";

export type TokenUsage = {
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
};

/** Dollar cost of one call. Unknown models throw so a missing price is never logged as $0. */
export function costUsd(modelId: string, u: TokenUsage): number {
  const p = priceFor(modelId);
  if (!p) throw new Error(`No price configured for model ${modelId}. Add it to lib/ai/models.ts.`);
  const usd =
    (u.inputTokens * p.inputPerMTok +
      u.outputTokens * p.outputPerMTok +
      u.cacheReadTokens * p.cacheReadPerMTok +
      u.cacheWriteTokens * p.cacheWritePerMTok) /
    1_000_000;
  return Math.round(usd * 1_000_000) / 1_000_000;
}
