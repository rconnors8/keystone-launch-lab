import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { costUsd, type TokenUsage } from "./cost";
import { MODELS, ROUTES, type Operation } from "./models";

/*
 * Every AI call that changes venture state goes through generateStructured:
 *  1. Claude returns JSON constrained by structured outputs (output_config.format)
 *  2. the JSON is validated against the Zod schema again here before anyone can save it
 *  3. tokens and dollars are logged for the venture, success or failure
 *
 * Without an API key the fake provider returns the request's deterministic `fake()` output,
 * still validated and still logged, so the whole app runs locally at zero cost.
 */

export type StructuredRequest<T> = {
  operation: Operation;
  ventureId: string | null;
  /** Stable instructions. Cached. Must be byte stable across calls (no timestamps). */
  system: string;
  /** Stable venture context (state summary). Cached after system. */
  context: string;
  /** The per call ask. Not cached. */
  prompt: string;
  schema: z.ZodType<T>;
  /** Deterministic output for the fake provider. Must satisfy `schema`. */
  fake: () => T;
};

export type StructuredResult<T> = {
  data: T;
  provider: "anthropic" | "fake";
  model: string;
  usage: TokenUsage;
  costUsd: number;
};

export type UsageSink = (entry: {
  ventureId: string | null;
  provider: string;
  model: string;
  operation: string;
  usage: TokenUsage;
  costUsd: number;
}) => Promise<void>;

export class AiError extends Error {
  constructor(
    public readonly code: "REFUSAL" | "MAX_TOKENS" | "INVALID_OUTPUT" | "NO_OUTPUT",
    message: string,
  ) {
    super(message);
    this.name = "AiError";
  }
}

const ZERO: TokenUsage = { inputTokens: 0, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 };

export function resolveProvider(env: NodeJS.ProcessEnv = process.env): "anthropic" | "fake" {
  if (env.AI_PROVIDER === "fake") return "fake";
  if (env.AI_PROVIDER === "anthropic") return "anthropic";
  return env.ANTHROPIC_API_KEY ? "anthropic" : "fake";
}

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

async function callAnthropic<T>(req: StructuredRequest<T>, log: UsageSink): Promise<StructuredResult<T>> {
  const route = ROUTES[req.operation];
  const model = MODELS[route.tier];

  const response = await anthropic().beta.messages.parse({
    model: model.id,
    max_tokens: route.maxTokens,
    ...(model.supportsServerFallback
      ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
      : {}),
    system: [{ type: "text", text: req.system, cache_control: { type: "ephemeral" } }],
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: req.context, cache_control: { type: "ephemeral" } },
          { type: "text", text: req.prompt },
        ],
      },
    ],
    output_config: { effort: route.effort, format: betaZodOutputFormat(req.schema) },
  });

  const usage: TokenUsage = {
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
    cacheReadTokens: response.usage.cache_read_input_tokens ?? 0,
    cacheWriteTokens: response.usage.cache_creation_input_tokens ?? 0,
  };
  // Price by the model that actually served the request (a fallback may have).
  const servedBy = response.model ?? model.id;
  const cost = costUsd(servedBy, usage);
  await log({ ventureId: req.ventureId, provider: "anthropic", model: servedBy, operation: req.operation, usage, costUsd: cost });

  if (response.stop_reason === "refusal") throw new AiError("REFUSAL", "The model declined this request.");
  if (response.stop_reason === "max_tokens") throw new AiError("MAX_TOKENS", "The model ran out of output tokens.");
  if (response.parsed_output == null) throw new AiError("NO_OUTPUT", "The model returned no structured output.");

  const parsed = req.schema.safeParse(response.parsed_output);
  if (!parsed.success) throw new AiError("INVALID_OUTPUT", parsed.error.message);
  return { data: parsed.data, provider: "anthropic", model: servedBy, usage, costUsd: cost };
}

async function callFake<T>(req: StructuredRequest<T>, log: UsageSink): Promise<StructuredResult<T>> {
  await log({ ventureId: req.ventureId, provider: "fake", model: "fake", operation: req.operation, usage: ZERO, costUsd: 0 });
  const parsed = req.schema.safeParse(req.fake());
  if (!parsed.success) throw new AiError("INVALID_OUTPUT", `Fake output fails its schema: ${parsed.error.message}`);
  return { data: parsed.data, provider: "fake", model: "fake", usage: ZERO, costUsd: 0 };
}

export function createGenerator(log: UsageSink, provider = resolveProvider()) {
  return function generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> {
    return provider === "anthropic" ? callAnthropic(req, log) : callFake(req, log);
  };
}
