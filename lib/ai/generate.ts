import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import { costUsd, type TokenUsage } from "./cost";
import { MODELS, ROUTES, SERVER_TOOL_PRICES, type Operation } from "./models";

/*
 * Every AI call that changes venture state goes through generateStructured:
 *  1. Claude returns JSON constrained by structured outputs (output_config.format)
 *  2. the JSON is validated against the Zod schema again here before anyone can save it
 *  3. tokens and dollars are logged for the venture, success or failure
 *
 * Research calls add the server side web search and web fetch tools. Every URL that came
 * back from a tool is returned in `sources`, so callers can check that each cited URL was
 * actually seen (rule 3) instead of trusting the model's citation.
 *
 * Without an API key the fake provider returns the request's deterministic `fake()` output,
 * still validated and still logged, so the whole app runs locally at zero cost.
 */

export type ResearchOptions = { searchMaxUses: number; fetchMaxUses: number };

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
  /** Turns on web search and web fetch. */
  research?: ResearchOptions;
};

export type SeenSource = { url: string; title: string | null };

export type StructuredResult<T> = {
  data: T;
  provider: "anthropic" | "fake";
  model: string;
  usage: TokenUsage;
  costUsd: number;
  /** URLs returned by web search or web fetch during this call. Empty without research. */
  sources: SeenSource[];
  webSearches: number;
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
const MAX_CONTINUATIONS = 5;

export function resolveProvider(env: NodeJS.ProcessEnv = process.env): "anthropic" | "fake" {
  if (env.AI_PROVIDER === "fake") return "fake";
  if (env.AI_PROVIDER === "anthropic") return "anthropic";
  return env.ANTHROPIC_API_KEY ? "anthropic" : "fake";
}

let client: Anthropic | null = null;
const anthropic = () => (client ??= new Anthropic());

const URL_PATTERN = /https?:\/\/[^\s"'<>\\)\]]+/g;

/**
 * Collects URLs from tool result blocks only (never from the model's own text), so a URL
 * counts as seen only if a tool actually returned it.
 */
export function collectToolSources(content: readonly { type: string }[]): SeenSource[] {
  const seen = new Map<string, SeenSource>();
  for (const block of content) {
    if (!block.type.endsWith("_tool_result")) continue;
    const b = block as { type: string; content?: unknown };
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
      for (const r of b.content as { url?: string; title?: string }[]) {
        if (r.url) seen.set(normalizeUrl(r.url), { url: r.url, title: r.title ?? null });
      }
      continue;
    }
    if (b.type === "web_fetch_tool_result") {
      const c = b.content as { url?: string; content?: { title?: string } } | undefined;
      if (c?.url) seen.set(normalizeUrl(c.url), { url: c.url, title: c.content?.title ?? null });
    }
    // Dynamic filtering runs search results through code execution; scan those results too.
    for (const url of JSON.stringify(b.content ?? "").match(URL_PATTERN) ?? []) {
      const key = normalizeUrl(url);
      if (!seen.has(key)) seen.set(key, { url, title: null });
    }
  }
  return [...seen.values()];
}

/** Normalizes for comparison: lowercase host, no trailing slash, no fragment. */
export function normalizeUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    const path = u.pathname.replace(/\/+$/, "");
    return `${u.protocol}//${u.host.toLowerCase()}${path}${u.search}`;
  } catch {
    return url.trim();
  }
}

/** Structured output text is the JSON in the final text blocks of the last turn. */
export function extractJson(content: readonly { type: string; text?: string }[]): unknown {
  let lastNonText = -1;
  content.forEach((b, i) => {
    if (b.type !== "text") lastNonText = i;
  });
  const trailing = content.slice(lastNonText + 1).filter((b) => b.type === "text").map((b) => b.text ?? "");
  const candidates = [trailing.at(-1) ?? "", trailing.join("")];
  for (const c of candidates) {
    try {
      return JSON.parse(c);
    } catch {
      // try the next candidate
    }
  }
  return null;
}

