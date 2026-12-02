import "server-only";
import { insertUsage } from "@/lib/db/queries";
import { createGenerator, type UsageSink } from "./generate";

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
export { AiError, resolveProvider } from "./generate";
