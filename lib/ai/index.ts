import "server-only";
import { createHash } from "node:crypto";
import { getCachedResearch, insertUsage, putCachedResearch } from "@/lib/db/queries";
import {
  createGenerator,
  resolveProvider,
  type SeenSource,
  type StructuredRequest,
  type StructuredResult,
  type UsageSink,
} from "./generate";

/** Usage sink that writes every call to usage_log (rule 5). */
export const logUsageToDb: UsageSink = async (e) => {
  await insertUsage({
    ventureId: e.ventureId,
    provider: e.provider,
    model: e.model,
    operation: e.operation,
    tokensIn: e.usage.inputTokens,
    tokensOut: e.usage.outputTokens,
    cacheReadTokens: e.usage.cacheReadTokens,
    cacheWriteTokens: e.usage.cacheWriteTokens,
    costUsd: e.costUsd,
  });
};

export const generateStructured = createGenerator(logUsageToDb);

const RESEARCH_CACHE_DAYS = 7;

/**
 * Research with a 7 day shared cache keyed by the exact prompt. A cache hit is logged as a
 * $0 "cache" call so per venture cost stays accurate. The fake provider is never cached.
 */
export async function generateResearch<T>(req: StructuredRequest<T>): Promise<StructuredResult<T> & { cached: boolean }> {
  if (resolveProvider() === "fake") return { ...(await generateStructured(req)), cached: false };

  const key = createHash("sha256")
    .update([req.operation, req.system, req.context, req.prompt].join("\u0000"))
    .digest("hex");

  const hit = await getCachedResearch(key, RESEARCH_CACHE_DAYS);
  if (hit) {
    const parsed = req.schema.safeParse(hit.data);
    if (parsed.success) {
      const usage = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };
      await logUsageToDb({ ventureId: req.ventureId, provider: "cache", model: hit.model, operation: req.operation, usage, costUsd: 0 });
      return {
        data: parsed.data,
        provider: "anthropic",
        model: hit.model,
        usage,
        costUsd: 0,
        sources: hit.sources as SeenSource[],
        webSearches: 0,
        cached: true,
      };
    }
  }

  const result = await generateStructured(req);
  await putCachedResearch({ key, operation: req.operation, model: result.model, data: result.data, sources: result.sources });
  return { ...result, cached: false };
}

export { AiError, resolveProvider } from "./generate";