async function callAnthropic<T>(req: StructuredRequest<T>, log: UsageSink): Promise<StructuredResult<T>> {
  const route = ROUTES[req.operation];
  const model = MODELS[route.tier];

  const tools = req.research
    ? [
        { type: "web_search_20260209" as const, name: "web_search" as const, max_uses: req.research.searchMaxUses },
        { type: "web_fetch_20260209" as const, name: "web_fetch" as const, max_uses: req.research.fetchMaxUses },
      ]
    : undefined;

  const messages: Anthropic.Beta.BetaMessageParam[] = [
    {
      role: "user",
      content: [
        { type: "text", text: req.context, cache_control: { type: "ephemeral" } },
        { type: "text", text: req.prompt },
      ],
    },
  ];

  const total: TokenUsage = { ...ZERO };
  let webSearches = 0;
  let cost = 0;
  let servedBy = model.id;
  const allContent: { type: string }[] = [];
  let response: Anthropic.Beta.BetaMessage | null = null;

  // Server tools can pause a long turn; resend the conversation to resume it.
  for (let i = 0; i <= MAX_CONTINUATIONS; i++) {
    response = await anthropic()
      .beta.messages.stream({
        model: model.id,
        max_tokens: route.maxTokens,
        ...(model.supportsServerFallback
          ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const }
          : {}),
        system: [{ type: "text", text: req.system, cache_control: { type: "ephemeral" } }],
        messages,
        ...(tools ? { tools } : {}),
        output_config: { effort: route.effort, format: betaZodOutputFormat(req.schema) },
      })
      .finalMessage();

    const usage: TokenUsage = {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      cacheReadTokens: response.usage.cache_read_input_tokens ?? 0,
      cacheWriteTokens: response.usage.cache_creation_input_tokens ?? 0,
    };
    const searches = response.usage.server_tool_use?.web_search_requests ?? 0;
    servedBy = response.model ?? model.id;
    const callCost = costUsd(servedBy, usage) + searches * SERVER_TOOL_PRICES.webSearchPerRequestUsd;
    await log({ ventureId: req.ventureId, provider: "anthropic", model: servedBy, operation: req.operation, usage, costUsd: callCost });

    total.inputTokens += usage.inputTokens;
    total.outputTokens += usage.outputTokens;
    total.cacheReadTokens += usage.cacheReadTokens;
    total.cacheWriteTokens += usage.cacheWriteTokens;
    webSearches += searches;
    cost += callCost;
    allContent.push(...response.content);

    if (response.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: response.content });
  }

  if (!response) throw new AiError("NO_OUTPUT", "No response");
  if (response.stop_reason === "refusal") throw new AiError("REFUSAL", "The model declined this request.");
  if (response.stop_reason === "max_tokens") throw new AiError("MAX_TOKENS", "The model ran out of output tokens.");
  if (response.stop_reason === "pause_turn") throw new AiError("NO_OUTPUT", "Research did not finish in time.");

  const raw = extractJson(response.content);
  if (raw == null) throw new AiError("NO_OUTPUT", "The model returned no structured output.");
  const parsed = req.schema.safeParse(raw);
  if (!parsed.success) throw new AiError("INVALID_OUTPUT", parsed.error.message);

  return {
    data: parsed.data,
    provider: "anthropic",
    model: servedBy,
    usage: total,
    costUsd: Math.round(cost * 1_000_000) / 1_000_000,
    sources: collectToolSources(allContent),
    webSearches,
  };
}

async function callFake<T>(req: StructuredRequest<T>, log: UsageSink): Promise<StructuredResult<T>> {
  await log({ ventureId: req.ventureId, provider: "fake", model: "fake", operation: req.operation, usage: ZERO, costUsd: 0 });
  const parsed = req.schema.safeParse(req.fake());
  if (!parsed.success) throw new AiError("INVALID_OUTPUT", `Fake output fails its schema: ${parsed.error.message}`);
  return { data: parsed.data, provider: "fake", model: "fake", usage: ZERO, costUsd: 0, sources: [], webSearches: 0 };
}

export function createGenerator(log: UsageSink, provider = resolveProvider()) {
  return function generateStructured<T>(req: StructuredRequest<T>): Promise<StructuredResult<T>> {
    return provider === "anthropic" ? callAnthropic(req, log) : callFake(req, log);
  };
}
